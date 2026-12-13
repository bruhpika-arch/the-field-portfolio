/**
 * Post-quantum envelope encryption over Web Crypto.
 *
 * Primary suite (Chrome/Edge-class engines): hybrid KEM `MLKEM768-X25519`
 * (NIST FIPS 203 ML-KEM-768 combined with X25519, so the shared secret is
 * secure if either component holds) producing a ChaCha20-Poly1305 AEAD key
 * via `encapsulateKey` / `decapsulateKey`. This is the same hybrid
 * construction used for post-quantum TLS key exchange (X25519MLKEM768).
 *
 * Fallback suite (engines without PQ WebCrypto, e.g. Firefox/Safari today):
 * ephemeral-static X25519 + HKDF-SHA256 + AES-GCM-256. Secure classically;
 * labelled honestly as classical, never as post-quantum.
 *
 * Everything here is ephemeral and in-memory: keys are generated per run,
 * never stored, persisted or transmitted. The site itself is static and
 * sends no secrets; this module exists so the portfolio carries a real,
 * runnable PQ primitive instead of a claim.
 */

export interface PostQuantumEnvelopeResult {
  /** Human-readable suite actually used for this run. */
  suite: string;
  /** True only when the hybrid ML-KEM suite ran. */
  postQuantum: boolean;
  /** Decrypted plaintext matched the original after the full round trip. */
  plaintextMatch: boolean;
  /** Recipient public key size in bytes. */
  publicKeyBytes: number;
  /** KEM capsule (encapsulation) size in bytes. */
  capsuleBytes: number;
  /** AEAD ciphertext size in bytes (includes the 16-byte auth tag). */
  payloadBytes: number;
  /** SHA-384 fingerprint (hex) over public key + capsule + IV + ciphertext. */
  fingerprint: string;
  /** Wall-clock duration of the full envelope round trip. */
  durationMs: number;
}

interface ModernSubtleCrypto {
  generateKey(
    algorithm: string | AlgorithmIdentifier,
    extractable: boolean,
    usages: string[],
  ): Promise<CryptoKeyPair>;
  encapsulateKey(
    algorithm: string,
    publicKey: CryptoKey,
    sharedKeyAlgorithm: string,
    extractable: boolean,
    usages: string[],
  ): Promise<{ sharedKey: CryptoKey; ciphertext: ArrayBuffer }>;
  decapsulateKey(
    algorithm: string,
    privateKey: CryptoKey,
    ciphertext: ArrayBuffer | Uint8Array,
    sharedKeyAlgorithm: string,
    extractable: boolean,
    usages: string[],
  ): Promise<CryptoKey>;
  exportKey(format: string, key: CryptoKey): Promise<ArrayBuffer>;
  importKey(
    format: string,
    keyData: ArrayBuffer | Uint8Array,
    algorithm: string,
    extractable: boolean,
    usages: string[],
  ): Promise<CryptoKey>;
  deriveBits(
    algorithm: { name: string; public: CryptoKey },
    baseKey: CryptoKey,
    length: number,
  ): Promise<ArrayBuffer>;
  deriveKey(
    algorithm: {
      name: string;
      hash: string;
      salt: Uint8Array;
      info: Uint8Array;
    },
    baseKey: CryptoKey,
    derivedKeyType: { name: string; length: number },
    extractable: boolean,
    usages: string[],
  ): Promise<CryptoKey>;
  encrypt(
    algorithm: { name: string; iv: Uint8Array; additionalData?: Uint8Array },
    key: CryptoKey,
    data: Uint8Array,
  ): Promise<ArrayBuffer>;
  decrypt(
    algorithm: { name: string; iv: Uint8Array; additionalData?: Uint8Array },
    key: CryptoKey,
    data: ArrayBuffer | Uint8Array,
  ): Promise<ArrayBuffer>;
  digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer>;
}

const HYBRID_KEM = "MLKEM768-X25519";
const AEAD = "ChaCha20-Poly1305";
const AAD = new TextEncoder().encode("the-field:post-quantum-envelope:v1");
const DEFAULT_PLAINTEXT = "THE FIELD — encrypted to a post-quantum recipient";

function subtle(): ModernSubtleCrypto {
  return crypto.subtle as unknown as ModernSubtleCrypto;
}

