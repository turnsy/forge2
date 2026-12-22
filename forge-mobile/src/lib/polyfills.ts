import * as ExpoCrypto from "expo-crypto";

/**
 * Hermes has no Web Crypto. Plan editing needs randomUUID, and Supabase's
 * browser sign-in needs secure random values and SHA-256.
 */
const existing = globalThis.crypto as Partial<Crypto> | undefined;

if (!existing?.randomUUID || !existing.getRandomValues || !existing.subtle) {
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: {
      randomUUID: () => ExpoCrypto.randomUUID(),
      getRandomValues: ExpoCrypto.getRandomValues,
      subtle: {
        digest: (algorithm: string, data: BufferSource) =>
          ExpoCrypto.digest(algorithm as ExpoCrypto.CryptoDigestAlgorithm, data),
      },
    },
  });
}
