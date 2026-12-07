import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { resolvePromo, PROMO_ERROR_MESSAGES, type ResolvedPromo } from '@/lib/promo/resolve';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const MAX_QUANTITY = 99;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const auth = getAuthUser(req);
  if (!auth) return res.status(401).json({ message: 'Non authentifié' });

  // Le client n'envoie que des identifiants et des quantités :
  // le nom et le prix sont toujours relus depuis la base.
  const { items, promoCode } = req.body as {
    items?: { productId: number; quantity: number }[];
    promoCode?: unknown;
  };

  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: 'Panier vide' });
  }
  if (promoCode !== undefined && promoCode !== null && typeof promoCode !== 'string') {
    return res.status(400).json({ message: 'Code promo invalide' });
  }

  const quantities = new Map<number, number>();
  for (const item of items) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return res.status(400).json({ message: 'Article invalide dans le panier' });
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  try {
    const products = await prisma.product.findMany({
      where: { id: { in: [...quantities.keys()] } },
    });

    if (products.length !== quantities.size) {
      return res.status(400).json({ message: 'Un produit du panier est introuvable' });
    }
    if (products.some((p) => p.price == null || p.price <= 0)) {
      return res.status(400).json({ message: "Un produit du panier n'a pas de prix" });
    }

    const lines = products.map((p) => ({
      productId: p.id,
      name: p.name,
      price: p.price as number,
      quantity: quantities.get(p.id)!,
      image: p.imageUrl?.startsWith('http') ? p.imageUrl : undefined,
    }));

    const subtotalCents = lines.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0);

    // Code promo : la remise est recalculée ici avec les prix de la base,
    // jamais reprise de l'aperçu envoyé au client.
    let applied: ResolvedPromo | null = null;
    if (typeof promoCode === 'string' && promoCode.trim() !== '') {
      const result = await resolvePromo(promoCode, subtotalCents, new Date());
      if (!result.ok) {
        return res.status(400).json({ message: PROMO_ERROR_MESSAGES[result.error] });
      }
      applied = result.value;
    }
    const discountCents = applied?.discountCents ?? 0;

    // Stripe n'accepte pas de ligne négative : la remise passe par un coupon
    // à usage unique, du montant exact qu'on a calculé.
    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
    if (applied && discountCents > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: discountCents,
        currency: 'eur',
        duration: 'once',
        max_redemptions: 1,
        name: applied.promo.code,
      });
      discounts = [{ coupon: coupon.id }];
    }

    const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';

    const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = lines.map((line) => ({
      price_data: {
        currency: 'eur',
        product_data: {
          name: line.name,
          ...(line.image ? { images: [line.image] } : {}),
        },
        unit_amount: Math.round(line.price * 100),
      },
      quantity: line.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      ...(discounts ? { discounts } : {}),
      mode: 'payment',
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/cart`,
      metadata: { userId: auth.userId.toString() },
    });

    // Sauvegarder la commande en statut "pending"
    await prisma.order.create({
      data: {
        userId: auth.userId,
        stripeSessionId: session.id,
        amount: (subtotalCents - discountCents) / 100, // montant réellement payé
        currency: 'eur',
        status: 'pending',
        items: lines,
        discountCents,
        promoCodeId: applied?.promoCodeId ?? null,
      },
    });

    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    return res.status(500).json({ message: 'Erreur lors de la création du paiement' });
  }
}
