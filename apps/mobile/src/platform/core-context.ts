/**
 * Assemble le contexte dont le cœur métier a besoin, à partir des briques du téléphone :
 * base chiffrée, horloge et fuseau de l'appareil, identifiants UUID v7, Argon2id.
 */
import { createIdGenerator, prepareDatabase, type Clock, type CoreContext } from '@link/core';
import { randombytes_buf } from 'react-native-libsodium';

import { openAppDatabase } from './database';
import { argon2idHasher } from './passwords';
import { KEYS, readSecure, writeSecure } from './secure-storage';

export const deviceClock: Clock = {
  now: () => Date.now(),
  utcOffsetMinutes: (atMs) => -new Date(atMs).getTimezoneOffset(),
};

const ids = createIdGenerator(deviceClock.now, (n) => randombytes_buf(n));

async function getOrCreateDeviceId(): Promise<string> {
  const existing = await readSecure(KEYS.deviceId);
  if (existing) return existing;
  const id = ids.newId();
  await writeSecure(KEYS.deviceId, id);
  return id;
}

/**
 * Ouvre la base, applique les migrations et renvoie le contexte du cœur métier.
 * Tant que le téléphone n'a pas été appairé comme téléphone d'employé (phase 3), il est
 * traité comme le téléphone du boss : c'est sur lui que l'entreprise sera créée.
 */
export async function createCoreContext(): Promise<CoreContext> {
  const db = await openAppDatabase();
  await prepareDatabase(db);
  const role = await readSecure(KEYS.deviceRole);
  return {
    db,
    clock: deviceClock,
    ids,
    passwords: argon2idHasher,
    device: { id: await getOrCreateDeviceId(), isBoss: role !== 'EMPLOYEE' },
  };
}
