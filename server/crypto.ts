import crypto from 'node:crypto';

const KEY_LEN = 32;
const SALT_LEN = 16;
const IV_LEN = 12;

export function hashPasscode(passcode: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(SALT_LEN).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, KEY_LEN).toString('hex');
  return { salt, hash: derived };
}

export function verifyPasscode(passcode: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(passcode, salt, KEY_LEN);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function deriveEncryptionKey(passcode: string, salt: string): Buffer {
  return crypto.scryptSync(passcode, `enc:${salt}`, KEY_LEN);
}

export function encryptString(plaintext: string, key: Buffer): string {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  });
}

export function decryptString(payload: string, key: Buffer): string {
  const parsed = JSON.parse(payload) as { iv: string; tag: string; data: string };
  const iv = Buffer.from(parsed.iv, 'base64');
  const tag = Buffer.from(parsed.tag, 'base64');
  const data = Buffer.from(parsed.data, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}
