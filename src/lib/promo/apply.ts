import type { Promo } from "./types";

// Un résultat qui est SOIT un succès avec une valeur, SOIT un échec avec une raison.
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// Toutes les raisons possibles de refuser un code au moment de l'utiliser
export type UsableError = "INACTIVE" | "EXPIRED" | "EXHAUSTED" | "MIN_NOT_REACHED";

// Étape 3 : ce code est-il utilisable MAINTENANT, pour CE panier ?
// `now` est un paramètre (et pas Date.now()) pour pouvoir tester avec n'importe quelle date.
export function checkUsable(
  promo: Promo,
  subtotalCents: number,
  now: Date
): Result<Promo, UsableError> {
  if (!promo.active) {
    return { ok: false, error: "INACTIVE" };
  }
  if (promo.expiresAt !== null && promo.expiresAt.getTime() < now.getTime()) {
    return { ok: false, error: "EXPIRED" };
  }
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
    return { ok: false, error: "EXHAUSTED" };
  }
  if (promo.minOrderCents !== null && subtotalCents < promo.minOrderCents) {
    return { ok: false, error: "MIN_NOT_REACHED" };
  }
  return { ok: true, value: promo };
}

// Étape 4 : combien de centimes on retire du panier ?
export function computeDiscountCents(promo: Promo, subtotalCents: number): number {
  switch (promo.kind) {
    case "PERCENTAGE":
      return Math.round((subtotalCents * promo.percent) / 100);
    case "FIXED":
      // On ne retire jamais plus que le montant du panier
      return Math.min(promo.amountCents, subtotalCents);
    case "FREE_SHIPPING":
      // Pas de frais de livraison dans le projet pour l'instant : rien à retirer du sous-total
      return 0;
    default: {
      // Si un jour on ajoute un 4e kind sans le gérer ici, cette ligne ne compile plus.
      const unhandled: never = promo;
      throw new Error(`Type de promo non géré : ${JSON.stringify(unhandled)}`);
    }
  }
}
