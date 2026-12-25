import { and, or } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError, parseMoneyInput, toMoneyNumber } from '../../utils/http.js';
import { createNotification } from '../notifications/notifications.service.js';

export type ListingStatus =
  | 'AVAILABLE'
  | 'ON_HOLD'
  | 'ADOPTED'
  | 'PENDING_MODERATION'
  | 'REJECTED';

export type ApplicationStatus =
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'DECLINED'
  | 'RESCHEDULE_PROPOSED'
  | 'CONFIRMED'
  | 'CANCELLED';

const PUBLIC_LISTING_STATUSES: ListingStatus[] = [
  'AVAILABLE',
  'ON_HOLD',
  'ADOPTED',
];

const SHELTER_MUTABLE_STATUSES: ListingStatus[] = [
  'AVAILABLE',
  'ON_HOLD',
  'ADOPTED',
];

const VALID_LISTING_STATUSES: ListingStatus[] = [
  'AVAILABLE',
  'ON_HOLD',
  'ADOPTED',
  'PENDING_MODERATION',
  'REJECTED',
];

const VALID_REVIEW_STATUSES: ApplicationStatus[] = [
  'IN_REVIEW',
  'APPROVED',
  'DECLINED',
  'RESCHEDULE_PROPOSED',
  'CONFIRMED',
];

const ACTIVE_APPLICATION_STATUSES: ApplicationStatus[] = [
  'SUBMITTED',
  'IN_REVIEW',
  'RESCHEDULE_PROPOSED',
  'CONFIRMED',
  'APPROVED',
];

function formatListing<T extends { adoptionFee: string }>(listing: T) {
  return {
    ...listing,
    adoptionFee: toMoneyNumber(listing.adoptionFee),
  };
}

function formatApplication<
  T extends { fee: string; listing?: { adoptionFee: string } | null },
>(application: T) {
  return {
    ...application,
    fee: toMoneyNumber(application.fee),
    ...(application.listing
      ? { listing: formatListing(application.listing) }
      : {}),
  };
}

export interface CreateListingInput {
  name: string;
  species: string;
  breed: string;
  age: string;
  sex?: string;
  healthStatus?: string;
  temperament?: string;
  description?: string;
  imageUrl?: string;
  cardColor?: string;
  adoptionFee?: number | string;
  status?: ListingStatus;
}

// Public browse: NEVER leaks PENDING_MODERATION or REJECTED listings
export async function listPublicAdoptionListings(filters: {
  species?: string;
  search?: string;
  status?: string;
}) {
  const species = filters.species?.trim();
  const speciesFilter = species && species !== 'All' ? species : undefined;
  const search = filters.search?.trim();
  const statusInput = filters.status?.trim() as ListingStatus | undefined;

  let effectiveStatus: ListingStatus = 'AVAILABLE';
  if (statusInput) {
    if (!PUBLIC_LISTING_STATUSES.includes(statusInput)) {
      return [];
    }
    effectiveStatus = statusInput;
  }

  const listings = await db.orm.public.AdoptionListing
    .where({ status: effectiveStatus })
    .with((q) => (speciesFilter ? q.where((l) => l.species.ilike(speciesFilter)) : undefined))
    .with(
      (q) =>
        search
          ? q.where((l) =>
              or(
                l.name.ilike(`%${search}%`),
                l.breed.ilike(`%${search}%`),
                l.temperament.ilike(`%${search}%`),
                l.species.ilike(`%${search}%`)
              )
            )
          : undefined
    )
    .include('shelterStaff', (u) => u.select('id', 'name', 'email'))
    .include('applications', (a) => a.count())
    .orderBy((l) => l.createdAt.desc())
    .all();

  return listings.map((l) => ({
    ...formatListing(l),
    applicationsCount: l.applications,
  }));
}

