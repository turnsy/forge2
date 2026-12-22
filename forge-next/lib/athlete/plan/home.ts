import type { AthleteHome } from "@forge/core/api/contract";
import { getActiveAthletePlan } from "@/lib/athlete/plan/repository";
import { getAthleteCoachLink } from "@/lib/links/repository";
import { listAthleteMaxes } from "@/lib/maxes/mutations";
import { buildMaxesByExerciseId } from "@forge/core/maxes/build-maxes-map";
import { flattenDayExercises } from "@forge/core/plans/day-blocks";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

/** The catalog exercises whose maxes set this plan's percentage loads. */
export function listPlanBasisExerciseIds(plan: WorkoutPlan): string[] {
  const ids = plan.weeks.flatMap((week) =>
    week.days.flatMap((day) =>
      flattenDayExercises(day).map(
        (exercise) => exercise.resolvedBasisExerciseId ?? exercise.resolvedExerciseId,
      ),
    ),
  );
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

export async function loadAthleteHome(athleteId: string): Promise<AthleteHome> {
  const link = await getAthleteCoachLink();
  if (!link || link.status === "pending") {
    return { link, assignment: null, maxesByExerciseId: {} };
  }

  const result = await getActiveAthletePlan(athleteId);
  if (!result.ok) throw new Error(result.message);
  if (!result.plan) return { link, assignment: null, maxesByExerciseId: {} };

  const maxes = await listAthleteMaxes(athleteId, listPlanBasisExerciseIds(result.plan.plan));
  return {
    link,
    assignment: result.plan,
    maxesByExerciseId: buildMaxesByExerciseId(maxes),
  };
}
