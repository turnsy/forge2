import { errorMessage } from "@forge/core/api/errors";
import { ensureExerciseIds, hasUnnamedExercise } from "@forge/core/plans/day-editor";
import { createPlanSnapshot, hasUnsavedPlanChanges } from "@forge/core/plans/snapshot";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Message, Screen, TextField } from "@/components/ui";
import { useDiscardGuard } from "@/components/use-discard-guard";
import { PlanEditor } from "./plan-editor";

/** Full-screen editing with an explicit save and a guard against losing changes. */
export function PlanEditorScreen({
  title,
  initialPlan,
  startsUnsaved = false,
  nameEditable = true,
  initialSelection,
  onSave,
  onClose,
}: {
  title: string;
  initialPlan: WorkoutPlan;
  /** For plans that don't exist on the server yet, so they can be saved as they are. */
  startsUnsaved?: boolean;
  nameEditable?: boolean;
  initialSelection?: DaySelection;
  /** Resolves once saved. The screen then closes. */
  onSave: (plan: WorkoutPlan) => Promise<unknown>;
  onClose: () => void;
}) {
  const [plan, setPlan] = useState(() => ensureExerciseIds(initialPlan));
  const [savedSnapshot] = useState(() => createPlanSnapshot(plan, plan.name));
  const save = useMutation({ mutationFn: onSave, onSuccess: onClose });

  const dirty = hasUnsavedPlanChanges({ plan, title: plan.name }, savedSnapshot);
  const problem = !plan.name.trim()
    ? "Give the plan a name."
    : hasUnnamedExercise(plan)
      ? "Choose an exercise for every entry before saving."
      : null;

  const guard = useDiscardGuard({
    dirty,
    busy: save.isPending,
    description: "Your edits to this plan haven’t been saved.",
    onLeave: onClose,
  });

  return (
    <Screen
      title={title}
      onBack={guard.leave}
      footer={
        <>
          <Message>{save.error ? errorMessage(save.error, "Failed to save plan") : null}</Message>
          {dirty && problem ? <Message tone="warning">{problem}</Message> : null}
          <Button
            label="Save"
            disabled={problem !== null || !(dirty || startsUnsaved)}
            loading={save.isPending}
            onPress={() => save.mutate({ ...plan, name: plan.name.trim() })}
          />
        </>
      }
    >
      {nameEditable ? (
        <TextField label="Plan name" value={plan.name} onChangeText={(name) => setPlan({ ...plan, name })} />
      ) : null}
      <PlanEditor plan={plan} initialSelection={initialSelection} onChange={setPlan} />
      {guard.confirmation}
    </Screen>
  );
}
