import type { AthleteHome, CompleteDayResult } from "@forge/core/api/contract";
import { firstName } from "@forge/core/auth/first-name";
import { isDayResolved } from "@forge/core/athlete/plan/domain";
import {
  dayCompletedMilestone,
  planCompletedMilestone,
  type AthletePlanMilestone,
} from "@forge/core/athlete/plan/milestones";
import type { AssignedPlan } from "@forge/core/athlete/plan/types";
import { getDayTitle } from "@forge/core/plans/display";
import {
  getInitialDaySelection,
  resolveDayLocation,
  type DaySelection,
} from "@forge/core/plans/plan-day-navigator";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react-native";
import { useState } from "react";
import { EmptyState, QueryView, Screen, Text } from "@/components/ui";
import { haptics } from "@/lib/haptics";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useMe } from "@/lib/services/session";
import { DayPicker } from "../plan/day-picker";
import { DayView } from "../plan/day-view";
import { LinkCoachForm, LinkPending } from "./coach-link";
import { Milestone } from "./milestone";
import { useWorkoutLog } from "./use-workout-log";
import { WorkoutDay } from "./workout-day";

export function TodayScreen() {
  const api = useApi();
  const me = useMe();
  const home = useQuery({ queryKey: queryKeys.athleteHome, queryFn: api.athlete.home });
  const [milestone, setMilestone] = useState<AthletePlanMilestone | null>(null);

  if (milestone) return <Milestone milestone={milestone} onContinue={() => setMilestone(null)} />;

  const title = home.data?.assignment?.plan.name ?? `Hi, ${firstName(me.fullName)}`;
  const needsLink = home.data !== undefined && home.data.link === null;
  return (
    <Screen
      title={title}
      subtitle={needsLink ? "Enter your coach’s invite code to get started." : undefined}
      onRefresh={() => home.refetch()}
    >
      <QueryView query={home}>{(data) => <Today home={data} onMilestone={setMilestone} />}</QueryView>
    </Screen>
  );
}

function Today({
  home,
  onMilestone,
}: {
  home: AthleteHome;
  onMilestone: (milestone: AthletePlanMilestone) => void;
}) {
  if (!home.link) return <LinkCoachForm />;
  if (home.link.status === "pending") return <LinkPending link={home.link} />;
  if (!home.assignment) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No plan assigned yet"
        description="Your coach will assign one here."
      />
    );
  }
  return (
    <CurrentPlan
      key={home.assignment.id}
      assignment={home.assignment}
      home={home}
      coachName={home.link.coachName}
      onMilestone={onMilestone}
    />
  );
}

function CurrentPlan({
  assignment: { id: assignmentId, plan },
  home,
  coachName,
  onMilestone,
}: {
  assignment: AssignedPlan;
  home: AthleteHome;
  coachName: string;
  onMilestone: (milestone: AthletePlanMilestone) => void;
}) {
  const queryClient = useQueryClient();
  const workout = useWorkoutLog(assignmentId);
  // Until a day is picked, follow the plan to the next one that needs training.
  const [picked, setPicked] = useState<DaySelection | null>(null);
  const position =
    picked && resolveDayLocation(plan, picked.weekPos, picked.dayPos)
      ? picked
      : getInitialDaySelection(plan, "athlete");
  const { week, day } = resolveDayLocation(plan, position.weekPos, position.dayPos)!;

  function finishDay(result: CompleteDayResult) {
    haptics.success();
    onMilestone(
      result.allDaysDone
        ? planCompletedMilestone(result.plan, coachName)
        : dayCompletedMilestone({ ...position, week, day }),
    );
    setPicked(null);
    queryClient.setQueryData<AthleteHome>(queryKeys.athleteHome, (current) =>
      current?.assignment
        ? { ...current, assignment: { ...current.assignment, plan: result.plan } }
        : current,
    );
    // Logged singles can set new maxes, and a finished plan moves to history.
    void queryClient.invalidateQueries({ queryKey: ["athlete"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.maxes(null) });
  }

  return (
    <>
      <DayPicker plan={plan} selection={position} onSelect={setPicked} />
      <Text variant="title">{getDayTitle(day, position.dayPos)}</Text>
      {isDayResolved(day) ? (
        <DayView day={day} />
      ) : (
        <WorkoutDay
          key={`${position.weekPos}-${position.dayPos}`}
          assignmentId={assignmentId}
          day={day}
          position={position}
          workout={workout}
          maxesByExerciseId={home.maxesByExerciseId}
          onCompleted={finishDay}
        />
      )}
    </>
  );
}
