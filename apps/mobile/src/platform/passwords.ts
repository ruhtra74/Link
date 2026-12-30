/**
 * Hachage des mots de passe avec Argon2id (libsodium), réglage retenu au test B :
 * 3 passes, 64 Mo, environ 0,36 s sur un téléphone de milieu de gamme.
 *
 * Format stocké (proche du format PHC) : $argon2id$v=19$m=65536,t=3,p=1$<sel base64>$<empreinte base64>
 * Les paramètres sont relus à la vérification : on pourra les renforcer plus tard sans casser
 * les mots de passe existants.
 */
import type { PasswordHasher } from '@link/core';
import {
  crypto_pwhash,
  crypto_pwhash_ALG_ARGON2ID13,
  crypto_pwhash_SALTBYTES,
  from_base64,
  randombytes_buf,
  to_base64,
} from 'react-native-libsodium';

const OPS = 3;
const MEM_KIB = 64 * 1024;
const HASH_BYTES = 32;

/** Laisse l'écran afficher un indicateur avant le calcul (bloquant ~0,3 s). */
const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 16));

function derive(password: string, salt: Uint8Array, ops: number, memKib: number): Uint8Array {
  return crypto_pwhash(HASH_BYTES, password, salt, ops, memKib * 1024, crypto_pwhash_ALG_ARGON2ID13);
}

/** Comparaison en temps constant (évite de révéler où les empreintes diffèrent). */
function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export const argon2idHasher: PasswordHasher = {
  async hash(password) {
    await yieldToUi();
    const salt = randombytes_buf(crypto_pwhash_SALTBYTES);
    const hash = derive(password, salt, OPS, MEM_KIB);
    return `$argon2id$v=19$m=${MEM_KIB},t=${OPS},p=1$${to_base64(salt)}$${to_base64(hash)}`;
  },

  async verify(password, stored) {
    const match = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=1\$([^$]+)\$([^$]+)$/.exec(stored);
    if (!match) return false;
    await yieldToUi();
    const [, mem, ops, salt, hash] = match;
    return equal(derive(password, from_base64(salt!), Number(ops), Number(mem)), from_base64(hash!));
  },
};
