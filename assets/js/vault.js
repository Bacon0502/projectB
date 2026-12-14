const encoder = new TextEncoder();
const decoder = new TextDecoder();
const iterations = 600000;
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const random = size => crypto.getRandomValues(new Uint8Array(size));

async function derive(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function wrapKey(dek, password) {
  const salt = random(16), iv = random(12), key = await derive(password, salt);
  return { salt: b64(salt), iv: b64(iv), ciphertext: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, dek)), iterations };
}
async function unwrapKey(wrapped, password) {
  const key = await derive(password, unb64(wrapped.salt));
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(wrapped.iv) }, key, unb64(wrapped.ciphertext)));
}
function makeRecoveryCode() {
  const bytes = random(20);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{1,5}/g).join('-');
}

export const vaultCrypto = {
  async create(password) {
    const dek = random(32), recoveryCode = makeRecoveryCode();
    const config = { schemaVersion: 1, kdf: 'PBKDF2-HMAC-SHA-256', wrappedDekMaster: await wrapKey(dek, password), wrappedDekRecovery: await wrapKey(dek, recoveryCode), createdAt: Date.now(), updatedAt: Date.now() };
    return { config, recoveryCode, dek };
  },
  async unlock(config, password, mode = 'master') {
    return mode === 'recovery' ? unwrapKey(config.wrappedDekRecovery, password) : unwrapKey(config.wrappedDekMaster, password);
  },
  async resetPassword(config, dek, password) {
    return { ...config, wrappedDekMaster: await wrapKey(dek, password), updatedAt: Date.now() };
  },
  async encrypt(dek, value) {
    const iv = random(12), key = await crypto.subtle.importKey('raw', dek, 'AES-GCM', false, ['encrypt']);
    return { schemaVersion: 1, iv: b64(iv), ciphertext: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(value)))), updatedAt: Date.now() };
  },
  async decrypt(dek, entry) {
    const key = await crypto.subtle.importKey('raw', dek, 'AES-GCM', false, ['decrypt']);
    return JSON.parse(decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(entry.iv) }, key, unb64(entry.ciphertext))));
  }
};
