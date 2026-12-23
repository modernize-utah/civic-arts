#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3ee942adf32e75239e83b7b0fcf527e383cfc2c5093ad5c69a6cc0deff3ba3f2/contract';
import endContract from '../../snapshots/3ee942adf32e75239e83b7b0fcf527e383cfc2c5093ad5c69a6cc0deff3ba3f2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e9d558e765e66eb37391c1da47ebd4ae68c1b57b2b27a915ea5400d07acb4d10/contract';
import startContract from '../../snapshots/e9d558e765e66eb37391c1da47ebd4ae68c1b57b2b27a915ea5400d07acb4d10/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'platform',
        table: 'tenant',
        column: col('parentWebsiteLink', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
