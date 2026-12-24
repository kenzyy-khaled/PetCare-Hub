import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from '../../prisma/db.js';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export async function registerUser(input: RegisterInput) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name || !email || !input.password) {
    throw new Error('Name, email and password are required');
  }

  if (input.password.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }

  const existingUser = await db.orm.public.User
    .where((u) => u.email.eq(email))
    .first();

  if (existingUser) {
    throw new Error('Email is already registered');
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const user = await db.orm.public.User.create({
    name,
    email,
    password: hashedPassword,
    phone: input.phone?.trim() || null,
    role: 'PET_OWNER',
    status: 'ACTIVE',
  });

  const { password: _password, ...safeUser } = user;

  return safeUser;
}


export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await db.orm.public.User
    .where((u) => u.email.eq(normalizedEmail))
    .first();

  if (!user) {
    throw new Error('Invalid email or password');
  }

  if (user.status !== 'ACTIVE') {
    throw new Error('Account is suspended');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    secret,
    { expiresIn: '1d' }
  );

  const { password: _password, ...safeUser } = user;

  return { user: safeUser, token };
}