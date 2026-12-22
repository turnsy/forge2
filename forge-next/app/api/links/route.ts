import { requestCoachLinkAction } from "@/lib/links/actions";
import { readJson, unwrapAction, withRole } from "@/lib/api/route";

export const POST = withRole("athlete", async ({ request }) => {
  const { inviteCode } = await readJson(request);
  const form = new FormData();
  form.set("inviteCode", typeof inviteCode === "string" ? inviteCode : "");
  return unwrapAction(await requestCoachLinkAction(null, form));
});
