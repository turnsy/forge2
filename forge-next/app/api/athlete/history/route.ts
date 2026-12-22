import { listMyPlanHistory } from "@/lib/athlete/plan/repository";
import { unwrap, withRole } from "@/lib/api/route";

export const GET = withRole("athlete", async ({ user }) => ({
  plans: unwrap(await listMyPlanHistory(user.id)).plans,
}));
