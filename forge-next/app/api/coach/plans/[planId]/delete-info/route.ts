import { unwrap, withRole } from "@/lib/api/route";
import { getCoachPlanDeleteInfo } from "@/lib/plans/mutations";

export const GET = withRole<{ planId: string }>("coach", async ({ params }) => {
  const { planTitle, activeAssignmentCount } = unwrap(
    await getCoachPlanDeleteInfo(params.planId),
  );
  return { planTitle, activeAssignmentCount };
});
