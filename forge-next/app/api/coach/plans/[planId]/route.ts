import { getCoachPlanById } from "@/lib/plans/repository";
import { deleteCoachPlanAction } from "@/lib/plans/actions";
import { HttpError, unwrapAction, withRole } from "@/lib/api/route";

type Params = { planId: string };

export const GET = withRole<Params>("coach", async ({ user, params }) => {
  const result = await getCoachPlanById(user.id, params.planId);
  if (result.status === "not_found") throw new HttpError(404, "Plan not found");
  if (result.status === "invalid") throw new HttpError(422, "This plan couldn't be loaded.");
  return result.detail;
});

export const DELETE = withRole<Params>("coach", async ({ params }) =>
  unwrapAction(await deleteCoachPlanAction(params.planId)),
);
