export type Promo =

{kind: "PERCENTAGE", code: string, percent: number} | { kind: "FREE_SHIPPING"; code: string } | { kind: "FIXED", code: string, amountCents: number }

