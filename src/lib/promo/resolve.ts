import { prisma } from "@/lib/prisma";
import type { Promo } from "./types";
import { toPromo } from "./parse";
import { checkUsable, computeDiscountCents, type Result, type UsableError } from "./apply";

export type ResolveError = "NOT_FOUND" | "INVALID" | UsableError;

export type ResolvedPromo = {
  promoCodeId: number; // id en base, pour le lier à la commande
  promo: Promo;
  discountCents: number;
};

// Messages affichés au client pour chaque raison de refus
export const PROMO_ERROR_MESSAGES: Record<ResolveError, string> = {
  NOT_FOUND: "Code inconnu",
  INVALID: "Code invalide",
  INACTIVE: "Ce code n'est plus actif",
  EXPIRED: "Ce code a expiré",
  EXHAUSTED: "Ce code a atteint son nombre maximum d'utilisations",
  MIN_NOT_REACHED: "Le montant minimum du panier n'est pas atteint",
};

// Tout le parcours d'un code : chercher en base → parser → vérifier → calculer.
// Utilisé par l'aperçu (/api/promo/apply) ET par le checkout, pour que les deux
// donnent toujours exactement la même remise.
export async function resolvePromo(
  rawCode: string,
  subtotalCents: number,
  now: Date
): Promise<Result<ResolvedPromo, ResolveError>> {
  const row = await prisma.promoCode.findUnique({
    where: { code: rawCode.trim().toUpperCase() },
  });
  if (row === null) return { ok: false, error: "NOT_FOUND" };

  const promo = toPromo(row);
  if (promo === null) return { ok: false, error: "INVALID" };

  const usable = checkUsable(promo, subtotalCents, now);
  if (!usable.ok) return usable;

  return {
    ok: true,
    value: {
      promoCodeId: row.id,
      promo,
      discountCents: computeDiscountCents(promo, subtotalCents),
    },
  };
}
