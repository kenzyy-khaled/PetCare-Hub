#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/00fc8b80b37981d10ab62f7d19a51ebc80fef6d8023abe1868ae423ca6f7a941/contract';
import endContract from '../../snapshots/00fc8b80b37981d10ab62f7d19a51ebc80fef6d8023abe1868ae423ca6f7a941/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a4e6d6f655c531bbf4da2ec4b093e9c1ddcadf9ed5753b225ad8d215ee89b04b/contract';
import startContract from '../../snapshots/a4e6d6f655c531bbf4da2ec4b093e9c1ddcadf9ed5753b225ad8d215ee89b04b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'MedicalRecord',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('diagnosis', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('petId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('prescription', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('symptoms', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('treatment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('veterinarianId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('visitDate', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MedicalRecord',
        index: 'MedicalRecord_petId_idx_2a5350a7',
        columns: ['petId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MedicalRecord',
        index: 'MedicalRecord_veterinarianId_idx_fd16cbdb',
        columns: ['veterinarianId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MedicalRecord',
        foreignKey: {
          name: 'MedicalRecord_petId_fkey',
          columns: ['petId'],
          references: { schema: 'public', table: 'Pet', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MedicalRecord',
        foreignKey: {
          name: 'MedicalRecord_veterinarianId_fkey',
          columns: ['veterinarianId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
