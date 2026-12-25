import { or } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError, toMoneyNumber } from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';
import type { ListingStatus } from '../adoption/adoption.service.js';

export type UserRoleValue =
  | 'PET_OWNER'
  | 'VETERINARIAN'
  | 'SHELTER_STAFF'
  | 'PET_SHOP_OWNER'
  | 'SERVICE_PROVIDER'
  | 'ADMINISTRATOR';

export type AccountStatusValue = 'ACTIVE' | 'SUSPENDED';

const VALID_ROLES: UserRoleValue[] = [
  'PET_OWNER',
  'VETERINARIAN',
  'SHELTER_STAFF',
  'PET_SHOP_OWNER',
  'SERVICE_PROVIDER',
  'ADMINISTRATOR',
];

const VALID_STATUSES: AccountStatusValue[] = ['ACTIVE', 'SUSPENDED'];

const VALID_MODERATION_LISTING_STATUSES: ListingStatus[] = [
  'AVAILABLE',
  'ON_HOLD',
  'ADOPTED',
  'PENDING_MODERATION',
  'REJECTED',
];

function stripPassword<T extends { password: string }>(user: T) {
  const { password: _password, ...safe } = user;
  return safe;
}

export async function getAdminOverview() {
  const [
    users,
    petsAgg,
    listings,
    pendingAppsAgg,
    products,
    orders,
  ] = await Promise.all([
    db.orm.public.User.select('id', 'role', 'status').all(),
    db.orm.public.Pet.aggregate((a) => ({ count: a.count() })),
    db.orm.public.AdoptionListing.select('id', 'status').all(),
    db.orm.public.AdoptionApplication
      .where((a) => a.status.in(['SUBMITTED', 'IN_REVIEW']))
      .aggregate((a) => ({ count: a.count() })),
    db.orm.public.Product.select('id', 'stock', 'isApproved', 'isActive').all(),
    db.orm.public.Order.select('id', 'status', 'totalAmount').all(),
  ]);

  const usersByRole: Record<string, number> = {
    PET_OWNER: 0,
    VETERINARIAN: 0,
    SHELTER_STAFF: 0,
    PET_SHOP_OWNER: 0,
    SERVICE_PROVIDER: 0,
    ADMINISTRATOR: 0,
  };

  let suspendedUsers = 0;
  for (const u of users) {
    usersByRole[u.role] = (usersByRole[u.role] ?? 0) + 1;
    if (u.status === 'SUSPENDED') suspendedUsers++;
  }

  const pendingModerationListings = listings.filter(
    (l) => l.status === 'PENDING_MODERATION'
  ).length;
  const unapprovedProducts = products.filter((p) => !p.isApproved).length;
  const lowStockProducts = products.filter((p) => p.stock < 10).length;

  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + toMoneyNumber(o.totalAmount), 0);

  return {
    totalUsers: users.length,
    suspendedUsers,
    usersByRole,
    totalPets: petsAgg.count,
    adoptionListings: listings.length,
    availableAdoptionListings: listings.filter((l) => l.status === 'AVAILABLE').length,
    pendingApplications: pendingAppsAgg.count,
    pendingModerationListings,
    totalProducts: products.length,
    unapprovedProducts,
    lowStockProducts,
    totalOrders: orders.length,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    pendingReviews: pendingAppsAgg.count + pendingModerationListings + unapprovedProducts,
  };
}

export async function listUsersForAdmin(filters: {
  role?: string;
  status?: string;
  search?: string;
}) {
  const role = filters.role?.trim() as UserRoleValue | undefined;
  const status = filters.status?.trim() as AccountStatusValue | undefined;
  const search = filters.search?.trim();

  if (role && !VALID_ROLES.includes(role)) {
    throw new AppError(400, 'Invalid role filter');
  }
  if (status && !VALID_STATUSES.includes(status)) {
    throw new AppError(400, 'Invalid status filter');
  }

  const users = await db.orm.public.User
    .with((q) => (role ? q.where({ role }) : undefined))
    .with((q) => (status ? q.where({ status }) : undefined))
    .with(
      (q) =>
        search
          ? q.where((u) =>
              or(u.name.ilike(`%${search}%`), u.email.ilike(`%${search}%`))
            )
          : undefined
    )
    .orderBy((u) => u.createdAt.desc())
    .all();

  return users.map((u) => stripPassword(u));
}

export async function updateUserStatusByAdmin(
  adminId: number,
  targetUserId: number,
  status: AccountStatusValue
) {
  if (!VALID_STATUSES.includes(status)) {
    throw new AppError(400, 'Status must be ACTIVE or SUSPENDED');
  }

  if (adminId === targetUserId && status === 'SUSPENDED') {
    throw new AppError(400, 'Administrators cannot suspend their own account');
  }

  const existing = await db.orm.public.User
    .where((u) => u.id.eq(targetUserId))
    .first();

  if (!existing) {
    throw new AppError(404, 'User not found');
  }

  const updated = await db.orm.public.User
    .where((u) => u.id.eq(targetUserId))
    .updateFirst({ status });

  await createNotification({
    userId: targetUserId,
    type: 'ADMIN_NOTICE',
    title: status === 'SUSPENDED' ? 'Account suspended' : 'Account reactivated',
    message:
      status === 'SUSPENDED'
        ? 'Your account has been suspended by an administrator.'
        : 'Your account has been reactivated by an administrator.',
  });

  return stripPassword(updated!);
}

