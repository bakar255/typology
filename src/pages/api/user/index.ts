import type { NextApiRequest, NextApiResponse } from 'next';
import { getAuthUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { JSONSchema } from 'zod/v4/core';
import bcrypt from 'bcrypt';
import { updateUserSchema } from '@/lib/user/schema';

export default async function handler (req: NextApiRequest, res: NextApiResponse) {

    if (req.method !== 'PATCH') return res.status(405).end();

    const auth = getAuthUser(req);
    if (!auth) return res.status(401).json({ message: 'Non authentifié' });

try {

 const parse = updateUserSchema.safeParse(req.body);
 
    if(!parse.success) {
        return res.status(400).json({ errors: parse.error.flatten().fieldErrors });
    }   

  const { password, ...rest } = parse.data;

  const data = password ? {...rest, password: await bcrypt.hash(password, 10) } : {...rest}

  const user = await prisma.user.update({
    where: { id: auth.userId },
    data: data,
    select: { id: true, email: true, name: true },
  });

  res.status(200).json({ message: "Data changed with success" })

} catch (error) {
  res.status(500).json({ message: "Coudln't change shit, retry." })
  console.error("Error");
}

}
