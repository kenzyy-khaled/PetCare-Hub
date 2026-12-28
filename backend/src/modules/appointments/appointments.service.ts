import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError } from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';

export const DEFAULT_CLINIC_SLOTS = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
];

export type AppointmentStatusValue =
  | 'PENDING'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'RESCHEDULE_PROPOSED'
  | 'CANCELLED'
  | 'COMPLETED';

const ACTIVE_SLOT_STATUSES: AppointmentStatusValue[] = [
  'PENDING',
  'CONFIRMED',
  'RESCHEDULE_PROPOSED',
];

const TERMINAL_STATUSES: AppointmentStatusValue[] = [
  'DECLINED',
  'CANCELLED',
  'COMPLETED',
];

const VET_REVIEW_STATUSES: AppointmentStatusValue[] = [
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

function parseHoursJson(raw: string | null | undefined): string[] {
  if (!raw) return [...DEFAULT_CLINIC_SLOTS];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
    }
  } catch {
    // fallback below
  }
  return [...DEFAULT_CLINIC_SLOTS];
}

async function resolveDefaultVeterinarian(veterinarianId?: number) {
  if (veterinarianId) {
    const vet = await db.orm.public.User
      .where((u) => and(u.id.eq(veterinarianId), u.role.eq('VETERINARIAN'), u.status.eq('ACTIVE')))
      .first();
    if (!vet) {
      throw new AppError(404, 'Veterinarian not found');
    }
    return vet;
  }

  const demoVet = await db.orm.public.User
    .where((u) => and(u.email.eq('vet@petcarehub.demo'), u.role.eq('VETERINARIAN'), u.status.eq('ACTIVE')))
    .first();
  if (demoVet) return demoVet;

  const firstVet = await db.orm.public.User
    .where((u) => and(u.role.eq('VETERINARIAN'), u.status.eq('ACTIVE')))
    .orderBy((u) => u.id.asc())
    .first();
  if (!firstVet) {
    throw new AppError(404, 'No active veterinarian is available');
  }
  return firstVet;
}

async function ensureVetAvailability(veterinarianId: number, vetName: string) {
  const existing = await db.orm.public.VetAvailability
    .where((v) => v.veterinarianId.eq(veterinarianId))
    .first();
  if (existing) return existing;

  return db.orm.public.VetAvailability.create({
    veterinarianId,
    clinicName: `${vetName} · Veterinary Clinic`,
    openHours: JSON.stringify(DEFAULT_CLINIC_SLOTS),
  });
}

export async function getClinicAvailability(params: {
  date?: string;
  veterinarianId?: number;
}) {
  const vet = await resolveDefaultVeterinarian(params.veterinarianId);
  const avail = await ensureVetAvailability(vet.id, vet.name);
  const openHours = parseHoursJson(avail.openHours);

  const targetDate =
    typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date.trim())
      ? params.date.trim()
      : todayIsoDate();

  const existingAppts = await db.orm.public.VetAppointment
    .where((a) =>
      and(
        a.veterinarianId.eq(vet.id),
        a.appointmentDate.eq(targetDate),
        a.status.in(ACTIVE_SLOT_STATUSES)
      )
    )
    .all();

  const busySlots = existingAppts.map((a) => a.timeSlot);
  const availableSlots = openHours.filter((slot) => !busySlots.includes(slot));

  return {
    veterinarianId: vet.id,
    veterinarianName: vet.name,
    clinicName: avail.clinicName,
    date: targetDate,
    openHours,
    busySlots,
    availableSlots,
    allSlots: DEFAULT_CLINIC_SLOTS,
  };
}

