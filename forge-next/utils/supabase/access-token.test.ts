import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseFromAccessToken,
  readBearerToken,
} from "@/utils/supabase/access-token";

describe("readBearerToken", () => {
  it("reads a bearer token and ignores anything else", () => {
    expect(readBearerToken("Bearer abc.def")).toBe("abc.def");
    expect(readBearerToken("bearer abc")).toBe("abc");
    expect(readBearerToken("Basic abc")).toBeNull();
    expect(readBearerToken("Bearer ")).toBeNull();
    expect(readBearerToken(null)).toBeNull();
  });
});

describe("createSupabaseFromAccessToken", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends the user's token to the database", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json([]));
    vi.stubGlobal("fetch", fetch);
    await createSupabaseFromAccessToken("user-token").from("profiles").select("id");
    const headers = new Headers(fetch.mock.calls[0][1]?.headers);
    expect(headers.get("authorization")).toBe("Bearer user-token");
  });

  it("rejects a token that does not verify", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "bad" }, { status: 403 })));
    const { data, error } = await createSupabaseFromAccessToken("not-a-jwt").auth.getClaims();
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });
});
