import { isUserRole } from "@/lib/auth/redirects";
import { HttpError, readJson, withRole } from "@/lib/api/route";
import { createClient } from "@/utils/supabase/server";

/** Finishes an OAuth sign-up. A role can only be chosen once. */
export const POST = withRole("any", async ({ request, user }) => {
  const { role } = await readJson(request);
  if (typeof role !== "string" || !isUserRole(role)) {
    throw new HttpError(400, "Choose coach or athlete.");
  }
  if (user.role && user.role !== role) {
    throw new HttpError(409, `This account is already set up as ${user.role}.`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_profile_role", {
    target_role: role,
    target_full_name: null,
  });
  if (error) throw error;
  return { ok: true };
});
