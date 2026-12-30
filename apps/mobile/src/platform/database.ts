/**
 * Implémentation de l'interface `Database` de @link/core sur op-sqlite (SQLCipher).
 *
 * - La base est chiffrée avec une clé aléatoire de 32 octets, créée au premier lancement et
 *   gardée dans le coffre sécurisé du téléphone (jamais dans la base ni dans le code).
 * - Une seule connexion : les opérations sont sérialisées pour qu'une requête lancée pendant une
 *   transaction ne s'y mélange pas (même comportement que l'adaptateur de test node:sqlite).
 */
import { open, type DB } from '@op-engineering/op-sqlite';
import type { Database, QueryResult, SqlExecutor, SqlValue } from '@link/core';
import { randombytes_buf, to_base64 } from 'react-native-libsodium';

import { KEYS, readSecure, writeSecure } from './secure-storage';

const DB_NAME = 'link.db';

async function getOrCreateKey(): Promise<string> {
  const existing = await readSecure(KEYS.dbKey);
  if (existing) return existing;
  const key = to_base64(randombytes_buf(32));
  await writeSecure(KEYS.dbKey, key);
  return key;
}

function wrap(db: DB): Database {
  const run = async (sql: string, params: readonly SqlValue[] = []): Promise<QueryResult> => {
    const result = await db.execute(sql, params as SqlValue[] as never);
    return { rows: (result.rows ?? []) as QueryResult['rows'], changes: result.rowsAffected ?? 0 };
  };

  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = <T>(fn: () => Promise<T>): Promise<T> => {
    const result = queue.then(fn);
    queue = result.catch(() => undefined);
    return result;
  };

  return {
    execute: (sql, params) => exclusive(() => run(sql, params)),
    transaction: <T>(fn: (tx: SqlExecutor) => Promise<T>) =>
      exclusive(async () => {
        await run('BEGIN');
        try {
          const value = await fn({ execute: run });
          await run('COMMIT');
          return value;
        } catch (error) {
          await run('ROLLBACK');
          throw error;
        }
      }),
    close: () => exclusive(async () => db.close()),
  };
}

/** Ouvre (ou crée) la base chiffrée de l'application. */
export async function openAppDatabase(): Promise<Database> {
  return wrap(open({ name: DB_NAME, encryptionKey: await getOrCreateKey() }));
}
