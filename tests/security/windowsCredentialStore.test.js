'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { WindowsCredentialStore } = require('../../src/electron/windowsCredentialStore');

test('Windows credential store migrates legacy data and refuses unavailable encryption', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'token-store-test-'));
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: value => Buffer.from(value).map(byte => byte ^ 123),
    decryptString: value => Buffer.from(value).map(byte => byte ^ 123).toString()
  };
  try {
    const store = new WindowsCredentialStore(dir, storage);
    const document = { version: 1, credentials: { secret: 'test-value' }, migrations: {} };
    fs.writeFileSync(store.filePath, JSON.stringify(document));
    assert.deepEqual(store.readDocument(), document);
    store.writeDocument(document);
    assert.equal(fs.readFileSync(store.filePath, 'utf8').includes('test-value'), false);
    assert.deepEqual(store.readDocument(), document);
    storage.isEncryptionAvailable = () => false;
    assert.throws(() => store.readDocument());
    assert.throws(() => store.writeDocument(document));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
