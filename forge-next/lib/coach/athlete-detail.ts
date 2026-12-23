import type { CoachAthleteDetail } from "@forge/core/api/contract";
import {
  getActiveAthletePlan,
  listAthleteAssignedPlans,
} from "@/lib/athlete/plan/repository";
import { getCoachAthleteRelationship } from "@/lib/links/repository";

/** Null when the athlete is not actively linked to this coach. */
export async function loadCoachAthleteDetail(
  coachId: string,
  athleteId: string,
): Promise<CoachAthleteDetail | null> {
  const relationship = await getCoachAthleteRelationship(athleteId);
  if (!relationship || relationship.status !== "active") return null;

  const [active, previous] = await Promise.all([
    relationship.currentPlanName
      ? getActiveAthletePlan(relationship.athleteId)
      : { ok: true as const, plan: null },
    listAthleteAssignedPlans(relationship.athleteId, coachId),
  ]);
  if (!active.ok) throw new Error(active.message);
  if (!previous.ok) throw new Error(previous.message);

  return { relationship, activePlan: active.plan, previousPlans: previous.plans };
}
