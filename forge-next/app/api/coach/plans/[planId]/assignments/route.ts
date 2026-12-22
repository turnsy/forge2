import { assignPlanToAthletesAction } from "@/lib/plans/actions";
import { HttpError, readJson, unwrapAction, withRole } from "@/lib/api/route";

export const POST = withRole<{ planId: string }>("coach", async ({ request, params }) => {
  const { athleteIds } = await readJson(request);
  if (!Array.isArray(athleteIds) || !athleteIds.every((id) => typeof id === "string")) {
    throw new HttpError(400, "Select at least one athlete");
  }
  return unwrapAction(await assignPlanToAthletesAction(params.planId, athleteIds));
});
