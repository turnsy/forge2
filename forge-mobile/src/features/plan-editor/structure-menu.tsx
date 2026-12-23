import {
  addDay,
  addWeek,
  canMoveDay,
  canMoveWeek,
  canRemoveDay,
  canRemoveWeek,
  moveDay,
  moveWeek,
  removeDay,
  removeWeek,
  resolveSelectionAfterAddDay,
  resolveSelectionAfterAddWeek,
  resolveSelectionAfterMoveDay,
  resolveSelectionAfterMoveWeek,
  resolveSelectionAfterRemoveDay,
  resolveSelectionAfterRemoveWeek,
  shouldConfirmDeleteDay,
  shouldConfirmDeleteWeek,
} from "@forge/core/plans/plan-structure";
import { flattenDayExercises } from "@forge/core/plans/day-blocks";
import { getDayTitle, getWeekTitle } from "@forge/core/plans/display";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { Day, WorkoutPlan } from "@forge/core/plans/workout-plan";
import { ArrowLeft, ArrowRight, CalendarPlus, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActionSheet, ConfirmSheet, type SheetAction } from "@/components/ui";

const hasResults = (day: Day) =>
  flattenDayExercises(day).some((exercise) => exercise.sets.some((set) => set.status !== "planned"));

/** Add, move and delete weeks and days. Trained days can't be deleted. */
export function StructureMenu({
  open,
  plan,
  selection,
  onChange,
  onClose,
}: {
  open: boolean;
  plan: WorkoutPlan;
  selection: DaySelection;
  onChange: (plan: WorkoutPlan, selection: DaySelection) => void;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState<"week" | "day" | null>(null);
  const { weekPos, dayPos } = selection;
  const week = plan.weeks[weekPos];
  const day = week.days[dayPos];

  function apply(next: WorkoutPlan | null, select: (plan: WorkoutPlan) => DaySelection) {
    if (next) onChange(next, select(next));
  }
  const deleteWeek = () =>
    apply(removeWeek(plan, weekPos), (next) => resolveSelectionAfterRemoveWeek(next, weekPos));
  const deleteDay = () =>
    apply(removeDay(plan, weekPos, dayPos), (next) => resolveSelectionAfterRemoveDay(next, weekPos, dayPos));

  const move = (label: string, direction: -1 | 1, kind: "week" | "day"): SheetAction => ({
    label,
    icon: direction === -1 ? ArrowLeft : ArrowRight,
    disabled:
      kind === "week"
        ? !canMoveWeek(plan, weekPos, direction)
        : !canMoveDay(plan, weekPos, dayPos, direction),
    onPress: () =>
      kind === "week"
        ? apply(moveWeek(plan, weekPos, direction), (next) =>
            resolveSelectionAfterMoveWeek(next, weekPos + direction),
          )
        : apply(moveDay(plan, weekPos, dayPos, direction), () =>
            resolveSelectionAfterMoveDay(weekPos, dayPos + direction),
          ),
  });

  const actions: SheetAction[] = [
    {
      label: "Add day",
      icon: Plus,
      onPress: () => apply(addDay(plan, weekPos), (next) => resolveSelectionAfterAddDay(next, weekPos)),
    },
    { label: "Add week", icon: CalendarPlus, onPress: () => apply(addWeek(plan), resolveSelectionAfterAddWeek) },
    move("Move day earlier", -1, "day"),
    move("Move day later", 1, "day"),
    move("Move week earlier", -1, "week"),
    move("Move week later", 1, "week"),
    {
      label: "Delete day",
      icon: Trash2,
      destructive: true,
      disabled: !canRemoveDay(plan, weekPos) || hasResults(day),
      onPress: () => (shouldConfirmDeleteDay(day) ? setConfirming("day") : deleteDay()),
    },
    {
      label: "Delete week",
      icon: Trash2,
      destructive: true,
      disabled: !canRemoveWeek(plan) || week.days.some(hasResults),
      onPress: () => (shouldConfirmDeleteWeek(plan, weekPos) ? setConfirming("week") : deleteWeek()),
    },
  ];

  const name = confirming === "week" ? getWeekTitle(week, weekPos) : getDayTitle(day, dayPos);
  return (
    <>
      <ActionSheet
        open={open}
        title={`${getWeekTitle(week, weekPos)}, ${getDayTitle(day, dayPos)}`}
        actions={actions}
        onClose={onClose}
      />
      <ConfirmSheet
        destructive
        open={confirming !== null}
        title={`Delete ${name}?`}
        description={
          confirming === "week"
            ? "Every day and exercise in this week will be removed."
            : "Every exercise on this day will be removed."
        }
        confirmLabel={confirming === "week" ? "Delete week" : "Delete day"}
        onConfirm={() => {
          setConfirming(null);
          if (confirming === "week") deleteWeek();
          else deleteDay();
        }}
        onClose={() => setConfirming(null)}
      />
    </>
  );
}
