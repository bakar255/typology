import { prisma } from "@/lib/prisma";

export type RateLimitRule = {
  limit: number;    // nombre d'essais autorisés...
  windowMs: number; // ...par fenêtre de cette durée
};

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSec: number };

// Compte un essai pour `key` et dit s'il est autorisé.
//
// Tout se fait en UNE requête SQL (INSERT ... ON CONFLICT DO UPDATE) : c'est atomique.
// Si on faisait "lire le compteur" puis "l'écrire" en deux requêtes, 10 requêtes
// simultanées pourraient toutes lire "4" et passer alors que la limite est 5.
export async function consumeRateLimit(
  key: string,
  rule: RateLimitRule,
  now: Date = new Date()
): Promise<RateLimitResult> {
  // Une fenêtre commencée avant `cutoff` est terminée : on repart à 1.
  const cutoff = new Date(now.getTime() - rule.windowMs);

  const [row] = await prisma.$queryRaw<{ count: number; windowStart: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" <= ${cutoff}
                     THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" <= ${cutoff}
                     THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count", "windowStart"
  `;

  if (row.count <= rule.limit) return { allowed: true };

  const windowEndsAt = row.windowStart.getTime() + rule.windowMs;
  return {
    allowed: false,
    retryAfterSec: Math.max(1, Math.ceil((windowEndsAt - now.getTime()) / 1000)),
  };
}

// Remet un compteur à zéro (ex : connexion réussie → on oublie les échecs de ce compte).
export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

// Adresse IP du client.
// Sur Vercel, `x-forwarded-for` est rempli par Vercel lui-même : la 1re valeur est fiable.
// ⚠️ Derrière un autre hébergeur sans proxy de confiance, ce header peut être inventé par le client.
export function getClientIp(headers: Record<string, string | string[] | undefined>, fallback?: string): string {
  const forwarded = headers["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
  return first || fallback || "unknown";
}
