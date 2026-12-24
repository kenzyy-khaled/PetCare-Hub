#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/a4e6d6f655c531bbf4da2ec4b093e9c1ddcadf9ed5753b225ad8d215ee89b04b/contract';
import endContract from '../../snapshots/a4e6d6f655c531bbf4da2ec4b093e9c1ddcadf9ed5753b225ad8d215ee89b04b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/fcc955ce3e7a79eae9754cff05a0bf9c0a8c5c2fea696294c2767c5dada3e983/contract';
import startContract from '../../snapshots/fcc955ce3e7a79eae9754cff05a0bf9c0a8c5c2fea696294c2767c5dada3e983/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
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
      this.createTable({
        schema: 'public',
        table: 'Pet',
        columns: [
          col('allergies', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('birthDate', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('breed', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('color', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('medicalNotes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sex', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('species', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vaccinationStatus', 'text', {
            notNull: true,
            default: lit('Not recorded'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('weight', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Pet',
        index: 'Pet_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Pet',
        foreignKey: {
          name: 'Pet_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
