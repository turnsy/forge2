"use client";

import { MobileHeaderContent } from "@/components/ui/mobile-app-header";
import { useState } from "react";
import { AthletePlanMilestoneView } from "@/components/athlete-plan-milestone-view";
import { PlanDayNavigator } from "@/components/plan/plan-day-navigator";
import { ScrollPage } from "@/components/ui";
import {
  type CurrentDayLocation,
  findCurrentDay,
} from "@forge/core/athlete/plan/domain";
import {
  dayCompletedMilestone,
  planCompletedMilestone,
  type AthletePlanMilestone,
} from "@forge/core/athlete/plan/milestones";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import type { MaxValue } from "@forge/core/maxes/compute-weight";

export function AthletePlanEntryView({
  assignmentId,
  plan: initialPlan,
  coachName,
  maxesByExerciseId = {},
}: {
  assignmentId: string;
  plan: WorkoutPlan;
  coachName: string;
  maxesByExerciseId?: Record<string, MaxValue>;
}) {
  const [plan, setPlan] = useState(initialPlan);
  const [milestone, setMilestone] = useState<AthletePlanMilestone | null>(null);
  const [navigateToDay, setNavigateToDay] = useState<DaySelection | undefined>(undefined);

  function handleDayCompleted(
    allDaysDone: boolean,
    completedDay: CurrentDayLocation,
    nextPlan: WorkoutPlan,
  ) {
    setPlan(nextPlan);

    if (allDaysDone) {
      setMilestone(planCompletedMilestone(nextPlan, coachName));
    } else {
      setMilestone(dayCompletedMilestone(completedDay));
    }
  }

  function handleMilestoneDismiss() {
    setMilestone(null);

    setPlan((currentPlan) => {
      const nextDay = findCurrentDay(currentPlan);
      if (nextDay) {
        setNavigateToDay({
          weekPos: nextDay.weekPos,
          dayPos: nextDay.dayPos,
        });
      }
      return currentPlan;
    });
  }

  if (milestone) {
    return (
      <AthletePlanMilestoneView
        milestone={milestone}
        onDismiss={milestone.kind === "day" ? handleMilestoneDismiss : undefined}
      />
    );
  }

  return (
    <ScrollPage scrollClassName="flex flex-col gap-6">
      <MobileHeaderContent title={plan.name} />
      <PlanDayNavigator
        key={
          navigateToDay
            ? `nav-${navigateToDay.weekPos}-${navigateToDay.dayPos}`
            : "default"
        }
        plan={plan}
        view="athlete"
        assignmentId={assignmentId}
        coachName={coachName}
        initialDay={navigateToDay}
        onDayCompleted={handleDayCompleted}
        maxesByExerciseId={maxesByExerciseId}
      />
    </ScrollPage>
  );
}
