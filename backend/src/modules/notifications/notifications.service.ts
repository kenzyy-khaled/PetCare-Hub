import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError } from '../../utils/http.js';

export type NotificationTypeValue =
  | 'ADOPTION_APPLICATION'
  | 'ADOPTION_STATUS'
  | 'ORDER_PLACED'
  | 'ORDER_STATUS'
  | 'PAYMENT_UPDATE'
  | 'INVENTORY_ALERT'
  | 'APPOINTMENT_UPDATE'
  | 'SERVICE_BOOKING'
  | 'ADMIN_NOTICE'
  | 'SYSTEM';

export interface CreateNotificationInput {
  userId: number;
  type?: NotificationTypeValue;
  title: string;
  message: string;
  link?: string | null;
}

type DbLike = Pick<typeof db, 'orm'>;

export async function createNotification(
  input: CreateNotificationInput,
  client: DbLike = db
) {
  return client.orm.public.Notification.create({
    userId: input.userId,
    type: input.type ?? 'SYSTEM',
    title: input.title.trim(),
    message: input.message.trim(),
    link: input.link?.trim() || null,
    isRead: false,
  });
}

export async function getUserNotifications(
  userId: number,
  unreadOnly = false
) {
  const notifications = await db.orm.public.Notification
    .where((n) => n.userId.eq(userId))
    .with((q) => unreadOnly === true && q.where({ isRead: false }))
    .orderBy((n) => n.createdAt.desc())
    .all();

  const unreadAgg = await db.orm.public.Notification
    .where((n) => and(n.userId.eq(userId), n.isRead.eq(false)))
    .aggregate((a) => ({ count: a.count() }));

  return {
    notifications,
    unreadCount: unreadAgg.count,
  };
}

export async function markNotificationRead(
  notificationId: number,
  userId: number
) {
  const existing = await db.orm.public.Notification
    .where((n) => n.id.eq(notificationId))
    .first();

  if (!existing || existing.userId !== userId) {
    throw new AppError(404, 'Notification not found');
  }

  return db.orm.public.Notification
    .where((n) => n.id.eq(notificationId))
    .updateFirst({
      isRead: true,
      readAt: new Date(),
    });
}

export async function markAllNotificationsRead(userId: number) {
  const updatedCount = await db.orm.public.Notification
    .where((n) => and(n.userId.eq(userId), n.isRead.eq(false)))
    .updateAndCount({
      isRead: true,
      readAt: new Date(),
    });

  return { updatedCount };
}

export async function deleteNotification(
  notificationId: number,
  userId: number
) {
  const existing = await db.orm.public.Notification
    .where((n) => n.id.eq(notificationId))
    .first();

  if (!existing || existing.userId !== userId) {
    throw new AppError(404, 'Notification not found');
  }

  return db.orm.public.Notification
    .where((n) => n.id.eq(notificationId))
    .deleteFirst();
}
