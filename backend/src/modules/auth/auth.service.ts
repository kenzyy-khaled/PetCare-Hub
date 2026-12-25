import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from '../../prisma/db.js';
import { AppError } from '../../utils/http.js';

type SelfRegistrableRole =
  | 'PET_OWNER'
  | 'VETERINARIAN'
  | 'SHELTER_STAFF'
  | 'PET_SHOP_OWNER'
  | 'SERVICE_PROVIDER';

const SELF_REGISTRABLE_ROLES: SelfRegistrableRole[] = [
  'PET_OWNER',
  'VETERINARIAN',
  'SHELTER_STAFF',
  'PET_SHOP_OWNER',
  'SERVICE_PROVIDER',
];

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: string;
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

  let role: SelfRegistrableRole = 'PET_OWNER';
  if (input.role !== undefined && input.role !== '') {
    const normalizedRole = input.role.trim().toUpperCase();
    if (normalizedRole === 'ADMINISTRATOR') {
      throw new AppError(403, 'Cannot self-register as ADMINISTRATOR');
    }
    if (!SELF_REGISTRABLE_ROLES.includes(normalizedRole as SelfRegistrableRole)) {
      throw new AppError(400, 'Invalid account role');
    }
    role = normalizedRole as SelfRegistrableRole;
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const user = await db.orm.public.User.create({
    name,
    email,
    password: hashedPassword,
    phone: input.phone?.trim() || null,
    role,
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