import { z } from "zod";

// Source de vérité unique : règles de validation + type TypeScript.
// Réutilisable côté API (/api/auth/register) pour valider le body.
export const registerSchema = z.object({
  name: z.string().trim(),
  email: z.email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

// Pas de longueur minimale au login : un compte créé avant la règle des 8 caractères
// doit pouvoir se connecter.
export const loginSchema = z.object({
  email: z.email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export type LoginInput = z.infer<typeof loginSchema>;
