#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/87339c9a2a7c3125d7cb4888eb38f649b4cf36c2fee00f0c26ef5c68d2974eb0/contract';
import endContract from '../../snapshots/87339c9a2a7c3125d7cb4888eb38f649b4cf36c2fee00f0c26ef5c68d2974eb0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a34a56844c3c16e0240d7b17fe627e3566769cb5591bc61b36fee646928fb6e9/contract';
import startContract from '../../snapshots/a34a56844c3c16e0240d7b17fe627e3566769cb5591bc61b36fee646928fb6e9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'posts',
        column: col('sortOrder', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
