import 'dotenv/config';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { db } from '../../src/prisma/db.js';

export type TestRole =
  | 'PET_OWNER'
  | 'VETERINARIAN'
  | 'SHELTER_STAFF'
  | 'PET_SHOP_OWNER'
  | 'SERVICE_PROVIDER'
  | 'ADMINISTRATOR';

export async function startTestServer() {
  const app = createApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

export async function apiRequest<T = any>(
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return { status: res.status, data };
}

export function createFixtureTracker() {
  const createdUserIds: number[] = [];

  async function createTestUser(role: TestRole, label = 'user') {
    const suffix = crypto.randomBytes(4).toString('hex');
    const email = `test.${label}.${suffix}@petcarehub.test`;
    const password = await bcrypt.hash('TestPass123!', 4);
    const user = await db.orm.public.User.create({
      name: `Test ${label} ${suffix}`,
      email,
      password,
      phone: '+20 100 000 0000',
      role,
      status: 'ACTIVE',
    });
    createdUserIds.push(user.id);

    const secret = process.env.JWT_SECRET!;
    const token = jwt.sign({ userId: user.id, role: user.role }, secret, {
      expiresIn: '1h',
    });

    return { user, token };
  }

  async function cleanup() {
    for (const id of createdUserIds.reverse()) {
      const userPets = await db.orm.public.Pet
        .where((p) => p.ownerId.eq(id))
        .all();
      for (const pet of userPets) {
        await db.orm.public.Pet.where((p) => p.id.eq(pet.id)).deleteFirst();
      }
      await db.orm.public.User.where((u) => u.id.eq(id)).deleteFirst();
    }
    createdUserIds.length = 0;
  }

  return { createTestUser, cleanup };
}
