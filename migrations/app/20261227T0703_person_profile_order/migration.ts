#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/87339c9a2a7c3125d7cb4888eb38f649b4cf36c2fee00f0c26ef5c68d2974eb0/contract';
import startContract from '../../snapshots/87339c9a2a7c3125d7cb4888eb38f649b4cf36c2fee00f0c26ef5c68d2974eb0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bb982fbbde92763bd2a8737e225d09f1aa50347e403427415d6ae3cbb1b0abb7/contract';
import endContract from '../../snapshots/bb982fbbde92763bd2a8737e225d09f1aa50347e403427415d6ae3cbb1b0abb7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'project_members',
        column: col('personOrder', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'publication_authors',
        column: col('personOrder', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
