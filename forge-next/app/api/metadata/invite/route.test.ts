import { beforeEach, expect, it, vi } from "vitest";
vi.mock("@/lib/auth/session", () => ({ getAuthUser: vi.fn() }));
vi.mock("@/lib/links/repository", () => ({ getAthleteCoachLink: vi.fn() }));
vi.mock("@/lib/auth/api", () => ({ requireApiRole: vi.fn() }));
vi.mock("@/utils/supabase/data-client", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { requireApiRole } from "@/lib/auth/api";
import { createClient } from "@/utils/supabase/data-client";
import { POST } from "./route";
const rpc = vi.fn();
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/metadata/invite", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireApiRole).mockResolvedValue({ ok: true } as Awaited<
    ReturnType<typeof requireApiRole>
  >);
  vi.mocked(createClient).mockResolvedValue({ rpc } as unknown as Awaited<
    ReturnType<typeof createClient>
  >);
});
it("previews questions without linking", async () => {
  rpc.mockResolvedValue({ data: { fields: [] }, error: null });
  expect(await (await post({ code: "FORGE" })).json()).toEqual({ fields: [] });
  expect(rpc).toHaveBeenCalledTimes(1);
});
it("links even when there are no answers", async () => {
  rpc.mockResolvedValue({ data: { fields: [] }, error: null });
  expect((await post({ code: "FORGE", answers: [] })).status).toBe(200);
  expect(rpc).toHaveBeenLastCalledWith("request_coach_link_with_metadata", {
    p_code: "FORGE",
    p_answers: [],
  });
});
it("explains database errors in the app's own words", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "Invalid invite code" } });
  const response = await post({ code: "NOPE" });
  expect(response.status).toBe(400);
  expect((await response.json()).error).toMatch(/not valid/);
});
