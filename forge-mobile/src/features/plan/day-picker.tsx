import { dayHasSkippedSets, isDayResolved } from "@forge/core/athlete/plan/domain";
import { getDayTitle, getWeekTitle } from "@forge/core/plans/display";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { Day, WorkoutPlan } from "@forge/core/plans/workout-plan";
import { useState } from "react";
import { Chip, ChipRow, ListGroup, ListRow, MenuChip, Sheet } from "@/components/ui";

function dayDot(day: Day): "success" | "warning" | undefined {
  if (!isDayResolved(day)) return undefined;
  return dayHasSkippedSets(day) ? "warning" : "success";
}

/** The week as a menu, then its days. Either hides when it would say nothing. */
export function DayPicker({
  plan,
  selection,
  onSelect,
  alwaysShow = false,
}: {
  plan: WorkoutPlan;
  selection: DaySelection;
  onSelect: (selection: DaySelection) => void;
  /** Editing needs both even for a single day. */
  alwaysShow?: boolean;
}) {
  const [choosing, setChoosing] = useState(false);
  const week = plan.weeks[selection.weekPos];
  const showWeeks = plan.weeks.length > 1 || alwaysShow;
  const showDays = week !== undefined && (week.days.length > 1 || alwaysShow || Boolean(week.days[0]?.name));
  if (!week || (!showWeeks && !showDays)) return null;
  return (
    <>
      <ChipRow label="Days">
        {showWeeks ? <MenuChip label={getWeekTitle(week, selection.weekPos)} onPress={() => setChoosing(true)} /> : null}
        {showDays
          ? week.days.map((day, dayPos) => (
              <Chip
                key={dayPos}
                label={getDayTitle(day, dayPos)}
                selected={dayPos === selection.dayPos}
                dot={dayDot(day)}
                onPress={() => onSelect({ weekPos: selection.weekPos, dayPos })}
              />
            ))
          : null}
      </ChipRow>
      <Sheet open={choosing} title="Week" onClose={() => setChoosing(false)}>
        <ListGroup>
          {plan.weeks.map((item, weekPos) => (
            <ListRow
              key={weekPos}
              title={getWeekTitle(item, weekPos)}
              subtitle={item.days.every(isDayResolved) ? "Completed" : undefined}
              selected={weekPos === selection.weekPos}
              onPress={() => {
                if (weekPos !== selection.weekPos) onSelect({ weekPos, dayPos: 0 });
                setChoosing(false);
              }}
            />
          ))}
        </ListGroup>
      </Sheet>
    </>
  );
}