/** Synchronous capability probe when the static `SubtleCrypto.supports` exists. */
export function supportsPostQuantumEnvelope(): boolean {
  try {
    const ctor = (
      globalThis as unknown as {
        SubtleCrypto?: {
          supports?: (operation: string, algorithm: string) => boolean;
        };
      }
    ).SubtleCrypto;
    if (typeof ctor?.supports !== "function") return false;
    return ctor.supports("encapsulateKey", HYBRID_KEM);
  } catch {
    return false;
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function fingerprint(parts: Uint8Array[]): Promise<string> {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  const digest = await subtle().digest("SHA-384", joined);
  return toHex(new Uint8Array(digest));
}

interface EnvelopeKeys {
  encryptKey: CryptoKey;
  decryptKey: CryptoKey;
  publicKeyBytes: Uint8Array;
  capsuleBytes: Uint8Array;
  suite: string;
  postQuantum: boolean;
}

/** Hybrid ML-KEM-768 + X25519 encapsulation (FIPS 203). */
async function hybridEnvelope(): Promise<EnvelopeKeys> {
  const recipient = await subtle().generateKey(HYBRID_KEM, false, [
    "encapsulateKey",
    "decapsulateKey",
  ]);
  const publicKeyBytes = new Uint8Array(
    await subtle().exportKey("raw-public", recipient.publicKey),
  );
  const { sharedKey, ciphertext } = await subtle().encapsulateKey(
    HYBRID_KEM,
    recipient.publicKey,
    AEAD,
    false,
    ["encrypt", "decrypt"],
  );
  const decryptKey = await subtle().decapsulateKey(
    HYBRID_KEM,
    recipient.privateKey,
    ciphertext,
    AEAD,
    false,
    ["encrypt", "decrypt"],
  );
  return {
    encryptKey: sharedKey,
    decryptKey,
    publicKeyBytes,
    capsuleBytes: new Uint8Array(ciphertext),
    suite: "MLKEM768-X25519 + ChaCha20-Poly1305 (hybrid PQ, FIPS 203)",
    postQuantum: true,
  };
}

/** Classical fallback: ephemeral-static X25519 + HKDF + AES-GCM. */
async function classicalEnvelope(): Promise<EnvelopeKeys> {
  const recipient = await subtle().generateKey("X25519", false, ["deriveBits"]);
  const ephemeral = await subtle().generateKey("X25519", false, ["deriveBits"]);
  const publicKeyBytes = new Uint8Array(
    await subtle().exportKey("raw", recipient.publicKey),
  );
  const capsuleBytes = new Uint8Array(
    await subtle().exportKey("raw", ephemeral.publicKey),
  );
  const derive = async (
    privateKey: CryptoKey,
    publicKey: CryptoKey,
  ): Promise<CryptoKey> => {
    const bits = await subtle().deriveBits(
      { name: "X25519", public: publicKey },
      privateKey,
      256,
    );
    const hkdfBase = await subtle().importKey(
      "raw",
      bits,
      "HKDF",
      false,
      ["deriveKey"],
    );
    return subtle().deriveKey(
      {
        name: "HKDF",
        hash: "SHA-256",
        salt: new Uint8Array(32),
        info: AAD,
      },
      hkdfBase,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  };
  const encryptKey = await derive(ephemeral.privateKey, recipient.publicKey);
  const decryptKey = await derive(recipient.privateKey, ephemeral.publicKey);
  return {
    encryptKey,
    decryptKey,
    publicKeyBytes,
    capsuleBytes,
    suite: "X25519 + HKDF + AES-GCM (classical fallback — no PQ in this browser)",
    postQuantum: false,
  };
}

/**
 * Runs one full envelope round trip: recipient key generation, encapsulation,
 * AEAD encryption of `plaintext`, decapsulation and decryption, then reports
 * sizes, a SHA-384 fingerprint and whether the plaintext survived intact.
 */
export async function runPostQuantumEnvelope(
  plaintext: string = DEFAULT_PLAINTEXT,
): Promise<PostQuantumEnvelopeResult> {
  const started = performance.now();
  const api = subtle();

  let envelope: EnvelopeKeys;
  if (supportsPostQuantumEnvelope()) {
    envelope = await hybridEnvelope();
  } else {
    try {
      envelope = await hybridEnvelope();
    } catch {
      envelope = await classicalEnvelope();
    }
  }

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await api.encrypt(
      { name: envelope.encryptKey.algorithm.name, iv, additionalData: AAD },
      envelope.encryptKey,
      new TextEncoder().encode(plaintext),
    ),
  );
  const recovered = new TextDecoder().decode(
    await api.decrypt(
      { name: envelope.decryptKey.algorithm.name, iv, additionalData: AAD },
      envelope.decryptKey,
      ciphertext,
    ),
  );

  return {
    suite: envelope.suite,
    postQuantum: envelope.postQuantum,
    plaintextMatch: recovered === plaintext,
    publicKeyBytes: envelope.publicKeyBytes.length,
    capsuleBytes: envelope.capsuleBytes.length,
    payloadBytes: ciphertext.length,
    fingerprint: await fingerprint([
      envelope.publicKeyBytes,
      envelope.capsuleBytes,
      iv,
      ciphertext,
    ]),
    durationMs: Math.round(performance.now() - started),
  };
}
