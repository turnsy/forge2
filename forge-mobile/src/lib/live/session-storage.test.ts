import { createChunkedStorage } from "./session-storage";

function memoryStore() {
  const values = new Map<string, string>();
  return {
    values,
    getItemAsync: async (key: string) => values.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => void values.set(key, value),
    deleteItemAsync: async (key: string) => void values.delete(key),
  };
}

it("round-trips a long session without writing an oversized value", async () => {
  const store = memoryStore();
  const storage = createChunkedStorage(store, 10);
  const session = JSON.stringify({ name: "Zoë 💪", token: "x".repeat(60) });
  await storage.setItem("session", session);
  expect(await storage.getItem("session")).toBe(session);
  expect([...store.values.values()].every((value) => value.length <= 10)).toBe(true);
});

it("leaves nothing behind when a session shrinks or is removed", async () => {
  const store = memoryStore();
  const storage = createChunkedStorage(store, 10);
  await storage.setItem("session", "x".repeat(50));
  await storage.setItem("session", "short");
  expect(await storage.getItem("session")).toBe("short");
  expect(store.values.size).toBe(2);
  await storage.removeItem("session");
  expect(store.values.size).toBe(0);
});

it("reads an interrupted write as signed out", async () => {
  const store = memoryStore();
  const storage = createChunkedStorage(store, 10);
  await storage.setItem("session", "x".repeat(50));
  store.values.delete("session.2");
  expect(await storage.getItem("session")).toBeNull();
});
