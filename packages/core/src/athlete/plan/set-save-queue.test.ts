import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSetSaveQueue } from "./set-save-queue";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

describe("createSetSaveQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes only the latest value for a set", async () => {
    const save = vi.fn(async () => undefined);
    const queue = createSetSaveQueue<string>({ save, debounceMs: 100 });
    queue.schedule("a", "5");
    queue.schedule("a", "55");
    await vi.advanceTimersByTimeAsync(100);
    expect(save.mock.calls).toEqual([["55"]]);
  });

  it("keeps every set edited while another save is in flight", async () => {
    const first = deferred();
    const save = vi.fn((value: string) => (value === "a" ? first.promise : Promise.resolve()));
    const queue = createSetSaveQueue<string>({ save, debounceMs: 100 });
    queue.schedule("a", "a");
    await vi.advanceTimersByTimeAsync(100);
    queue.schedule("b", "b");
    queue.schedule("c", "c");
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledTimes(1);

    first.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(save.mock.calls.map(([value]) => value)).toEqual(["a", "b", "c"]);
    expect(queue.hasPending()).toBe(false);
  });

  it("flushes edits without waiting for the debounce", async () => {
    const save = vi.fn(async () => undefined);
    const queue = createSetSaveQueue<string>({ save });
    queue.schedule("a", "a");
    await queue.flush();
    expect(save).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("retries a failed write on flush and reports status", async () => {
    const status = vi.fn();
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    const queue = createSetSaveQueue<string>({ save, onStatusChange: status, debounceMs: 1 });
    queue.schedule("a", "a");
    await vi.advanceTimersByTimeAsync(1);
    expect(status).toHaveBeenLastCalledWith("error");
    expect(queue.hasPending()).toBe(true);

    await queue.flush();
    expect(status).toHaveBeenLastCalledWith("saved");
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("rejects flush when the write still fails", async () => {
    const queue = createSetSaveQueue<string>({
      save: async () => {
        throw new Error("offline");
      },
    });
    queue.schedule("a", "a");
    await expect(queue.flush()).rejects.toThrow("offline");
  });
});
