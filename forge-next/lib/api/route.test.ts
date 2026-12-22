import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireApiRole = vi.fn();
vi.mock("@/lib/auth/api", () => ({
  requireApiRole: (...args: unknown[]) => mockRequireApiRole(...args),
}));

import { HttpError, readJson, unwrap, unwrapAction, withRole } from "@/lib/api/route";

const user = { id: "u1", role: "coach", email: undefined, fullName: null };
const request = (body?: string) =>
  new Request("http://localhost/api", body === undefined ? undefined : { method: "POST", body });

describe("withRole", () => {
  beforeEach(() => {
    mockRequireApiRole.mockReset().mockResolvedValue({ ok: true, user });
  });

  it("does not run the handler when the role check fails", async () => {
    const handler = vi.fn();
    mockRequireApiRole.mockResolvedValue({
      ok: false,
      response: new Response(null, { status: 403 }),
    });
    const response = await withRole("coach", handler)(request());
    expect(response.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it("passes the user and resolved params, and encodes the result", async () => {
    const route = withRole<{ planId: string }>("coach", async ({ user, params }) => ({
      by: user.id,
      ...params,
    }));
    const response = await route(request(), { params: Promise.resolve({ planId: "p1" }) });
    await expect(response.json()).resolves.toEqual({ by: "u1", planId: "p1" });
  });

  it("maps service failures to a status", async () => {
    const response = await withRole("coach", async () =>
      unwrap({ ok: false, code: "not_found", message: "Plan not found" }),
    )(request());
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Plan not found" });
  });

  it("hides unexpected errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await withRole("coach", async () => {
      throw new Error("relation secret_table does not exist");
    })(request());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret_table");
    log.mockRestore();
  });
});

describe("helpers", () => {
  it("rejects bodies that are not JSON objects", async () => {
    await expect(readJson(request("nope"))).rejects.toBeInstanceOf(HttpError);
    await expect(readJson(request("[1]"))).rejects.toMatchObject({ status: 400 });
    await expect(readJson(request('{"a":1}'))).resolves.toEqual({ a: 1 });
  });

  it("turns action failures into 422", () => {
    expect(() => unwrapAction({ ok: false, error: "Nope" })).toThrow("Nope");
    expect(unwrapAction({ ok: true })).toEqual({ ok: true });
  });
});
