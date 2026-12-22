export type SetSaveStatus = "idle" | "saving" | "saved" | "error";

type Entry<T> = { value: T; timer: ReturnType<typeof setTimeout> | null };

/**
 * Debounces edits per set and writes them one at a time. Every edited set keeps
 * its own slot, so an edit made while another set is saving is never lost.
 * A failed write stays queued and is retried by the next edit or `flush`.
 */
export function createSetSaveQueue<T>(options: {
  save: (value: T) => Promise<void>;
  onStatusChange?: (status: SetSaveStatus) => void;
  debounceMs?: number;
}) {
  const { save, onStatusChange, debounceMs = 800 } = options;
  const waiting = new Map<string, Entry<T>>();
  let running: Promise<void> | null = null;

  function clearTimer(entry: Entry<T> | undefined) {
    if (entry?.timer) clearTimeout(entry.timer);
  }

  function nextReady(): string | undefined {
    for (const [key, entry] of waiting) if (!entry.timer) return key;
    return undefined;
  }

  async function run() {
    onStatusChange?.("saving");
    for (let key = nextReady(); key !== undefined; key = nextReady()) {
      const entry = waiting.get(key)!;
      waiting.delete(key);
      try {
        await save(entry.value);
      } catch (error) {
        // Keep the value unless the user has typed something newer.
        if (!waiting.has(key)) waiting.set(key, entry);
        onStatusChange?.("error");
        throw error;
      }
    }
    onStatusChange?.("saved");
  }

  function drain(): Promise<void> {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    schedule(key: string, value: T) {
      clearTimer(waiting.get(key));
      const entry: Entry<T> = { value, timer: null };
      entry.timer = setTimeout(() => {
        entry.timer = null;
        // Status already reports the failure; flush() is what rethrows it.
        void drain().catch(() => undefined);
      }, debounceMs);
      waiting.set(key, entry);
    },

    /** Writes everything still waiting. Rejects if any write fails. */
    async flush() {
      if (running) await running.catch(() => undefined);
      for (const entry of waiting.values()) {
        clearTimer(entry);
        entry.timer = null;
      }
      if (waiting.size > 0) await drain();
    },

    hasPending: () => waiting.size > 0 || running !== null,
  };
}

export type SetSaveQueue<T> = ReturnType<typeof createSetSaveQueue<T>>;
