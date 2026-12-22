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

// ----------------------------------------------------------------------------------
// 
//  --------------------                       ---
// ------------------------
export const updateUserSchema = z.object({
  name: z.string().trim().min(1, "Le nom doit avoir au moins 4 charactère" ).max(30, "Le nom ne peux pas faire plus de 30 charactère").nullable(),
  password: z.string().min(8, "8 caractères minimum"),
}).partial().strict()

export type updateUser = z.infer<typeof updateUserSchema>
