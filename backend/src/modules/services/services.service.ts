import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import {
  AppError,
  parseMoneyInput,
  toMoneyNumber,
} from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';

export type ServiceBookingStatusValue =
  | 'PENDING'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'RESCHEDULE_PROPOSED'
  | 'CANCELLED'
  | 'COMPLETED';

const TERMINAL_BOOKING_STATUSES: ServiceBookingStatusValue[] = [
  'DECLINED',
  'CANCELLED',
  'COMPLETED',
];

const PROVIDER_REVIEW_STATUSES: ServiceBookingStatusValue[] = [
  'CONFIRMED',
  'DECLINED',
  'RESCHEDULE_PROPOSED',
  'COMPLETED',
];

function todayIsoDate(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function assertValidFutureDate(dateStr: unknown, fieldName: string): string {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    throw new AppError(400, `${fieldName} must be in YYYY-MM-DD format`);
  }
  const clean = dateStr.trim();
  if (clean < todayIsoDate()) {
    throw new AppError(400, `${fieldName} cannot be in the past`);
  }
  return clean;
}

function formatService<T extends { price: string }>(svc: T) {
  return {
    ...svc,
    price: toMoneyNumber(svc.price),
  };
}

function formatBooking<
  T extends { priceSnapshot: string; service?: { price: string } | null },
>(booking: T) {
  return {
    ...booking,
    priceSnapshot: toMoneyNumber(booking.priceSnapshot),
    ...(booking.service ? { service: formatService(booking.service) } : {}),
  };
}

