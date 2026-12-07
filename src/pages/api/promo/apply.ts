import type { NextApiRequest, NextApiResponse } from "next";
import { resolvePromo, PROMO_ERROR_MESSAGES } from "@/lib/promo/resolve";

// POST /api/promo/apply   body: { code: "NOEL20", subtotalCents: 5000 }
// Aperçu de la remise pour le panier. Le checkout refera le calcul côté serveur
// avec les vrais prix : on ne fait jamais confiance au montant envoyé par le client pour payer.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  // 1. Vérifier ce que le client envoie
  const { code, subtotalCents } = req.body ?? {};
  if (typeof code !== "string" || code.trim() === "") {
    return res.status(400).json({ error: "Code manquant" });
  }
  if (!Number.isInteger(subtotalCents) || subtotalCents < 0) {
    return res.status(400).json({ error: "Montant du panier invalide" });
  }

  // 2. Chercher, vérifier et calculer (logique partagée avec le checkout)
  const result = await resolvePromo(code, subtotalCents, new Date());
  if (!result.ok) {
    const status = result.error === "NOT_FOUND" ? 404 : 400;
    return res.status(status).json({ error: PROMO_ERROR_MESSAGES[result.error] });
  }

  const { promo, discountCents } = result.value;
  return res.status(200).json({
    code: promo.code,
    kind: promo.kind,
    subtotalCents,
    discountCents,
    totalCents: subtotalCents - discountCents,
  });
}
