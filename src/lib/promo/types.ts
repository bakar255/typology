// Champs communs à tous les codes promo
type PromoBase = {
  code: string;
  active: boolean;
  expiresAt: Date | null;       // null = n'expire jamais
  minOrderCents: number | null; // null = pas de minimum
  maxUses: number | null;       // null = illimité
  usedCount: number;            // utilisations déjà faites
};

// Un code promo = la partie commune ET (une des 3 variantes)
export type Promo = PromoBase & (
  | { kind: "PERCENTAGE"; percent: number }
  | { kind: "FIXED"; amountCents: number }
  | { kind: "FREE_SHIPPING" }
);
