import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashUserPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(
    password.normalize("NFKC"),
    salt,
    KEY_LENGTH
  )) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyUserPassword(params: {
  password: string;
  hash: string;
}): Promise<boolean> {
  const [salt, keyHex] = params.hash.split(":");
  if (!salt || !keyHex) {
    return false;
  }
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedKey = (await scryptAsync(
    params.password.normalize("NFKC"),
    salt,
    KEY_LENGTH
  )) as Buffer;
  if (keyBuffer.length !== derivedKey.length) {
    return false;
  }
  return timingSafeEqual(keyBuffer, derivedKey);
}
