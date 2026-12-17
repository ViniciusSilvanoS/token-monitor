'use strict';

const { CredentialStore, readRegularFileNoFollow, writePrivateJsonAtomic } = require('../shared/credentialStore');

// The Windows key is managed by Electron through the OS credential protection API.
class WindowsCredentialStore extends CredentialStore {
  constructor(directory, safeStorage) {
    super(directory);
    this.safeStorage = safeStorage;
  }

  readDocument() {
    let raw;
    try {
      raw = readRegularFileNoFollow(this.filePath, { description: 'Credential store', encoding: 'utf8', mode: 0o600 });
    } catch (error) {
      if (error.code === 'ENOENT') return super.readDocument();
      throw error;
    }
    const parsed = JSON.parse(raw);
    if (parsed.encryption !== 'electron-safe-storage-v1') return super.readDocument();
    if (!this.safeStorage.isEncryptionAvailable()) throw new Error('Windows credential protection is unavailable.');
    const document = JSON.parse(this.safeStorage.decryptString(Buffer.from(parsed.data, 'base64')));
    if (document?.version !== 1 || !document.credentials || typeof document.credentials !== 'object' || !document.migrations) {
      throw new Error('Invalid encrypted credential store.');
    }
    return document;
  }

  migrateLegacy() {
    let raw;
    try {
      raw = readRegularFileNoFollow(this.filePath, { description: 'Credential store', encoding: 'utf8' });
    } catch (error) {
      if (error.code === 'ENOENT') return false;
      throw error;
    }
    if (JSON.parse(raw).encryption === 'electron-safe-storage-v1') return false;
    const document = super.readDocument();
    this.writeDocument(document);
    return true;
  }

  writeDocument(document) {
    if (!this.safeStorage.isEncryptionAvailable()) throw new Error('Windows credential protection is unavailable.');
    const data = this.safeStorage.encryptString(JSON.stringify(document)).toString('base64');
    writePrivateJsonAtomic(this.filePath, { encryption: 'electron-safe-storage-v1', data }, { fs: this.fs });
    return document;
  }
}

module.exports = { WindowsCredentialStore };
