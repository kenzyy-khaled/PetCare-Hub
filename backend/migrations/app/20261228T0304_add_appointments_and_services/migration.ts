#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7f11d16459ae598061acad6dc10a5a53b4212647c03022eda173f7fb3affaaab/contract';
import startContract from '../../snapshots/7f11d16459ae598061acad6dc10a5a53b4212647c03022eda173f7fb3affaaab/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ec15bf8149000e3bb65556d456d0bd55330595d16982ba4b855715f2988834d3/contract';
import endContract from '../../snapshots/ec15bf8149000e3bb65556d456d0bd55330595d16982ba4b855715f2988834d3/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'Notification',
        constraint: 'Notification_type_check_ca78ce93',
      }),
      this.createTable({
        schema: 'public',
        table: 'PetService',
        columns: [
          col('cardBg', 'text', {
            notNull: true,
            default: lit('bg-green'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('category', 'text', {
            notNull: true,
            default: lit('Care'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('emoji', 'text', {
            notNull: true,
            default: lit('🐾'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('price', 'numeric(10,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 10, scale: 2 } },
          }),
          col('providerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ServiceBooking',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('petId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('priceSnapshot', 'numeric(10,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 10, scale: 2 } },
          }),
          col('proposedDate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('providerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('requestedDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('serviceId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ServiceBooking_status_check_2037b504',
            sql`"status" IN ('PENDING', 'CONFIRMED', 'DECLINED', 'RESCHEDULE_PROPOSED', 'CANCELLED', 'COMPLETED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'VetAppointment',
        columns: [
          col('appointmentDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('petId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('proposedDate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('proposedTime', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('timeSlot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('veterinarianId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'VetAppointment_status_check_2037b504',
            sql`"status" IN ('PENDING', 'CONFIRMED', 'DECLINED', 'RESCHEDULE_PROPOSED', 'CANCELLED', 'COMPLETED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'VetAvailability',
        columns: [
          col('clinicName', 'text', {
            notNull: true,
            default: lit('PetCare Hub Veterinary Clinic'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('openHours', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('veterinarianId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Notification',
        constraint: 'Notification_type_check_fea0f721',
        expression: sql`"type" IN ('ADOPTION_APPLICATION', 'ADOPTION_STATUS', 'ORDER_PLACED', 'ORDER_STATUS', 'PAYMENT_UPDATE', 'INVENTORY_ALERT', 'APPOINTMENT_UPDATE', 'SERVICE_BOOKING', 'ADMIN_NOTICE', 'SYSTEM')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'VetAvailability',
        constraint: 'VetAvailability_veterinarianId_key',
        columns: ['veterinarianId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PetService',
        index: 'PetService_isActive_idx_77fe3ba1',
        columns: ['isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PetService',
        index: 'PetService_providerId_idx_d1904c54',
        columns: ['providerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ServiceBooking',
        index: 'ServiceBooking_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ServiceBooking',
        index: 'ServiceBooking_petId_idx_2a5350a7',
        columns: ['petId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ServiceBooking',
        index: 'ServiceBooking_providerId_idx_d1904c54',
        columns: ['providerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ServiceBooking',
        index: 'ServiceBooking_serviceId_idx_b5d9acbf',
        columns: ['serviceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ServiceBooking',
        index: 'ServiceBooking_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VetAppointment',
        index: 'VetAppointment_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VetAppointment',
        index: 'VetAppointment_petId_idx_2a5350a7',
        columns: ['petId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VetAppointment',
        index: 'VetAppointment_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VetAppointment',
        index: 'VetAppointment_veterinarianId_appointmentDate_idx_1e6c5bf2',
        columns: ['veterinarianId', 'appointmentDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VetAppointment',
        index: 'VetAppointment_veterinarianId_idx_fd16cbdb',
        columns: ['veterinarianId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PetService',
        foreignKey: {
          name: 'PetService_providerId_fkey',
          columns: ['providerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ServiceBooking',
        foreignKey: {
          name: 'ServiceBooking_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ServiceBooking',
        foreignKey: {
          name: 'ServiceBooking_petId_fkey',
          columns: ['petId'],
          references: { schema: 'public', table: 'Pet', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ServiceBooking',
        foreignKey: {
          name: 'ServiceBooking_providerId_fkey',
          columns: ['providerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ServiceBooking',
        foreignKey: {
          name: 'ServiceBooking_serviceId_fkey',
          columns: ['serviceId'],
          references: { schema: 'public', table: 'PetService', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VetAppointment',
        foreignKey: {
          name: 'VetAppointment_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VetAppointment',
        foreignKey: {
          name: 'VetAppointment_petId_fkey',
          columns: ['petId'],
          references: { schema: 'public', table: 'Pet', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VetAppointment',
        foreignKey: {
          name: 'VetAppointment_veterinarianId_fkey',
          columns: ['veterinarianId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VetAvailability',
        foreignKey: {
          name: 'VetAvailability_veterinarianId_fkey',
          columns: ['veterinarianId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
