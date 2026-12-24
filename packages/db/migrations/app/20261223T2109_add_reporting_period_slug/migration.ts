#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/230a0d547f9e00536ca820a315e8db8538b72cb9dec99c6d64be13666c44b3ee/contract';
import endContract from '../../snapshots/230a0d547f9e00536ca820a315e8db8538b72cb9dec99c6d64be13666c44b3ee/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/7ac50985240d677cb83513259616faae7767997a94cc58bf36be0399b131e005/contract';
import startContract from '../../snapshots/7ac50985240d677cb83513259616faae7767997a94cc58bf36be0399b131e005/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import citext from '@prisma/orm-postgres-contrib/citext/runtime';

const client = postgres({ contract: contractFromJson<End>(endContract), extensions: [citext] });
const { sql: db, contract } = client;

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'platform',
        table: 'reporting_period',
        column: col('slug', 'citext', { codecRef: { codecId: 'pg/citext@1' } }),
      }),
      this.dataTransform(contract, 'backfill-reporting-period-slug', {
        backfillsColumn: { schema: 'platform', table: 'reporting_period', column: 'slug' },
        check: () => db.platform.reporting_period.select('id').where((f, fns) => fns.eq(f.slug, null)).limit(1),
        // Kebab-case the period name. Empty names become "period". Reserved "items" becomes "items-2".
        run: () =>
          db.platform.reporting_period
            .update((f, fns) => ({
              slug: fns.raw`CASE
                WHEN COALESCE(NULLIF(trim(both '-' from lower(regexp_replace(${f.name}::text, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'period') = 'items'
                  THEN 'items-2'
                ELSE COALESCE(NULLIF(trim(both '-' from lower(regexp_replace(${f.name}::text, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'period')
              END`.returns('pg/citext@1'),
            }))
            .where((f, fns) => fns.eq(f.slug, null)),
      }),
      this.dataTransform(contract, 'dedupe-reporting-period-slug', {
        check: () =>
          db.platform.reporting_period
            .select('id')
            .where((f, fns) =>
              fns.raw`EXISTS (
                SELECT 1 FROM platform.reporting_period AS other
                WHERE other."tenantId" = ${f.tenantId}
                  AND other.slug = ${f.slug}
                  AND other.id <> ${f.id}
              )`.returns('pg/bool@1'),
            )
            .limit(1),
        run: () =>
          db.platform.reporting_period
            .update((f, fns) => ({
              slug: fns.raw`(
                ${f.slug}::text || '-' || (
                  SELECT (COUNT(*) + 1)::text
                  FROM platform.reporting_period AS earlier
                  WHERE earlier."tenantId" = ${f.tenantId}
                    AND earlier.slug = ${f.slug}
                    AND (earlier."createdAt", earlier.id) < (${f.createdAt}, ${f.id})
                )
              )`.returns('pg/citext@1'),
            }))
            .where((f, fns) =>
              fns.raw`EXISTS (
                SELECT 1 FROM platform.reporting_period AS earlier
                WHERE earlier."tenantId" = ${f.tenantId}
                  AND earlier.slug = ${f.slug}
                  AND (earlier."createdAt", earlier.id) < (${f.createdAt}, ${f.id})
              )`.returns('pg/bool@1'),
            ),
      }),
      this.setNotNull({ schema: 'platform', table: 'reporting_period', column: 'slug' }),
      this.addUnique({
        schema: 'platform',
        table: 'reporting_period',
        constraint: 'reporting_period_tenantId_slug_key',
        columns: ['tenantId', 'slug'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
