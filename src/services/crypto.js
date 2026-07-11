// Client-side AES-256-GCM for demo mode: documents are encrypted before they
// touch localStorage, so "encrypted at rest" is literally true in the demo.
// (In Supabase mode, storage-level encryption is handled server-side.)

const KEY_STORAGE = 'smartshare_key'

async function getKey() {
  const stored = localStorage.getItem(KEY_STORAGE)
  if (stored) {
    return crypto.subtle.importKey('jwk', JSON.parse(stored), { name: 'AES-GCM' }, true, [
      'encrypt',
      'decrypt',
    ])
  }
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ])
  localStorage.setItem(KEY_STORAGE, JSON.stringify(await crypto.subtle.exportKey('jwk', key)))
  return key
}

const bytesToB64 = (buf) => {
  const bytes = new Uint8Array(buf)
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(bin)
}

const b64ToBytes = (b64) => {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

/** Encrypt a string (e.g. a data URL). Returns { cipher, iv } as base64. */
export async function encryptString(plain) {
  const key = await getKey()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plain)
  )
  return { cipher: bytesToB64(cipher), iv: bytesToB64(iv) }
}

/** Decrypt { cipher, iv } back to the original string. */
export async function decryptString({ cipher, iv }) {
  const key = await getKey()
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(iv) },
    key,
    b64ToBytes(cipher)
  )
  return new TextDecoder().decode(plain)
}
