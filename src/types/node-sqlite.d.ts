declare module "node:sqlite" {
  export interface StatementResultingChanges {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  export interface StatementSync {
    get(...params: Array<string | number | null | Uint8Array | bigint>): unknown;
    all(...params: Array<string | number | null | Uint8Array | bigint>): unknown[];
    run(...params: Array<string | number | null | Uint8Array | bigint>): StatementResultingChanges;
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}
