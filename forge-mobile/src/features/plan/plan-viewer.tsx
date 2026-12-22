import { getDayTitle } from "@forge/core/plans/display";
import {
  getInitialDaySelection,
  resolveDayLocation,
  type DaySelection,
} from "@forge/core/plans/plan-day-navigator";
import type { PlanViewerView } from "@forge/core/plans/types";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { useState } from "react";
import { Text } from "@/components/ui";
import { DayPicker } from "./day-picker";
import { DayView } from "./day-view";

/** Browse a plan without changing it. */
export function PlanViewer({ plan, view = "coach" }: { plan: WorkoutPlan; view?: PlanViewerView }) {
  const [selection, setSelection] = useState<DaySelection>(() => getInitialDaySelection(plan, view));
  // A newer version of the plan can be shorter than the one this selection was made on.
  const location = resolveDayLocation(plan, selection.weekPos, selection.dayPos);
  const shown = location ? selection : { weekPos: 0, dayPos: 0 };
  const day = location?.day ?? plan.weeks[0].days[0];
  return (
    <>
      <DayPicker plan={plan} selection={shown} onSelect={setSelection} />
      <Text variant="title">{getDayTitle(day, shown.dayPos)}</Text>
      <DayView day={day} />
    </>
  );
}
