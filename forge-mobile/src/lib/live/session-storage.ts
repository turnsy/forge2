/** The part of expo-secure-store this needs, so it can be tested without a device. */
export type SecureStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

/** Secure storage may reject values over 2048 bytes; a Supabase session is larger. */
const CHUNK_SIZE = 1800;

/** Splits long values across several secure-store entries. */
export function createChunkedStorage(store: SecureStore, chunkSize = CHUNK_SIZE) {
  const countKey = (key: string) => `${key}.count`;
  const chunkKey = (key: string, index: number) => `${key}.${index}`;

  async function readCount(key: string): Promise<number> {
    const count = Number(await store.getItemAsync(countKey(key)));
    return Number.isInteger(count) && count > 0 ? count : 0;
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const count = await readCount(key);
      if (count === 0) return null;
      const chunks = await Promise.all(
        Array.from({ length: count }, (_, index) => store.getItemAsync(chunkKey(key, index))),
      );
      return chunks.some((chunk) => chunk === null) ? null : decodeURIComponent(chunks.join(""));
    },

    async setItem(key: string, value: string): Promise<void> {
      const previous = await readCount(key);
      // Encoding keeps one character to one byte, so chunks stay under the limit.
      const encoded = encodeURIComponent(value);
      const count = Math.max(1, Math.ceil(encoded.length / chunkSize));
      // An interrupted write then reads as signed out rather than as a broken session.
      await store.deleteItemAsync(countKey(key));
      for (let index = 0; index < count; index += 1) {
        await store.setItemAsync(
          chunkKey(key, index),
          encoded.slice(index * chunkSize, (index + 1) * chunkSize),
        );
      }
      await store.setItemAsync(countKey(key), String(count));
      for (let index = count; index < previous; index += 1) {
        await store.deleteItemAsync(chunkKey(key, index));
      }
    },

    async removeItem(key: string): Promise<void> {
      const count = await readCount(key);
      await store.deleteItemAsync(countKey(key));
      for (let index = 0; index < count; index += 1) {
        await store.deleteItemAsync(chunkKey(key, index));
      }
    },
  };
}
