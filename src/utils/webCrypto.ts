/**
 * Browser-native Web Crypto helpers (PBKDF2 + AES-256-GCM)
 * Enables full passcode lock and optional at-rest file encryption directly in
 * Mac, iPad, and iPhone browsers when running in Google Drive Cloud Mode (zero backend!).
 */

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function randomSaltBase64(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

async function deriveBits(passcode: string, saltStr: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltStr),
      iterations: 120000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

export async function webHashPasscode(passcode: string): Promise<{ salt: string; hash: string }> {
  const salt = randomSaltBase64();
  const derived = await deriveBits(passcode, `auth:${salt}`);
  return { salt, hash: bytesToBase64(derived) };
}

export async function webVerifyPasscode(
  passcode: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  const derived = await deriveBits(passcode, `auth:${salt}`);
  return bytesToBase64(derived) === expectedHash;
}

export async function webDeriveAesKey(passcode: string, salt: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(`enc:${salt}`),
      iterations: 120000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function webEncryptString(plaintext: string, key: CryptoKey): Promise<string> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const enc = new TextEncoder();
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plaintext)
  );
  return JSON.stringify({
    v: 2,
    alg: 'aes-256-gcm-web',
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipherBuf)),
  });
}

export async function webDecryptString(payload: string, key: CryptoKey): Promise<string> {
  const parsed = JSON.parse(payload) as { iv: string; data: string };
  const iv = base64ToBytes(parsed.iv);
  const data = base64ToBytes(parsed.data);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    data as BufferSource
  );
  return new TextDecoder().decode(plainBuf);
}
