#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3ee942adf32e75239e83b7b0fcf527e383cfc2c5093ad5c69a6cc0deff3ba3f2/contract';
import startContract from '../../snapshots/3ee942adf32e75239e83b7b0fcf527e383cfc2c5093ad5c69a6cc0deff3ba3f2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7ac50985240d677cb83513259616faae7767997a94cc58bf36be0399b131e005/contract';
import endContract from '../../snapshots/7ac50985240d677cb83513259616faae7767997a94cc58bf36be0399b131e005/contract.json' with { type: 'json' };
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
        table: 'organization',
        column: col('slug', 'citext', { codecRef: { codecId: 'pg/citext@1' } }),
      }),
      this.dataTransform(contract, 'backfill-organization-slug', {
        backfillsColumn: { schema: 'platform', table: 'organization', column: 'slug' },
        check: () => db.platform.organization.select('id').where((f, fns) => fns.eq(f.slug, null)).limit(1),
        // The SQL builder cannot kebab-case a name, so the slug is computed in SQL from the organization name.
        run: () =>
          db.platform.organization
            .update((f, fns) => ({
              slug: fns.raw`COALESCE(NULLIF(trim(both '-' from lower(regexp_replace(${f.name}::text, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'organization')`.returns(
                'pg/citext@1',
              ),
            }))
            .where((f, fns) => fns.eq(f.slug, null)),
      }),
      this.setNotNull({ schema: 'platform', table: 'organization', column: 'slug' }),
      this.addUnique({
        schema: 'platform',
        table: 'organization',
        constraint: 'organization_tenantId_slug_key',
        columns: ['tenantId', 'slug'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
