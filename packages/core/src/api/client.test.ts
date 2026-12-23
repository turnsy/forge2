import { describe, expect, it, vi } from "vitest";
import { createForgeApi } from "./client";

function setup(body: unknown, status = 200) {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(JSON.stringify(body), { status }),
  );
  const api = createForgeApi({
    baseUrl: "https://forge.test/",
    getAccessToken: async () => "token-1",
    fetch: fetch as unknown as typeof globalThis.fetch,
  });
  return { api, fetch };
}

describe("createForgeApi", () => {
  it("sends the bearer token and omits empty list parameters", async () => {
    const { api, fetch } = setup({ items: [] });
    await api.coach.plans({ q: "", page: 2 });

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://forge.test/api/coach/plans?page=2");
    expect(init?.headers).toMatchObject({ authorization: "Bearer token-1" });
  });

  it("unwraps enveloped responses and escapes ids", async () => {
    const { api, fetch } = setup({ maxes: [{ id: "m1" }] });
    await expect(api.coach.athleteMaxes("a/b")).resolves.toEqual([{ id: "m1" }]);
    expect(fetch.mock.calls[0][0]).toBe("https://forge.test/api/coach/athletes/a%2Fb/maxes");
  });

  it("asks for an invite's questions, then links with the answers", async () => {
    const { api, fetch } = setup({ fields: [] });
    await api.athlete.inviteFields("FORGE-1");
    await api.athlete.requestLink("FORGE-1", []);
    const bodies = fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
    // The server links only when answers are present, even if there are none.
    expect(bodies).toEqual([{ code: "FORGE-1" }, { code: "FORGE-1", answers: [] }]);
  });

  it("searches the roster with filters", async () => {
    const { api, fetch } = setup({ items: [] });
    await api.coach.roster({ q: "ma", incomplete: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://forge.test/api/metadata");
    expect(JSON.parse(String(init?.body))).toEqual({ op: "search", filters: [], q: "ma", incomplete: true });
  });

  it("surfaces the server's message and status", async () => {
    const { api } = setup({ error: "Forbidden" }, 403);
    await expect(api.me()).rejects.toMatchObject({ message: "Forbidden", status: 403 });
  });

  it("surfaces the first validation error", async () => {
    const { api } = setup({ errors: [{ path: "/name", message: "is required" }] }, 422);
    await expect(api.coach.deletePlan("p1")).rejects.toThrow("/name: is required");
  });

  it("turns a failed connection into a readable error", async () => {
    const api = createForgeApi({
      fetch: (async () => {
        throw new TypeError("fetch failed");
      }) as unknown as typeof globalThis.fetch,
    });
    await expect(api.me()).rejects.toMatchObject({ status: 0 });
    await expect(api.me()).rejects.toThrow(/Can’t reach Forge/);
  });
});
