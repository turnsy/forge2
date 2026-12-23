import { NextResponse } from "next/server";
import { unwrap, withRole } from "@/lib/api/route";
import { listQueryFromUrl } from "@forge/core/lists/query";
import { createCoachPlan } from "@/lib/plans/mutations";
import { listCoachPlans } from "@/lib/plans/repository";
import { readPlanToSave } from "@/lib/plans/save-plan-request";

export const GET = withRole("coach", ({ request, user }) =>
  listCoachPlans(user.id, listQueryFromUrl(new URL(request.url))),
);

export const POST = withRole("coach", async ({ request, user }) => {
  const input = await readPlanToSave(request, user.id);
  if (!input.ok) return input.response;

  const { planId, versionId } = unwrap(
    await createCoachPlan(input.plan, input.changeSummary),
  );
  return NextResponse.json({ planId, versionId }, { status: 201 });
});
