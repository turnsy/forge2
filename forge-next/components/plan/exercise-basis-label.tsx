import { getExerciseBasisLabel, exerciseHasPercentageSets } from "@forge/core/plans/display";
import type { Exercise } from "@forge/core/plans/workout-plan";

export function ExerciseBasisLabel({ exercise }: { exercise: Exercise }) {
  if (!exerciseHasPercentageSets(exercise)) {
    return null;
  }

  return (
    <p className="text-sm text-surface-muted">
      Basis: {getExerciseBasisLabel(exercise)}
    </p>
  );
}