// Protected shelter/admin listing view (scoped to shelterStaffId for SHELTER_STAFF)
export async function listShelterAdoptionListings(
  actorId: number,
  actorRole: string
) {
  const listings = await db.orm.public.AdoptionListing
    .with((q) =>
      actorRole !== 'ADMINISTRATOR'
        ? q.where({ shelterStaffId: actorId })
        : undefined
    )
    .include('shelterStaff', (u) => u.select('id', 'name', 'email'))
    .include('applications', (a) => a.count())
    .orderBy((l) => l.createdAt.desc())
    .all();

  return listings.map((l) => ({
    ...formatListing(l),
    applicationsCount: l.applications,
  }));
}

export async function getAdoptionListingById(listingId: number) {
  const listing = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .include('shelterStaff', (u) => u.select('id', 'name', 'email'))
    .include('applications', (a) => a.count())
    .first();

  if (!listing || !PUBLIC_LISTING_STATUSES.includes(listing.status as ListingStatus)) {
    throw new AppError(404, 'Adoption listing not found');
  }

  return {
    ...formatListing(listing),
    applicationsCount: listing.applications,
  };
}

export async function createAdoptionListing(
  shelterStaffId: number,
  input: CreateListingInput
) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const species = typeof input.species === 'string' ? input.species.trim() : '';
  const breed = typeof input.breed === 'string' ? input.breed.trim() : '';
  const age = typeof input.age === 'string' ? input.age.trim() : '';

  if (!name || !species || !breed || !age) {
    throw new AppError(400, 'Name, species, breed, and age are required');
  }

  const adoptionFee =
    input.adoptionFee !== undefined
      ? parseMoneyInput(input.adoptionFee, 'adoptionFee')
      : '500.00';

  const status: ListingStatus = input.status ?? 'AVAILABLE';
  if (!SHELTER_MUTABLE_STATUSES.includes(status)) {
    throw new AppError(400, 'Invalid listing status');
  }

  const created = await db.orm.public.AdoptionListing.create({
    name,
    species,
    breed,
    age,
    sex: typeof input.sex === 'string' ? input.sex.trim() || null : null,
    healthStatus:
      typeof input.healthStatus === 'string' && input.healthStatus.trim()
        ? input.healthStatus.trim()
        : 'Healthy & Vaccinated',
    temperament:
      typeof input.temperament === 'string' ? input.temperament.trim() || null : null,
    description:
      typeof input.description === 'string' ? input.description.trim() || null : null,
    imageUrl:
      typeof input.imageUrl === 'string' ? input.imageUrl.trim() || null : null,
    cardColor:
      typeof input.cardColor === 'string' && input.cardColor.trim()
        ? input.cardColor.trim()
        : '#78bfd2',
    adoptionFee,
    status,
    shelterStaffId,
  });

  return formatListing(created);
}

export async function updateAdoptionListing(
  listingId: number,
  actorId: number,
  actorRole: string,
  input: Partial<CreateListingInput>
) {
  const existing = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .first();

  if (!existing) {
    throw new AppError(404, 'Adoption listing not found');
  }

  if (existing.shelterStaffId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only update your own adoption listings');
  }

  // Prevent shelter staff from overriding admin moderation rejections/holds
  if (
    actorRole !== 'ADMINISTRATOR' &&
    ['REJECTED', 'PENDING_MODERATION'].includes(existing.status) &&
    input.status !== undefined &&
    input.status !== existing.status
  ) {
    throw new AppError(
      403,
      'Only an administrator can change the status of a moderated listing'
    );
  }

  const data: Record<string, unknown> = {};

  for (const field of ['name', 'species', 'breed', 'age'] as const) {
    if (input[field] !== undefined) {
      if (typeof input[field] !== 'string' || !input[field]!.trim()) {
        throw new AppError(400, `${field} cannot be empty`);
      }
      data[field] = input[field]!.trim();
    }
  }

  for (const field of [
    'sex',
    'healthStatus',
    'temperament',
    'description',
    'imageUrl',
    'cardColor',
  ] as const) {
    if (input[field] !== undefined) {
      data[field] =
        typeof input[field] === 'string' ? input[field]!.trim() || null : null;
    }
  }

  if (input.adoptionFee !== undefined) {
    data.adoptionFee = parseMoneyInput(input.adoptionFee, 'adoptionFee');
  }

  if (input.status !== undefined) {
    const allowed =
      actorRole === 'ADMINISTRATOR'
        ? VALID_LISTING_STATUSES
        : SHELTER_MUTABLE_STATUSES;
    if (!allowed.includes(input.status)) {
      throw new AppError(400, 'Invalid listing status');
    }
    data.status = input.status;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'No fields provided to update');
  }

  const updated = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .updateFirst(data as any);

  if (!updated) {
    throw new AppError(404, 'Adoption listing not found');
  }

  return formatListing(updated);
}