export async function updateVetAvailability(
  veterinarianId: number,
  openHoursInput: unknown,
  clinicName?: string
) {
  if (!Array.isArray(openHoursInput)) {
    throw new AppError(400, 'openHours must be an array of time slots');
  }

  const cleaned = Array.from(
    new Set(
      openHoursInput
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  const vet = await db.orm.public.User
    .where((u) => u.id.eq(veterinarianId))
    .first();
  if (!vet) {
    throw new AppError(404, 'Veterinarian not found');
  }

  const existing = await ensureVetAvailability(veterinarianId, vet.name);
  const updated = await db.orm.public.VetAvailability
    .where((v) => v.id.eq(existing.id))
    .updateFirst({
      openHours: JSON.stringify(cleaned),
      ...(typeof clinicName === 'string' && clinicName.trim()
        ? { clinicName: clinicName.trim() }
        : {}),
    });

  return {
    veterinarianId,
    veterinarianName: vet.name,
    clinicName: updated?.clinicName ?? existing.clinicName,
    openHours: cleaned,
  };
}

export interface CreateAppointmentInput {
  petId: number;
  veterinarianId?: number;
  appointmentDate: string;
  timeSlot: string;
  reason: string;
  notes?: string;
}

export async function createVetAppointment(
  ownerId: number,
  input: CreateAppointmentInput
) {
  const appointmentDate = assertValidFutureDate(
    input.appointmentDate,
    'appointmentDate'
  );
  const timeSlot =
    typeof input.timeSlot === 'string' ? input.timeSlot.trim() : '';
  const reason =
    typeof input.reason === 'string' ? input.reason.trim() : '';

  if (!timeSlot) {
    throw new AppError(400, 'timeSlot is required');
  }
  if (!reason) {
    throw new AppError(400, 'Visit reason is required');
  }

  const vet = await resolveDefaultVeterinarian(input.veterinarianId);
  await ensureVetAvailability(vet.id, vet.name);

  return db.transaction(async (tx) => {
    // Serialize concurrent bookings for this veterinarian
    await tx.orm.public.User
      .where((u) => u.id.eq(vet.id))
      .forUpdate()
      .first();

    const pet = await tx.orm.public.Pet
      .where((p) => p.id.eq(input.petId))
      .first();

    if (!pet || pet.ownerId !== ownerId) {
      throw new AppError(404, 'Pet not found');
    }

    const avail = await tx.orm.public.VetAvailability
      .where((v) => v.veterinarianId.eq(vet.id))
      .first();
    const openHours = parseHoursJson(avail?.openHours);

    if (!openHours.includes(timeSlot)) {
      throw new AppError(
        409,
        `Time slot "${timeSlot}" is not currently open in the clinic schedule`
      );
    }

    const conflict = await tx.orm.public.VetAppointment
      .where((a) =>
        and(
          a.veterinarianId.eq(vet.id),
          a.appointmentDate.eq(appointmentDate),
          a.timeSlot.eq(timeSlot),
          a.status.in(ACTIVE_SLOT_STATUSES)
        )
      )
      .first();

    if (conflict) {
      throw new AppError(
        409,
        'That time slot was just booked. Please choose another open hour.'
      );
    }

    const owner = await tx.orm.public.User
      .where((u) => u.id.eq(ownerId))
      .first();

    const created = await tx.orm.public.VetAppointment.create({
      ownerId,
      petId: pet.id,
      veterinarianId: vet.id,
      appointmentDate,
      timeSlot,
      reason,
      notes: typeof input.notes === 'string' ? input.notes.trim() || null : null,
      status: 'PENDING',
    });

    await createNotification(
      {
        userId: vet.id,
        type: 'APPOINTMENT_UPDATE',
        title: `New appointment request for ${pet.name}`,
        message: `${owner?.name || 'A pet owner'} requested ${reason} on ${appointmentDate} at ${timeSlot}.`,
        link: '/veterinarian/appointments',
      },
      tx
    );

    return {
      ...created,
      pet: {
        id: pet.id,
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
        imageUrl: pet.imageUrl,
      },
      veterinarian: {
        id: vet.id,
        name: vet.name,
        email: vet.email,
      },
    };
  });
}

export async function listMyAppointments(ownerId: number) {
  const appointments = await db.orm.public.VetAppointment
    .where((a) => a.ownerId.eq(ownerId))
    .include('pet', (q) =>
      q.select('id', 'name', 'species', 'breed', 'imageUrl', 'vaccinationStatus')
    )
    .include('veterinarian', (q) => q.select('id', 'name', 'email'))
    .orderBy((a) => a.createdAt.desc())
    .all();

  return appointments;
}

export async function listVetAppointments(actorId: number, actorRole: string) {
  const isAdmin = actorRole === 'ADMINISTRATOR';
  const appointments = await db.orm.public.VetAppointment
    .with((q) => (!isAdmin ? q.where((a) => a.veterinarianId.eq(actorId)) : undefined))
    .include('pet', (q) =>
      q.select('id', 'name', 'species', 'breed', 'imageUrl', 'vaccinationStatus')
    )
    .include('owner', (q) => q.select('id', 'name', 'email', 'phone'))
    .orderBy((a) => a.createdAt.desc())
    .all();

  return appointments;
}

export async function updateAppointmentStatusByVet(
  appointmentId: number,
  actorId: number,
  actorRole: string,
  input: {
    status: AppointmentStatusValue;
    proposedDate?: string;
    proposedTime?: string;
  }
) {
  if (!VET_REVIEW_STATUSES.includes(input.status)) {
    throw new AppError(400, 'Invalid appointment status');
  }

  let proposedDate: string | null = null;
  let proposedTime: string | null = null;
  if (input.status === 'RESCHEDULE_PROPOSED') {
    proposedDate = assertValidFutureDate(input.proposedDate, 'proposedDate');
    proposedTime =
      typeof input.proposedTime === 'string' && input.proposedTime.trim()
        ? input.proposedTime.trim()
        : null;
    if (!proposedTime) {
      throw new AppError(400, 'proposedTime is required when proposing a reschedule');
    }
  }

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.VetAppointment
      .where((a) => a.id.eq(appointmentId))
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError(404, 'Appointment not found');
    }

    if (existing.veterinarianId !== actorId && actorRole !== 'ADMINISTRATOR') {
      throw new AppError(403, 'You can only review appointments assigned to your clinic');
    }

    if (TERMINAL_STATUSES.includes(existing.status as AppointmentStatusValue)) {
      throw new AppError(
        409,
        `Cannot update an appointment that is already ${existing.status}`
      );
    }

    const updated = await tx.orm.public.VetAppointment
      .where((a) => a.id.eq(existing.id))
      .updateFirst({
        status: input.status,
        proposedDate,
        proposedTime,
      });

    const pet = await tx.orm.public.Pet
      .where((p) => p.id.eq(existing.petId))
      .first();

    const msgMap: Record<string, string> = {
      CONFIRMED: `Your vet appointment for ${pet?.name || 'your pet'} on ${existing.appointmentDate} at ${existing.timeSlot} has been confirmed.`,
      DECLINED: `Your vet appointment request for ${pet?.name || 'your pet'} on ${existing.appointmentDate} was declined.`,
      RESCHEDULE_PROPOSED: `The veterinarian suggested a new time for ${pet?.name || 'your pet'}: ${proposedDate} at ${proposedTime}.`,
      COMPLETED: `Your vet visit for ${pet?.name || 'your pet'} has been marked completed.`,
    };

    await createNotification(
      {
        userId: existing.ownerId,
        type: 'APPOINTMENT_UPDATE',
        title: `Vet appointment ${input.status.toLowerCase().replace(/_/g, ' ')}`,
        message: msgMap[input.status] || 'Your vet appointment was updated.',
        link: '/owner/appointments',
      },
      tx
    );

    return updated;
  });
}