export async function listPublicServices(filters: {
  category?: string;
  search?: string;
}) {
  const category = filters.category?.trim();
  const search = filters.search?.trim().toLowerCase();

  const all = await db.orm.public.PetService
    .where((s) => s.isActive.eq(true))
    .include('provider', (q) => q.select('id', 'name', 'email', 'phone'))
    .orderBy((s) => s.id.asc())
    .all();

  const filtered = all.filter((s) => {
    if (category && category !== 'All' && s.category.toLowerCase() !== category.toLowerCase()) {
      return false;
    }
    if (search) {
      const hay = `${s.name} ${s.category} ${s.description}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return filtered.map(formatService);
}

export async function listProviderServices(actorId: number, actorRole: string) {
  const isAdmin = actorRole === 'ADMINISTRATOR';
  const services = await db.orm.public.PetService
    .with((q) => (!isAdmin ? q.where((s) => s.providerId.eq(actorId)) : undefined))
    .orderBy((s) => s.createdAt.desc())
    .all();

  return services.map(formatService);
}

export async function createProviderService(
  providerId: number,
  input: {
    name: string;
    category?: string;
    description: string;
    price: number | string;
    emoji?: string;
    cardBg?: string;
    isActive?: boolean;
  }
) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const description =
    typeof input.description === 'string' ? input.description.trim() : '';
  if (!name || !description) {
    throw new AppError(400, 'Service name and description are required');
  }

  const price = parseMoneyInput(input.price, 'price');
  if (Number(price) <= 0) {
    throw new AppError(400, 'price must be greater than zero');
  }

  const created = await db.orm.public.PetService.create({
    providerId,
    name,
    category:
      typeof input.category === 'string' && input.category.trim()
        ? input.category.trim()
        : 'Care',
    description,
    price,
    emoji:
      typeof input.emoji === 'string' && input.emoji.trim()
        ? input.emoji.trim()
        : '🐾',
    cardBg:
      typeof input.cardBg === 'string' && input.cardBg.trim()
        ? input.cardBg.trim()
        : 'bg-green',
    isActive: typeof input.isActive === 'boolean' ? input.isActive : true,
  });

  return formatService(created);
}

export async function updateProviderService(
  serviceId: number,
  actorId: number,
  actorRole: string,
  input: {
    name?: string;
    category?: string;
    description?: string;
    price?: number | string;
    emoji?: string;
    cardBg?: string;
    isActive?: boolean;
  }
) {
  const existing = await db.orm.public.PetService
    .where((s) => s.id.eq(serviceId))
    .first();

  if (!existing) {
    throw new AppError(404, 'Service not found');
  }

  if (existing.providerId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only update your own services');
  }

  const data: Record<string, unknown> = {};
  if (input.name !== undefined) {
    const clean = typeof input.name === 'string' ? input.name.trim() : '';
    if (!clean) throw new AppError(400, 'name cannot be empty');
    data.name = clean;
  }
  if (input.description !== undefined) {
    const clean =
      typeof input.description === 'string' ? input.description.trim() : '';
    if (!clean) throw new AppError(400, 'description cannot be empty');
    data.description = clean;
  }
  if (input.category !== undefined) {
    const clean =
      typeof input.category === 'string' ? input.category.trim() : '';
    if (clean) data.category = clean;
  }
  if (input.price !== undefined) {
    const parsed = parseMoneyInput(input.price, 'price');
    if (Number(parsed) <= 0) {
      throw new AppError(400, 'price must be greater than zero');
    }
    data.price = parsed;
  }
  if (input.emoji !== undefined && typeof input.emoji === 'string' && input.emoji.trim()) {
    data.emoji = input.emoji.trim();
  }
  if (input.cardBg !== undefined && typeof input.cardBg === 'string' && input.cardBg.trim()) {
    data.cardBg = input.cardBg.trim();
  }
  if (typeof input.isActive === 'boolean') {
    data.isActive = input.isActive;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'No fields provided to update');
  }

  const updated = await db.orm.public.PetService
    .where((s) => s.id.eq(serviceId))
    .updateFirst(data as any);

  return formatService(updated!);
}

export async function deleteProviderService(
  serviceId: number,
  actorId: number,
  actorRole: string
) {
  const existing = await db.orm.public.PetService
    .where((s) => s.id.eq(serviceId))
    .first();

  if (!existing) {
    throw new AppError(404, 'Service not found');
  }

  if (existing.providerId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only delete your own services');
  }

  const deleted = await db.orm.public.PetService
    .where((s) => s.id.eq(serviceId))
    .deleteFirst();

  return formatService(deleted!);
}

export async function createServiceBooking(
  ownerId: number,
  input: {
    serviceId: number;
    requestedDate: string;
    petId?: number;
    notes?: string;
  }
) {
  const requestedDate = assertValidFutureDate(
    input.requestedDate,
    'requestedDate'
  );

  return db.transaction(async (tx) => {
    const service = await tx.orm.public.PetService
      .where((s) => and(s.id.eq(input.serviceId), s.isActive.eq(true)))
      .first();

    if (!service) {
      throw new AppError(404, 'Service not found or inactive');
    }

    let resolvedPetId: number | null = null;
    if (input.petId !== undefined) {
      const pet = await tx.orm.public.Pet
        .where((p) => p.id.eq(input.petId!))
        .first();
      if (!pet || pet.ownerId !== ownerId) {
        throw new AppError(404, 'Pet not found');
      }
      resolvedPetId = pet.id;
    }

    const owner = await tx.orm.public.User
      .where((u) => u.id.eq(ownerId))
      .first();

    const booking = await tx.orm.public.ServiceBooking.create({
      serviceId: service.id,
      ownerId,
      providerId: service.providerId,
      petId: resolvedPetId,
      requestedDate,
      notes: typeof input.notes === 'string' ? input.notes.trim() || null : null,
      priceSnapshot: service.price,
      status: 'PENDING',
    });

    await createNotification(
      {
        userId: service.providerId,
        type: 'SERVICE_BOOKING',
        title: `New booking for ${service.name}`,
        message: `${owner?.name || 'A pet owner'} booked ${service.name} for ${requestedDate}.`,
        link: '/provider/bookings',
      },
      tx
    );

    return formatBooking({ ...booking, service });
  });
}

export async function listMyServiceBookings(ownerId: number) {
  const bookings = await db.orm.public.ServiceBooking
    .where((b) => b.ownerId.eq(ownerId))
    .include('service')
    .include('provider', (q) => q.select('id', 'name', 'email', 'phone'))
    .include('pet', (q) => q.select('id', 'name', 'species'))
    .orderBy((b) => b.createdAt.desc())
    .all();

  return bookings.map(formatBooking);
}

export async function listProviderBookings(actorId: number, actorRole: string) {
  const isAdmin = actorRole === 'ADMINISTRATOR';
  const bookings = await db.orm.public.ServiceBooking
    .with((q) => (!isAdmin ? q.where((b) => b.providerId.eq(actorId)) : undefined))
    .include('service')
    .include('owner', (q) => q.select('id', 'name', 'email', 'phone'))
    .include('pet', (q) => q.select('id', 'name', 'species'))
    .orderBy((b) => b.createdAt.desc())
    .all();

  const formatted = bookings.map(formatBooking);
  const confirmedRevenue = formatted
    .filter((b) => ['CONFIRMED', 'COMPLETED'].includes(b.status))
    .reduce((sum, b) => sum + b.priceSnapshot, 0);

  return {
    bookings: formatted,
    confirmedRevenue: Math.round(confirmedRevenue * 100) / 100,
  };
}

export async function updateServiceBookingStatusByProvider(
  bookingId: number,
  actorId: number,
  actorRole: string,
  input: {
    status: ServiceBookingStatusValue;
    proposedDate?: string;
  }
) {
  if (!PROVIDER_REVIEW_STATUSES.includes(input.status)) {
    throw new AppError(400, 'Invalid booking status');
  }

  let proposedDate: string | null = null;
  if (input.status === 'RESCHEDULE_PROPOSED') {
    proposedDate = assertValidFutureDate(input.proposedDate, 'proposedDate');
  }

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.ServiceBooking
      .where((b) => b.id.eq(bookingId))
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError(404, 'Service booking not found');
    }

    if (existing.providerId !== actorId && actorRole !== 'ADMINISTRATOR') {
      throw new AppError(403, 'You can only manage bookings for your own services');
    }

    if (TERMINAL_BOOKING_STATUSES.includes(existing.status as ServiceBookingStatusValue)) {
      throw new AppError(
        409,
        `Cannot update a booking that is already ${existing.status}`
      );
    }

    const updated = await tx.orm.public.ServiceBooking
      .where((b) => b.id.eq(existing.id))
      .updateFirst({
        status: input.status,
        proposedDate,
      });

    const service = await tx.orm.public.PetService
      .where((s) => s.id.eq(existing.serviceId))
      .first();

    const msgMap: Record<string, string> = {
      CONFIRMED: `Your booking for ${service?.name || 'pet service'} on ${existing.requestedDate} has been confirmed.`,
      DECLINED: `Your booking request for ${service?.name || 'pet service'} on ${existing.requestedDate} was declined.`,
      RESCHEDULE_PROPOSED: `Provider proposed a new date for ${service?.name || 'pet service'}: ${proposedDate}.`,
      COMPLETED: `Your ${service?.name || 'pet service'} booking has been marked completed.`,
    };

    await createNotification(
      {
        userId: existing.ownerId,
        type: 'SERVICE_BOOKING',
        title: `Service booking ${input.status.toLowerCase().replace(/_/g, ' ')}`,
        message: msgMap[input.status] || 'Your service booking status was updated.',
        link: '/owner/service-bookings',
      },
      tx
    );

    return formatBooking(updated!);
  });
}

export async function respondToServiceBookingByOwner(
  bookingId: number,
  ownerId: number,
  action: 'ACCEPT_RESCHEDULE' | 'CANCEL'
) {
  if (!['ACCEPT_RESCHEDULE', 'CANCEL'].includes(action)) {
    throw new AppError(400, 'Invalid action. Use ACCEPT_RESCHEDULE or CANCEL');
  }

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.ServiceBooking
      .where((b) => b.id.eq(bookingId))
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError(404, 'Service booking not found');
    }

    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'You can only manage your own service bookings');
    }

    if (TERMINAL_BOOKING_STATUSES.includes(existing.status as ServiceBookingStatusValue)) {
      throw new AppError(
        409,
        `Cannot modify a booking that is already ${existing.status}`
      );
    }

    if (action === 'ACCEPT_RESCHEDULE') {
      if (existing.status !== 'RESCHEDULE_PROPOSED' || !existing.proposedDate) {
        throw new AppError(409, 'No proposed date available to accept');
      }

      const updated = await tx.orm.public.ServiceBooking
        .where((b) => b.id.eq(existing.id))
        .updateFirst({
          requestedDate: existing.proposedDate,
          proposedDate: null,
          status: 'CONFIRMED',
        });

      await createNotification(
        {
          userId: existing.providerId,
          type: 'SERVICE_BOOKING',
          title: 'Service reschedule accepted',
          message: `Pet owner accepted the proposed date (${existing.proposedDate}).`,
          link: '/provider/bookings',
        },
        tx
      );

      return formatBooking(updated!);
    }

    const updated = await tx.orm.public.ServiceBooking
      .where((b) => b.id.eq(existing.id))
      .updateFirst({
        status: 'CANCELLED',
      });

    await createNotification(
      {
        userId: existing.providerId,
        type: 'SERVICE_BOOKING',
        title: 'Service booking cancelled',
        message: `Pet owner cancelled the booking requested for ${existing.requestedDate}.`,
        link: '/provider/bookings',
      },
      tx
    );

    return formatBooking(updated!);
  });
}