export async function deleteAdoptionListing(
  listingId: number,
  actorId: number,
  actorRole: string
) {
  const existing = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .first();

  if (!existing) {
    throw new AppError(404, 'Adoption listing not found');
  }

  if (existing.shelterStaffId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only delete your own adoption listings');
  }

  const deleted = await db.orm.public.AdoptionListing
    .where((l) => l.id.eq(listingId))
    .deleteFirst();

  if (!deleted) {
    throw new AppError(404, 'Adoption listing not found');
  }

  return formatListing(deleted);
}

export interface SubmitApplicationInput {
  listingId: number;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  homeType: string;
  experience: string;
  collectionDate: string;
  paymentArrangement?: string;
  notes?: string;
}

export async function submitAdoptionApplication(
  applicantId: number,
  input: SubmitApplicationInput
) {
  const requiredFields: Array<[keyof SubmitApplicationInput, string]> = [
    ['fullName', 'Full name'],
    ['email', 'Email'],
    ['phone', 'Phone'],
    ['address', 'Address'],
    ['city', 'City'],
    ['homeType', 'Home type'],
    ['experience', 'Pet experience'],
    ['collectionDate', 'Preferred collection date'],
  ];

  for (const [key, label] of requiredFields) {
    const val = input[key];
    if (typeof val !== 'string' || !val.trim()) {
      throw new AppError(400, `${label} is required`);
    }
  }

  const { created, listing } = await db.transaction(async (tx) => {
    const lockedListing = await tx.orm.public.AdoptionListing
      .where((l) => l.id.eq(input.listingId))
      .forUpdate()
      .first();

    if (!lockedListing) {
      throw new AppError(404, 'Adoption listing not found');
    }

    if (lockedListing.status !== 'AVAILABLE') {
      throw new AppError(
        409,
        `This animal is currently ${lockedListing.status.toLowerCase()} and not accepting applications`
      );
    }

    const existingActive = await tx.orm.public.AdoptionApplication
      .where((a) =>
        and(
          a.listingId.eq(lockedListing.id),
          a.applicantId.eq(applicantId),
          a.status.in(ACTIVE_APPLICATION_STATUSES)
        )
      )
      .first();

    if (existingActive) {
      throw new AppError(
        409,
        'You already have an active adoption application for this animal'
      );
    }

    const app = await tx.orm.public.AdoptionApplication.create({
      listingId: lockedListing.id,
      applicantId,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      city: input.city.trim(),
      homeType: input.homeType.trim(),
      experience: input.experience.trim(),
      collectionDate: input.collectionDate.trim(),
      paymentArrangement:
        typeof input.paymentArrangement === 'string' &&
        input.paymentArrangement.trim()
          ? input.paymentArrangement.trim()
          : 'Pay on collection',
      notes: typeof input.notes === 'string' ? input.notes.trim() || null : null,
      fee: lockedListing.adoptionFee,
      status: 'SUBMITTED',
    });

    await createNotification(
      {
        userId: lockedListing.shelterStaffId,
        type: 'ADOPTION_APPLICATION',
        title: `New adoption application for ${lockedListing.name}`,
        message: `${input.fullName.trim()} applied to adopt ${lockedListing.name} (preferred collection: ${input.collectionDate.trim()}).`,
        link: '/shelter/applications',
      },
      tx
    );

    return { created: app, listing: lockedListing };
  });

  return formatApplication({ ...created, listing });
}