export async function respondToAppointmentByOwner(
  appointmentId: number,
  ownerId: number,
  action: 'ACCEPT_RESCHEDULE' | 'KEEP_OPEN' | 'CANCEL'
) {
  if (!['ACCEPT_RESCHEDULE', 'KEEP_OPEN', 'CANCEL'].includes(action)) {
    throw new AppError(400, 'Invalid action. Use ACCEPT_RESCHEDULE, KEEP_OPEN, or CANCEL');
  }

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.VetAppointment
      .where((a) => a.id.eq(appointmentId))
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError(404, 'Appointment not found');
    }

    if (existing.ownerId !== ownerId) {
      throw new AppError(403, 'You can only manage your own appointments');
    }

    if (TERMINAL_STATUSES.includes(existing.status as AppointmentStatusValue)) {
      throw new AppError(
        409,
        `Cannot modify an appointment that is already ${existing.status}`
      );
    }

    if (action === 'ACCEPT_RESCHEDULE') {
      if (
        existing.status !== 'RESCHEDULE_PROPOSED' ||
        !existing.proposedDate ||
        !existing.proposedTime
      ) {
        throw new AppError(409, 'No reschedule proposal to accept');
      }

      await tx.orm.public.User
        .where((u) => u.id.eq(existing.veterinarianId))
        .forUpdate()
        .first();

      const conflict = await tx.orm.public.VetAppointment
        .where((a) =>
          and(
            a.veterinarianId.eq(existing.veterinarianId),
            a.appointmentDate.eq(existing.proposedDate!),
            a.timeSlot.eq(existing.proposedTime!),
            a.status.in(ACTIVE_SLOT_STATUSES)
          )
        )
        .first();

      if (conflict && conflict.id !== existing.id) {
        throw new AppError(
          409,
          'The proposed time slot is no longer available'
        );
      }

      const updated = await tx.orm.public.VetAppointment
        .where((a) => a.id.eq(existing.id))
        .updateFirst({
          appointmentDate: existing.proposedDate,
          timeSlot: existing.proposedTime,
          proposedDate: null,
          proposedTime: null,
          status: 'CONFIRMED',
        });

      await createNotification(
        {
          userId: existing.veterinarianId,
          type: 'APPOINTMENT_UPDATE',
          title: 'Rescheduled appointment confirmed',
          message: `Pet owner confirmed the new clinic time: ${existing.proposedDate} at ${existing.proposedTime}.`,
          link: '/veterinarian/appointments',
        },
        tx
      );

      return updated;
    }

    if (action === 'KEEP_OPEN') {
      if (existing.status !== 'RESCHEDULE_PROPOSED') {
        throw new AppError(409, 'Appointment is not awaiting reschedule confirmation');
      }
      return tx.orm.public.VetAppointment
        .where((a) => a.id.eq(existing.id))
        .updateFirst({
          status: 'PENDING',
          proposedDate: null,
          proposedTime: null,
        });
    }

    // CANCEL
    const updated = await tx.orm.public.VetAppointment
      .where((a) => a.id.eq(existing.id))
      .updateFirst({
        status: 'CANCELLED',
      });

    await createNotification(
      {
        userId: existing.veterinarianId,
        type: 'APPOINTMENT_UPDATE',
        title: 'Appointment cancelled by owner',
        message: `Appointment on ${existing.appointmentDate} at ${existing.timeSlot} was cancelled.`,
        link: '/veterinarian/appointments',
      },
      tx
    );

    return updated;
  });
}
