import "server-only"

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

/**
 * AES-256-GCM encryption for stored AI provider API keys.
 *
 * Format: base64(iv) . base64(authTag) . base64(ciphertext)
 * The key comes from APP_ENCRYPTION_KEY (server-only env). Plaintext keys
 * exist only transiently inside server actions/route handlers; they are
 * never logged and never returned to the browser after submission.
 */

const ALGORITHM = "aes-256-gcm"
const IV_BYTES = 12

function encryptionKey(explicitKey?: string): Buffer {
  const raw = explicitKey ?? process.env.APP_ENCRYPTION_KEY
  if (!raw) {
    throw new Error(
      "APP_ENCRYPTION_KEY is not set — required to store AI provider keys."
    )
  }
  const key = Buffer.from(raw, "base64")
  if (key.length !== 32) {
    throw new Error(
      "APP_ENCRYPTION_KEY must be 32 bytes, base64-encoded (openssl rand -base64 32)."
    )
  }
  return key
}

export function encryptSecret(plaintext: string, explicitKey?: string): string {
  const key = encryptionKey(explicitKey)
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ])
  const tag = cipher.getAuthTag()
  return [
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(".")
}

export function decryptSecret(payload: string, explicitKey?: string): string {
  const key = encryptionKey(explicitKey)
  const [ivB64, tagB64, dataB64] = payload.split(".")
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted payload.")
  }
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivB64, "base64"))
  decipher.setAuthTag(Buffer.from(tagB64, "base64"))
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8")
}

/** "sk-proj-abc…wxyz" -> "sk-…wxyz" — safe to show in the UI. */
export function maskKey(key: string): string {
  const trimmed = key.trim()
  if (trimmed.length <= 8) return "•".repeat(trimmed.length)
  const prefix = trimmed.slice(0, trimmed.startsWith("sk-") ? 3 : 2)
  return `${prefix}…${trimmed.slice(-4)}`
}
