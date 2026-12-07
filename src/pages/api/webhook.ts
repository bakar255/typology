import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const config = { api: { bodyParser: false } };

async function getRawBody(req: NextApiRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const rawBody = await getRawBody(req);
  const sig = req.headers['stripe-signature'];

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).json({ message: 'Missing signature or webhook secret' });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    return res.status(400).json({ message: `Webhook Error: ${err.message}` });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = parseInt(session.metadata?.userId || '0');

    try {
      // Confirmer la commande + compter l'utilisation du code promo, en une transaction.
      // Stripe peut renvoyer le même événement plusieurs fois : on ne passe en "paid"
      // que si la commande était encore "pending", et on n'incrémente que dans ce cas.
      await prisma.$transaction(async (tx) => {
        const confirmed = await tx.order.updateMany({
          where: { stripeSessionId: session.id, status: 'pending' },
          data: { status: 'paid' },
        });
        if (confirmed.count === 0) return; // déjà traité

        const order = await tx.order.findUnique({
          where: { stripeSessionId: session.id },
          select: { promoCodeId: true },
        });
        if (order?.promoCodeId != null) {
          await tx.promoCode.update({
            where: { id: order.promoCodeId },
            data: { usedCount: { increment: 1 } },
          });
        }
      });

      // Vider le panier DB
      if (userId) {
        await prisma.cartItem.deleteMany({ where: { userId } });
      }
    } catch (err) {
      console.error('Webhook DB error:', err);
    }
  }

  return res.status(200).json({ received: true });
}