export async function updateUserRoleByAdmin(
  adminId: number,
  targetUserId: number,
  role: UserRoleValue
) {
  if (!VALID_ROLES.includes(role)) {
    throw new AppError(400, 'Invalid user role');
  }

  if (adminId === targetUserId && role !== 'ADMINISTRATOR') {
    throw new AppError(400, 'Administrators cannot demote their own role');
  }

  const existing = await db.orm.public.User
    .where((u) => u.id.eq(targetUserId))
    .first();

  if (!existing) {
    throw new AppError(404, 'User not found');
  }

  const updated = await db.orm.public.User
    .where((u) => u.id.eq(targetUserId))
    .updateFirst({ role });

  await createNotification({
    userId: targetUserId,
    type: 'ADMIN_NOTICE',
    title: 'Account role updated',
    message: `Your account role has been updated to ${role.replaceAll('_', ' ')}.`,
  });

  return stripPassword(updated!);
}

export async function getModerationQueue() {
  const [listings, products, orders] = await Promise.all([
    db.orm.public.AdoptionListing
      .include('shelterStaff', (u) => u.select('id', 'name', 'email'))
      .orderBy((l) => l.createdAt.desc())
      .limit(50)
      .all(),
    db.orm.public.Product
      .include('shop', (s) => s.select('id', 'name', 'ownerId'))
      .orderBy((p) => p.createdAt.desc())
      .limit(50)
      .all(),
    db.orm.public.Order
      .include('customer', (u) => u.select('id', 'name', 'email'))
      .include('items')
      .orderBy((o) => o.createdAt.desc())
      .limit(30)
      .all(),
  ]);

  return {
    listings: listings.map((l) => ({
      ...l,
      adoptionFee: toMoneyNumber(l.adoptionFee),
    })),
    products: products.map((p) => ({
      ...p,
      price: toMoneyNumber(p.price),
    })),
    orders: orders.map((o) => ({
      ...o,
      totalAmount: toMoneyNumber(o.totalAmount),
      items: o.items.map((i) => ({
        ...i,
        unitPrice: toMoneyNumber(i.unitPrice),
        subtotal: toMoneyNumber(i.subtotal),
      })),
    })),
  };
}

export async function moderateListingByAdmin(
  listingId: number,
  status: ListingStatus
) {
  if (!VALID_MODERATION_LISTING_STATUSES.includes(status)) {
    throw new AppError(400, 'Invalid listing status');
  }

  const existing = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .first();

  if (!existing) {
    throw new AppError(404, 'Adoption listing not found');
  }

  const updated = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .updateFirst({ status });

  await createNotification({
    userId: existing.shelterStaffId,
    type: 'ADMIN_NOTICE',
    title: `Listing moderated: ${existing.name}`,
    message: `An administrator updated the listing status for ${existing.name} to ${status}.`,
    link: '/shelter/animals',
  });

  return {
    ...updated!,
    adoptionFee: toMoneyNumber(updated!.adoptionFee),
  };
}

export async function moderateProductByAdmin(
  productId: number,
  isApproved: boolean
) {
  if (typeof isApproved !== 'boolean') {
    throw new AppError(400, 'isApproved must be a boolean');
  }

  const existing = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .include('shop')
    .first();

  if (!existing) {
    throw new AppError(404, 'Product not found');
  }

  const updated = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .updateFirst({ isApproved });

  await createNotification({
    userId: existing.shop.ownerId,
    type: 'ADMIN_NOTICE',
    title: `Product ${isApproved ? 'approved' : 'hidden'}: ${existing.name}`,
    message: isApproved
      ? `Your product "${existing.name}" is approved and visible in the marketplace.`
      : `Your product "${existing.name}" was hidden during moderation review.`,
    link: '/shop/products',
  });

  return {
    ...updated!,
    price: toMoneyNumber(updated!.price),
  };
}

export async function broadcastAdminNotification(input: {
  userId?: number;
  role?: UserRoleValue;
  title: string;
  message: string;
  link?: string;
}) {
  const title = input.title?.trim();
  const message = input.message?.trim();

  if (!title || !message) {
    throw new AppError(400, 'Notification title and message are required');
  }

  let targetIds: number[] = [];

  if (input.userId !== undefined) {
    const user = await db.orm.public.User
      .where((u) => u.id.eq(input.userId!))
      .first();
    if (!user) {
      throw new AppError(404, 'Target user not found');
    }
    targetIds = [user.id];
  } else if (input.role !== undefined) {
    if (!VALID_ROLES.includes(input.role)) {
      throw new AppError(400, 'Invalid target role');
    }
    const users = await db.orm.public.User
      .where({ role: input.role })
      .select('id')
      .all();
    targetIds = users.map((u) => u.id);
  } else {
    const users = await db.orm.public.User.select('id').all();
    targetIds = users.map((u) => u.id);
  }

  for (const uid of targetIds) {
    await createNotification({
      userId: uid,
      type: 'ADMIN_NOTICE',
      title,
      message,
      link: input.link?.trim() || null,
    });
  }

  return { sentCount: targetIds.length };
}
