import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptSecret, decryptSecret } from '../utils/crypto.js';
import { createProjectSchema } from '../schemas/projectSchema.js';
import { registerSchema, loginSchema, resetPasswordSchema } from '../schemas/userSchema.js';
import { deleteProject } from '../controllers/projects/deleteProject.js';

test('AES-256-GCM encryptSecret and decryptSecret round-trip and tamper detection', () => {
  const prevKey = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = 'unit-test-master-key-do-not-use-in-prod';

  try {
    const plain = 'aura_scoped_token_abc123';
    const enc1 = encryptSecret(plain);
    const enc2 = encryptSecret(plain);

    assert.notEqual(enc1, enc2, 'Each encryption call must use a fresh random IV');
    assert.equal(decryptSecret(enc1), plain);
    assert.equal(decryptSecret(enc2), plain);

    const tampered = `${enc1.slice(0, -2)}${enc1.endsWith('ff') ? '00' : 'ff'}`;
    assert.throws(() => decryptSecret(tampered), 'Tampered ciphertext must fail authentication');

    delete process.env.ENCRYPTION_KEY;
    assert.throws(() => encryptSecret(plain), /ENCRYPTION_KEY/);
  } finally {
    if (prevKey !== undefined) {
      process.env.ENCRYPTION_KEY = prevKey;
    } else {
      delete process.env.ENCRYPTION_KEY;
    }
  }
});

test('createProjectSchema accepts valid http/https URLs and rejects unsafe schemes', () => {
  const ok = createProjectSchema.safeParse({
    name: '  Store API  ',
    baseUrl: 'https://store.example.com',
  });
  assert.equal(ok.success, true);
  assert.equal(ok.data.name, 'Store API');

  const bad = createProjectSchema.safeParse({
    name: 'X',
    baseUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.success, false);
  assert.ok(Array.isArray(bad.error.issues) && bad.error.issues.length >= 2);
});

test('Zod v4 user auth schemas expose error.issues on invalid payloads', () => {
  const badRegister = registerSchema.safeParse({ name: 'A', email: 'bad', password: '123' });
  assert.equal(badRegister.success, false);
  assert.ok(badRegister.error.issues.length > 0);

  const badLogin = loginSchema.safeParse({ email: 'bad', password: '' });
  assert.equal(badLogin.success, false);
  assert.ok(badLogin.error.issues.length > 0);

  const badReset = resetPasswordSchema.safeParse({ email: 'bad', otp: '12', newPassword: '123' });
  assert.equal(badReset.success, false);
  assert.ok(badReset.error.issues.length > 0);
});

test('deleteProject rejects malformed UUIDs with 400 before hitting PostgreSQL', async () => {
  let statusCode = null;
  let body = null;

  const req = { user: { id: 1 }, params: { projectId: 'not-a-valid-uuid' } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await deleteProject(req, res);
  assert.equal(statusCode, 400);
  assert.equal(body.success, false);
  assert.equal(body.error, 'Invalid project ID');
});
