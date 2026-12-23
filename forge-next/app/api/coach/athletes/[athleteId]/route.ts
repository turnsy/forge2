import { loadCoachAthleteDetail } from "@/lib/coach/athlete-detail";
import { HttpError, withRole } from "@/lib/api/route";

export const GET = withRole<{ athleteId: string }>("coach", async ({ user, params }) => {
  const detail = await loadCoachAthleteDetail(user.id, params.athleteId);
  if (!detail) throw new HttpError(404, "Athlete not found");
  return detail;
});
