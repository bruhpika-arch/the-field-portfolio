"use client";

/**
 * Live post-quantum envelope panel for the Motion Lab.
 * Runs a real hybrid ML-KEM-768+X25519 encapsulation in this browser
 * (classical X25519 fallback where PQ WebCrypto is unavailable) and shows
 * the suite, key/capsule sizes, SHA-384 fingerprint and round-trip result.
 * Keys are ephemeral: generated, used and discarded in memory.
 */
import { useState } from "react";
import {
  runPostQuantumEnvelope,
  type PostQuantumEnvelopeResult,
} from "@/lib/post-quantum";
import styles from "./motion-lab.module.css";

export function PostQuantumPanel() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PostQuantumEnvelopeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setResult(await runPostQuantumEnvelope());
    } catch {
      setResult(null);
      setError(
        "This browser refused the Web Crypto envelope (secure context or algorithm support required).",
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className={styles.pqSection} aria-labelledby="pq-title">
      <div className={styles.cardHead} style={{ borderBottom: "1px solid var(--field-line)" }}>
        <h2 className={styles.cardTitle} id="pq-title">
          Post-quantum envelope — live
        </h2>
        <span className={styles.cardId}>PQC</span>
      </div>
      <div className={styles.cardBody}>
        <p className={styles.cardText}>
          Real hybrid post-quantum key encapsulation in this browser: an
          MLKEM768-X25519 recipient key pair (FIPS 203 ML-KEM-768 + X25519, the
          same hybrid behind post-quantum TLS) encapsulates a fresh secret,
          which encrypts a sealed message under ChaCha20-Poly1305. The
          recipient decapsulates and decrypts it below. Browsers without PQ
          WebCrypto fall back to ephemeral X25519 + HKDF + AES-GCM and say so.
          Nothing is stored or transmitted — keys live only for this run.
        </p>
        {result ? (
          <dl className={styles.pqResults} aria-live="polite">
            <div>
              <dt>Suite</dt>
              <dd>{result.suite}</dd>
            </div>
            <div>
              <dt>Round trip</dt>
              <dd>{result.plaintextMatch ? "plaintext recovered intact" : "MISMATCH"}</dd>
            </div>
            <div>
              <dt>Public key</dt>
              <dd>{result.publicKeyBytes} bytes</dd>
            </div>
            <div>
              <dt>KEM capsule</dt>
              <dd>{result.capsuleBytes} bytes</dd>
            </div>
            <div>
              <dt>Sealed payload</dt>
              <dd>{result.payloadBytes} bytes</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{result.durationMs} ms</dd>
            </div>
            <div>
              <dt>SHA-384 fingerprint</dt>
              <dd className={styles.pqFingerprint}>{result.fingerprint}</dd>
            </div>
          </dl>
        ) : null}
        {error ? (
          <p className={styles.cardText} role="alert">
            {error}
          </p>
        ) : null}
        <div>
          <button
            type="button"
            className={styles.control}
            onClick={run}
            disabled={running}
            aria-live="polite"
          >
            {running ? "Encapsulating…" : result ? "Run again (fresh keys)" : "Run PQ envelope"}
          </button>
        </div>
      </div>
    </section>
  );
}
