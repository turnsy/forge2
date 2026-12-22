import { NextResponse } from "next/server";
import type { Me } from "@forge/core/api/contract";
import { HttpError, readJson, unwrap, withRole } from "@/lib/api/route";
import { getProfile } from "@/lib/auth/session";
import { updateProfileFullName } from "@/lib/profile/repository";

export const GET = withRole("any", async ({ user }) => {
  const profile = await getProfile(user.id);
  return NextResponse.json<Me>({
    id: user.id,
    email: user.email ?? null,
    fullName: user.fullName,
    role: user.role,
    inviteCode: user.role === "coach" ? (profile?.invite_code ?? null) : null,
  });
});

export const PATCH = withRole("any", async ({ request, user }) => {
  const { fullName } = await readJson(request);
  if (typeof fullName !== "string") throw new HttpError(400, "Name is required");
  return unwrap(await updateProfileFullName(user.id, fullName));
});
