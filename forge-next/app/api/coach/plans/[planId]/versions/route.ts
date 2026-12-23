import { NextResponse } from "next/server";
import { HttpError, unwrap, withRole } from "@/lib/api/route";
import { saveCoachPlanVersion } from "@/lib/plans/mutations";
import { getCoachPlanById, listCoachPlanVersions } from "@/lib/plans/repository";
import { readPlanToSave } from "@/lib/plans/save-plan-request";

type Params = { planId: string };

export const GET = withRole<Params>("coach", async ({ user, params }) => {
  const plan = await getCoachPlanById(user.id, params.planId);
  if (plan.status === "not_found") throw new HttpError(404, "Plan not found");
  if (plan.status === "invalid") throw new HttpError(422, "Plan is invalid");
  return { versions: await listCoachPlanVersions(user.id, params.planId) };
});

export const POST = withRole<Params>("coach", async ({ request, user, params }) => {
  const input = await readPlanToSave(request, user.id);
  if (!input.ok) return input.response;

  const { versionId } = unwrap(
    await saveCoachPlanVersion(params.planId, input.plan, input.changeSummary),
  );
  return NextResponse.json({ versionId }, { status: 201 });
});