export async function getMyAdoptionApplications(applicantId: number) {
  const apps = await db.orm.public.AdoptionApplication
    .where((a) => a.applicantId.eq(applicantId))
    .include('listing')
    .orderBy((a) => a.createdAt.desc())
    .all();

  return apps.map((a) => formatApplication(a));
}

export async function getAllAdoptionApplications(
  actorId: number,
  actorRole: string,
  filters: {
    status?: string;
    listingId?: number;
  }
) {
  const statusInput = filters.status?.trim() as ApplicationStatus | undefined;
  let listingIdFilter = filters.listingId;

  let ownedListingIds: number[] | undefined;
  if (actorRole !== 'ADMINISTRATOR') {
    const ownedListings = await db.orm.public.AdoptionListing
      .where({ shelterStaffId: actorId })
      .select('id')
      .all();
    ownedListingIds = ownedListings.map((l) => l.id);
    if (ownedListingIds.length === 0) {
      return [];
    }
    if (listingIdFilter !== undefined && !ownedListingIds.includes(listingIdFilter)) {
      return [];
    }
  }

  const apps = await db.orm.public.AdoptionApplication
    .with((q) =>
      ownedListingIds !== undefined
        ? q.where((a) => a.listingId.in(ownedListingIds!))
        : undefined
    )
    .with((q) => (statusInput !== undefined ? q.where({ status: statusInput }) : undefined))
    .with((q) => (listingIdFilter !== undefined ? q.where({ listingId: listingIdFilter }) : undefined))
    .include('listing')
    .include('applicant', (u) => u.select('id', 'name', 'email', 'phone'))
    .orderBy((a) => a.createdAt.desc())
    .all();

  return apps.map((a) => formatApplication(a));
}

export async function updateAdoptionApplicationStatus(
  applicationId: number,
  reviewerId: number,
  reviewerRole: string,
  input: {
    status: ApplicationStatus;
    reviewNotes?: string;
    proposedCollectionDate?: string;
  }
) {
  if (!VALID_REVIEW_STATUSES.includes(input.status)) {
    throw new AppError(400, 'Invalid adoption application status');
  }

  if (
    input.status === 'RESCHEDULE_PROPOSED' &&
    (typeof input.proposedCollectionDate !== 'string' ||
      !input.proposedCollectionDate.trim())
  ) {
    throw new AppError(
      400,
      'proposedCollectionDate is required when proposing a reschedule'
    );
  }

  const { updated, listing } = await db.transaction(async (tx) => {
    const existing = await tx.orm.public.AdoptionApplication
      .where((a) => a.id.eq(applicationId))
      .forUpdate()
      .first();

    if (!existing) {
      throw new AppError(404, 'Adoption application not found');
    }

    const lockedListing = await tx.orm.public.AdoptionListing
      .where((l) => l.id.eq(existing.listingId))
      .forUpdate()
      .first();

    if (!lockedListing) {
      throw new AppError(404, 'Adoption listing not found');
    }

    // Critical #1: Enforce shelter staff ownership of the listing
    if (
      lockedListing.shelterStaffId !== reviewerId &&
      reviewerRole !== 'ADMINISTRATOR'
    ) {
      throw new AppError(
        403,
        'You can only review applications for your own adoption listings'
      );
    }

    // Important #3: Enforce valid application & listing transitions
    if (existing.status === 'CANCELLED' || existing.status === 'DECLINED') {
      throw new AppError(
        409,
        `Cannot update an application that is already ${existing.status.toLowerCase()}`
      );
    }

    if (existing.status === 'APPROVED' && input.status !== 'DECLINED') {
      throw new AppError(
        409,
        'An approved adoption application can only be declined if revoked'
      );
    }

    if (
      input.status === 'APPROVED' &&
      lockedListing.status === 'ADOPTED'
    ) {
      throw new AppError(
        409,
        'This animal has already been adopted under another application'
      );
    }

    const app = await tx.orm.public.AdoptionApplication
      .where((a) => a.id.eq(applicationId))
      .updateFirst({
        status: input.status,
        reviewedById: reviewerId,
        reviewNotes:
          typeof input.reviewNotes === 'string'
            ? input.reviewNotes.trim() || existing.reviewNotes
            : existing.reviewNotes,
        ...(input.proposedCollectionDate !== undefined
          ? {
              proposedCollectionDate:
                typeof input.proposedCollectionDate === 'string'
                  ? input.proposedCollectionDate.trim() || null
                  : null,
            }
          : {}),
      });

    if (!app) {
      throw new AppError(404, 'Adoption application not found');
    }

    if (input.status === 'APPROVED') {
      await tx.orm.public.AdoptionListing
        .where((l) => l.id.eq(lockedListing.id))
        .updateFirst({ status: 'ADOPTED' });
    } else if (input.status === 'DECLINED' && existing.status === 'APPROVED') {
      await tx.orm.public.AdoptionListing
        .where((l) => l.id.eq(lockedListing.id))
        .updateFirst({ status: 'AVAILABLE' });
    }

    const statusMessageMap: Record<string, string> = {
      IN_REVIEW: `Your adoption application for ${lockedListing.name} is now under review.`,
      APPROVED: `Congratulations! Your adoption application for ${lockedListing.name} was approved.`,
      DECLINED: `Your adoption application for ${lockedListing.name} was declined.`,
      RESCHEDULE_PROPOSED: `Shelter proposed a new collection date (${input.proposedCollectionDate?.trim()}) for ${lockedListing.name}.`,
      CONFIRMED: `Your adoption collection for ${lockedListing.name} is confirmed.`,
    };

    await createNotification(
      {
        userId: existing.applicantId,
        type: 'ADOPTION_STATUS',
        title: `Adoption update: ${lockedListing.name}`,
        message:
          statusMessageMap[input.status] ?? `Status updated to ${input.status}.`,
        link: '/owner/adoption-requests',
      },
      tx
    );

    return { updated: app, listing: lockedListing };
  });

  return formatApplication({ ...updated, listing });
}

