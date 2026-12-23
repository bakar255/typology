import type { Promo } from "./types";
import type { PromoCode } from "@prisma/client";

// Transforme une ligne brute de la base en Promo propre.
// Renvoie null si la ligne est incohérente (ex : PERCENTAGE sans pourcentage).
export function toPromo(row: PromoCode): Promo | null {
  // Les champs communs, préparés une seule fois
  const base = {
    code: row.code,
    active: row.active,
    expiresAt: row.expiresAt,
    minOrderCents: row.minOrderCents,
    maxUses: row.maxUses,
    usedCount: row.usedCount,
  };

  switch (row.kind) {
    
    case "FIXED":
      if (row.amountCents === null) {
        return null;
      }
      if (row.amountCents <= 0) {
        return null;
      }
      return { ...base, kind: "FIXED", amountCents: row.amountCents };

    case "PERCENTAGE":
      if (row.percent === null) {
        return null;
      }
      if (row.percent < 1 || row.percent > 100) {
        return null;
      }
      return { ...base, kind: "PERCENTAGE", percent: row.percent };

    case "FREE_SHIPPING":
      return { ...base, kind: "FREE_SHIPPING" };
  }
}
