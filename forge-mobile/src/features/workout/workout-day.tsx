import type { CompleteDayResult } from "@forge/core/api/contract";
import { errorMessage } from "@forge/core/api/errors";
import { basisMax } from "@forge/core/athlete/plan/prescribed-target";
import type { SetSaveStatus } from "@forge/core/athlete/plan/set-save-queue";
import type { MaxValue } from "@forge/core/maxes/compute-weight";
import { getFlatExercisePos, getSupersetRounds, isSupersetBlock } from "@forge/core/plans/day-blocks";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { Block, Day } from "@forge/core/plans/workout-plan";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { Badge, Button, Card, ConfirmSheet, Message, ProgressBar, Text } from "@/components/ui";
import { useApi } from "@/lib/services/context";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { useExerciseVideos } from "../exercises/use-exercise-videos";
import { ExerciseHeading } from "../plan/exercise-heading";
import { countLogged, hasUnfilledSets, setKey } from "./log-state";
import { SetEntryRow } from "./set-entry-row";
import type { WorkoutLog } from "./use-workout-log";

const STATUS_TEXT: Record<SetSaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "Not saved",
};

/** The day the athlete is training now. Give it a `key` per day. */
export function WorkoutDay({
  assignmentId,
  day,
  position,
  workout,
  maxesByExerciseId,
  onCompleted,
}: {
  assignmentId: string;
  day: Day;
  position: DaySelection;
  workout: WorkoutLog;
  maxesByExerciseId: Record<string, MaxValue>;
  onCompleted: (result: CompleteDayResult) => void;
}) {
  const styles = useStyles();
  const api = useApi();
  const videos = useExerciseVideos(day);
  const { status } = workout;
  const log = workout.entries(day, position);
  const [confirming, setConfirming] = useState(false);

  const complete = useMutation({
    mutationFn: async () => {
      await workout.flush();
      return api.athlete.completeDay(assignmentId, position);
    },
    onSuccess: onCompleted,
    onSettled: () => setConfirming(false),
  });

  const { done, total } = countLogged(day, log);

  function renderSet(block: Block, blockPos: number, exerciseInBlock: number, setPos: number) {
    const exercise = block.exercises[exerciseInBlock];
    const exercisePos = getFlatExercisePos(day, blockPos, exerciseInBlock);
    const set = exercise.sets[setPos];
    return (
      <SetEntryRow
        key={set.id}
        set={set}
        number={setPos + 1}
        name={exercise.name}
        entry={log[setKey(exercisePos, setPos)]}
        max={basisMax(exercise, maxesByExerciseId)}
        onChange={(change) => workout.edit(day, position, { exercisePos, setPos }, change)}
      />
    );
  }

  return (
    <View style={styles.day}>
      {total > 0 ? (
        <View style={styles.progress}>
          <View style={styles.progressText}>
            <Text variant="caption" tone="muted" numeric>
              {done} of {total} sets
            </Text>
            <Text variant="caption" tone={status === "error" ? "danger" : "faint"} aria-live="polite">
              {STATUS_TEXT[status]}
            </Text>
          </View>
          <ProgressBar percent={(done / total) * 100} label="Sets logged" />
        </View>
      ) : null}

      {day.notes ? <Text tone="muted">{day.notes}</Text> : null}

      {day.blocks.map((block, blockPos) => (
        <Card key={block.id}>
          {isSupersetBlock(block) ? (
            <>
              <Badge label={block.label ?? "Superset"} tone="accent" />
              {getSupersetRounds(block).map((round) => (
                <View key={round.roundNumber} style={[styles.round, round.roundNumber > 1 && styles.divided]}>
                  <Text variant="caption" tone="muted">
                    Round {round.roundNumber}
                  </Text>
                  {round.entries.map(({ exercise, exercisePosInBlock, setPos }) => (
                    <View key={exercise.id} style={styles.exercise}>
                      {round.roundNumber === 1 ? (
                        <ExerciseHeading exercise={exercise} videoUrl={videos[exercise.resolvedExerciseId ?? ""]} />
                      ) : (
                        <Text variant="label">{exercise.name}</Text>
                      )}
                      {renderSet(block, blockPos, exercisePosInBlock, setPos)}
                    </View>
                  ))}
                </View>
              ))}
            </>
          ) : (
            <View style={styles.exercise}>
              <ExerciseHeading
                exercise={block.exercises[0]}
                videoUrl={videos[block.exercises[0].resolvedExerciseId ?? ""]}
              />
              {block.exercises[0].sets.map((_, setPos) => renderSet(block, blockPos, 0, setPos))}
            </View>
          )}
        </Card>
      ))}

      <Message>
        {complete.error ? `Couldn’t complete this day. ${errorMessage(complete.error)}` : null}
      </Message>
      <Button
        label="Complete day"
        loading={complete.isPending}
        onPress={() => (hasUnfilledSets(day, log) ? setConfirming(true) : complete.mutate())}
      />
      <ConfirmSheet
        open={confirming}
        title="Complete this day?"
        description="Some sets still need input. These will be marked as skipped."
        confirmLabel="Skip and complete"
        pending={complete.isPending}
        onConfirm={() => complete.mutate()}
        onClose={() => setConfirming(false)}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  day: { gap: space.md },
  progress: { gap: space.sm, paddingBottom: space.xs },
  progressText: { flexDirection: "row", justifyContent: "space-between" },
  exercise: { gap: space.md },
  round: { gap: space.md },
  divided: { paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
}));
