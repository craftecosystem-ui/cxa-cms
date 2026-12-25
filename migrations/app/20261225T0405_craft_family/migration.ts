#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/9324a551c9cd8ae1fe2d5599e5dba8697e21be66651d9900407c0ba21e4528c3/contract';
import startContract from '../../snapshots/9324a551c9cd8ae1fe2d5599e5dba8697e21be66651d9900407c0ba21e4528c3/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/a34a56844c3c16e0240d7b17fe627e3566769cb5591bc61b36fee646928fb6e9/contract';
import endContract from '../../snapshots/a34a56844c3c16e0240d7b17fe627e3566769cb5591bc61b36fee646928fb6e9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'crafts',
        column: col('family', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
