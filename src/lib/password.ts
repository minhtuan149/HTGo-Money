import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";

const ITERATIONS = 120_000;
const KEY_LENGTH = 32;
const DIGEST = "sha256";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST).toString("hex");
  return `${ITERATIONS}:${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [iterationsValue, salt, originalHash] = storedHash.split(":");
  const iterations = Number(iterationsValue);

  if (!iterations || !salt || !originalHash) {
    return false;
  }

  const hash = pbkdf2Sync(password, salt, iterations, KEY_LENGTH, DIGEST);
  const original = Buffer.from(originalHash, "hex");

  return hash.length === original.length && timingSafeEqual(hash, original);
}
