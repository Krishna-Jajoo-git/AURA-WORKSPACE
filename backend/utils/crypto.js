import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

const getEncryptionKey = () => {
  const rawKey = process.env.ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error('ENCRYPTION_KEY is not defined in environment variables.');
  }
  return crypto.createHash('sha256').update(rawKey).digest();
};

/**
 * Encrypt a plaintext secret (such as a project MCP token) using AES-256-GCM.
 * Returns `<ivHex>:<authTagHex>:<ciphertextHex>`.
 */
export const encryptSecret = (plainText) => {
  if (typeof plainText !== 'string' || !plainText) {
    throw new Error('Plaintext secret must be a non-empty string.');
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

/**
 * Decrypt an AES-256-GCM string formatted as `<ivHex>:<authTagHex>:<ciphertextHex>`.
 * Throws if the format is invalid, the key is wrong, or the payload was tampered with.
 */
export const decryptSecret = (encryptedText) => {
  if (typeof encryptedText !== 'string' || !encryptedText) {
    throw new Error('Encrypted secret must be a non-empty string.');
  }

  const parts = encryptedText.split(':');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw new Error('Invalid encrypted secret format.');
  }

  const [ivHex, authTagHex, ciphertextHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const ciphertext = Buffer.from(ciphertextHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
};
