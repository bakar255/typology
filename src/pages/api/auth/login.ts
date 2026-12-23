import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { consumeRateLimit, resetRateLimit, getClientIp, type RateLimitRule } from '@/lib/rateLimit';
import bcrypt from 'bcrypt';

const FIFTEEN_MIN = 15 * 60 * 1000;
// Par IP : bloque quelqu'un qui essaie beaucoup de comptes depuis la même machine.
const IP_RULE: RateLimitRule = { limit: 20, windowMs: FIFTEEN_MIN };
// Par email : bloque quelqu'un qui devine le mot de passe d'UN compte, même en changeant d'IP.
const EMAIL_RULE: RateLimitRule = { limit: 5, windowMs: FIFTEEN_MIN };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  

  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password)
    return res.status(400).json({ message: 'Email et mot de passe requis' });

  try {
    // Rate limiting AVANT de toucher à la base et à bcrypt (qui est volontairement lent).
    const ipKey = `login:ip:${getClientIp(req.headers, req.socket.remoteAddress)}`;
    const emailKey = `login:email:${email.trim().toLowerCase()}`;

    for (const [key, rule] of [[ipKey, IP_RULE], [emailKey, EMAIL_RULE]] as const) {
      const limited = await consumeRateLimit(key, rule);
      if (!limited.allowed) {
        res.setHeader('Retry-After', String(limited.retryAfterSec));
        return res.status(429).json({
          message: 'Trop de tentatives de connexion. Réessayez dans quelques minutes.',
        });
      }
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Identifiants incorrects' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Identifiants incorrects' });

    // Connexion réussie : on efface les échecs de ce compte
    // (sinon un utilisateur qui s'est trompé 4 fois resterait à 1 essai du blocage).
    await resetRateLimit(emailKey);

    const token = signToken({ userId: user.id, email: user.email });

    return res.status(200).json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
}
