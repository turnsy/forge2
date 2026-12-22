import { loadWorkoutPlan } from "@/lib/plans/validate";
import { saveAssignedPlanAction } from "@/lib/coach/assigned-plan/actions";
import { HttpError, readJson, unwrap, withRole } from "@/lib/api/route";

export const PUT = withRole<{ assignmentId: string }>(
  "coach",
  async ({ request, params }) => {
    const { plan } = await readJson(request);
    const result = loadWorkoutPlan(plan);
    if (!result.ok) throw new HttpError(422, "Some exercises or sets are incomplete.");
    return unwrap(await saveAssignedPlanAction(params.assignmentId, result.plan));
  },
);
