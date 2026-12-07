import { describe, it, expect } from "vitest";
import { checkUsable, computeDiscountCents } from "./apply";
import type { Promo } from "./types";

// Une date fixe pour tous les tests : comme `now` est un paramètre,
// on décide nous-mêmes "quel jour on est".
const NOW = new Date("2026-12-07T12:00:00Z");

// Fabrique un code promo valide par défaut ; chaque test ne change que ce qui l'intéresse.
// ex : makePromo({ active: false })
function makePromo(overrides: Partial<Promo> = {}): Promo {
  return {
    code: "TEST",
    active: true,
    expiresAt: null,
    minOrderCents: null,
    maxUses: null,
    usedCount: 0,
    kind: "PERCENTAGE",
    percent: 20,
    ...overrides,
  } as Promo;
}

describe("checkUsable", () => {
  // ✅ Exemple : le test le plus simple, un code qui doit passer
  it("accepte un code valide", () => {
    const promo = makePromo();
    const result = checkUsable(promo, 5000, NOW);
    expect(result).toEqual({ ok: true, value: promo });
  });

  // ✏️ À toi : un code désactivé → { ok: false, error: "INACTIVE" }
  it.todo("refuse un code inactif");

  // ✏️ À toi : expiresAt dans le passé par rapport à NOW → "EXPIRED"
  it.todo("refuse un code expiré");

  // ✏️ À toi : expiresAt dans le futur → doit passer
  it.todo("accepte un code qui expire plus tard");

  // ✏️ À toi : maxUses: 100, usedCount: 100 → "EXHAUSTED"
  it.todo("refuse un code épuisé");

  // ✏️ À toi : maxUses: 100, usedCount: 99 → doit passer (il reste 1 place)
  it.todo("accepte un code avec encore une utilisation");

  // ✏️ À toi : minOrderCents: 3000, panier à 2999 → "MIN_NOT_REACHED"
  it.todo("refuse un panier sous le minimum");

  // ✏️ À toi : minOrderCents: 3000, panier à 3000 pile → doit passer
  it.todo("accepte un panier pile au minimum");
});

describe("computeDiscountCents", () => {
  // ✅ Exemple
  it("PERCENTAGE : 20% de 50€ = 10€", () => {
    const promo = makePromo({ kind: "PERCENTAGE", percent: 20 });
    expect(computeDiscountCents(promo, 5000)).toBe(1000);
  });

  // ✏️ À toi : 15% de 9,99€ (999 centimes) → combien ? (pense à l'arrondi)
  it.todo("PERCENTAGE : arrondit au centime");

  // ✏️ À toi : 100% → toute la somme
  it.todo("PERCENTAGE : 100% retire tout le panier");

  // ✏️ À toi : FIXED de 5€ sur un panier de 50€ → 500
  it.todo("FIXED : retire le montant fixe");

  // ✏️ À toi : FIXED de 20€ sur un panier de 15€ → ne doit pas dépasser 1500
  it.todo("FIXED : ne retire jamais plus que le panier");

  // ✏️ À toi : FREE_SHIPPING → 0
  it.todo("FREE_SHIPPING : ne touche pas au sous-total");
});
