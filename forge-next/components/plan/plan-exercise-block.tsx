"use client";

import { useExerciseVideo } from "@/components/exercises/exercise-videos";
import type { AccordionVariant } from "@/components/ui/accordion";
import { ExerciseBasisLabel } from "@/components/plan/exercise-basis-label";
import { ExerciseVideoButton } from "@/components/plan/exercise-video-button";
import { PlanSetTable } from "@/components/plan/plan-set-table";
import type { PlanViewerView } from "@forge/core/plans/types";
import type { Exercise } from "@forge/core/plans/workout-plan";

export function PlanExerciseBlock({
  exercise,
  view,
  surfaceVariant = "default",
}: {
  exercise: Exercise;
  view: PlanViewerView;
  surfaceVariant?: AccordionVariant;
}) {
  const videoUrl = useExerciseVideo(exercise.resolvedExerciseId);
  return (
    <section className="space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-base font-semibold text-surface-foreground">{exercise.name}</h4>
          {videoUrl ? (
            <ExerciseVideoButton
              exerciseId={exercise.resolvedExerciseId}
              ariaLabel="Video link attached"
              title="Video link attached"
            />
          ) : null}
        </div>
        <ExerciseBasisLabel exercise={exercise} />
        {exercise.notes ? (
          <p className="mt-1 text-sm text-surface-muted">{exercise.notes}</p>
        ) : null}
      </div>
      <PlanSetTable sets={exercise.sets} view={view} surfaceVariant={surfaceVariant} />
    </section>
  );
}
