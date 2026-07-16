import { describe, expect, it } from "vitest"

import { decryptSecret, encryptSecret, maskKey } from "./crypto"

// Deterministic 32-byte key for tests only.
const TEST_KEY = Buffer.alloc(32, 7).toString("base64")

describe("encryptSecret / decryptSecret", () => {
  it("round-trips a secret", () => {
    const encrypted = encryptSecret("sk-test-1234567890", TEST_KEY)
    expect(decryptSecret(encrypted, TEST_KEY)).toBe("sk-test-1234567890")
  })

  it("produces a different ciphertext each call (random IV)", () => {
    const a = encryptSecret("same-secret", TEST_KEY)
    const b = encryptSecret("same-secret", TEST_KEY)
    expect(a).not.toBe(b)
    expect(decryptSecret(a, TEST_KEY)).toBe(decryptSecret(b, TEST_KEY))
  })

  it("never contains the plaintext", () => {
    const encrypted = encryptSecret("super-secret-api-key", TEST_KEY)
    expect(encrypted).not.toContain("super-secret-api-key")
  })

  it("rejects tampered ciphertext (GCM auth)", () => {
    const encrypted = encryptSecret("secret", TEST_KEY)
    const [iv, tag, data] = encrypted.split(".")
    const flipped = Buffer.from(data, "base64")
    flipped[0] ^= 0xff
    const tampered = [iv, tag, flipped.toString("base64")].join(".")
    expect(() => decryptSecret(tampered, TEST_KEY)).toThrow()
  })

  it("rejects the wrong key", () => {
    const otherKey = Buffer.alloc(32, 9).toString("base64")
    const encrypted = encryptSecret("secret", TEST_KEY)
    expect(() => decryptSecret(encrypted, otherKey)).toThrow()
  })

  it("rejects malformed payloads and bad keys", () => {
    expect(() => decryptSecret("not-a-payload", TEST_KEY)).toThrow()
    expect(() => encryptSecret("x", "tooshort")).toThrow()
  })
})

describe("maskKey", () => {
  it("keeps only a short prefix and the last 4 characters", () => {
    expect(maskKey("sk-proj-abcdefghijklmnop")).toBe("sk-…mnop")
    expect(maskKey("sk-ant-api03-xyzuvwabcd")).toBe("sk-…abcd")
  })

  it("fully masks very short values", () => {
    expect(maskKey("abc")).toBe("•••")
  })
})