export async function respondToAdoptionApplication(
  applicationId: number,
  applicantId: number,
  action: 'CONFIRM' | 'CANCEL'
) {
  const existing = await db.orm.public.AdoptionApplication
    .where((a) => a.id.eq(applicationId))
    .include('listing')
    .first();

  if (!existing || existing.applicantId !== applicantId) {
    throw new AppError(404, 'Adoption application not found');
  }

  if (action === 'CONFIRM') {
    if (existing.status !== 'RESCHEDULE_PROPOSED') {
      throw new AppError(
        409,
        'Only applications with a proposed reschedule can be confirmed'
      );
    }

    const updated = await db.transaction(async (tx) => {
      const app = await tx.orm.public.AdoptionApplication
        .where((a) => a.id.eq(applicationId))
        .updateFirst({
          status: 'CONFIRMED',
          collectionDate:
            existing.proposedCollectionDate ?? existing.collectionDate,
          proposedCollectionDate: null,
        });

      await createNotification(
        {
          userId: existing.listing.shelterStaffId,
          type: 'ADOPTION_STATUS',
          title: `Collection confirmed for ${existing.listing.name}`,
          message: `${existing.fullName} confirmed the updated collection date (${existing.proposedCollectionDate ?? existing.collectionDate}).`,
          link: '/shelter/applications',
        },
        tx
      );

      return app!;
    });

    return formatApplication({ ...updated, listing: existing.listing });
  }

  if (action === 'CANCEL') {
    if (['APPROVED', 'DECLINED', 'CANCELLED'].includes(existing.status)) {
      throw new AppError(
        409,
        `Cannot cancel an application with status ${existing.status}`
      );
    }

    const updated = await db.orm.public.AdoptionApplication
      .where((a) => a.id.eq(applicationId))
      .updateFirst({ status: 'CANCELLED' });

    return formatApplication({ ...updated!, listing: existing.listing });
  }

  throw new AppError(400, 'Action must be CONFIRM or CANCEL');
}
