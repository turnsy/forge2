import { errorMessage } from "@forge/core/api/errors";
import type { ExerciseSearchOption, LibraryExercise } from "@forge/core/exercises/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dumbbell, Pencil, Play, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  ActionSheet,
  Badge,
  Button,
  EmptyState,
  ListRow,
  Message,
  PagedList,
  QueryView,
  Screen,
  Sheet,
  Text,
  useToast,
} from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { usePagedQuery } from "@/lib/use-paged-query";
import { EditFieldSheet } from "../account/edit-field-sheet";
import { ExercisePicker } from "./exercise-picker";
import { VideoSheet } from "./video-sheet";

type Open = { sheet: "menu" | "rename" | "video" | "delete"; exercise: LibraryExercise };

/** Names and videos are used across plans, so every cached view of them goes stale. */
function useRefreshLibrary() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["coach"] }),
      queryClient.invalidateQueries({ queryKey: ["exercise-search"] }),
      queryClient.invalidateQueries({ queryKey: ["maxes"] }),
    ]);
}

export function ExercisesScreen() {
  const api = useApi();
  const toast = useToast();
  const refresh = useRefreshLibrary();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const q = useDebounced(search.trim());
  const exercises = usePagedQuery(queryKeys.exercises(q), async (page) => {
    const { exercises: items, hasMore } = await api.coach.exercises({ q, page });
    return { items, hasMore };
  });
  const close = () => setOpen(null);
  const exercise = open?.exercise;
  const show = (sheet: Open["sheet"]) => () => {
    if (exercise) setOpen({ sheet, exercise });
  };

  return (
    <Screen title="Exercises" onRefresh={() => exercises.refetch()}>
      <PagedList
        query={exercises}
        search={search}
        onSearch={setSearch}
        placeholder="Search exercises"
        empty={
          <EmptyState
            icon={Dumbbell}
            title="No exercises yet"
            description="Exercises appear here when you add them to a plan or max entry."
          />
        }
      >
        {(item) => (
          <ListRow
            key={item.id}
            title={item.name}
            trailing={item.video_url ? <Badge label="Video" /> : undefined}
            onPress={() => setOpen({ sheet: "menu", exercise: item })}
          />
        )}
      </PagedList>

      <ActionSheet
        open={open?.sheet === "menu"}
        title={exercise?.name ?? ""}
        onClose={close}
        actions={[
          { label: "Rename", icon: Pencil, onPress: show("rename") },
          { label: exercise?.video_url ? "Change video" : "Add video", icon: Play, onPress: show("video") },
          { label: "Delete", icon: Trash2, destructive: true, onPress: show("delete") },
        ]}
      />
      <EditFieldSheet
        open={open?.sheet === "rename"}
        title="Rename exercise"
        label="Exercise name"
        initialValue={exercise?.name ?? ""}
        inputProps={{ maxLength: 200, hint: "Plans that use it will show the new name." }}
        onSave={async (name) => {
          await api.coach.manageExercise(exercise!.id, { name });
          await refresh();
          toast("Exercise renamed");
        }}
        onClose={close}
      />
      <VideoSheet
        target={
          open?.sheet === "video"
            ? { id: open.exercise.id, name: open.exercise.name, videoUrl: open.exercise.video_url ?? null }
            : null
        }
        onClose={close}
      />
      <Sheet open={open?.sheet === "delete"} title={`Delete ${exercise?.name ?? ""}?`} onClose={close}>
        {open?.sheet === "delete" ? <DeleteExercise exercise={open.exercise} onDone={close} /> : null}
      </Sheet>
    </Screen>
  );
}

function DeleteExercise({ exercise, onDone }: { exercise: LibraryExercise; onDone: () => void }) {
  const api = useApi();
  const toast = useToast();
  const refresh = useRefreshLibrary();
  const [replacement, setReplacement] = useState<ExerciseSearchOption | null>(null);
  const usage = useQuery({
    queryKey: queryKeys.exerciseUsage(exercise.id),
    queryFn: () => api.coach.exerciseUsage(exercise.id),
    staleTime: 0,
  });
  const remove = useMutation({
    mutationFn: () =>
      api.coach.manageExercise(exercise.id, {
        archive: true,
        ...(replacement ? { replacementId: replacement.id } : {}),
      }),
    onSuccess: async () => {
      onDone();
      toast("Exercise deleted");
      await refresh();
    },
  });
  return (
    <QueryView query={usage}>
      {({ templates, assignments }) => {
        const used = templates + assignments > 0;
        const replacesItself = replacement?.id === exercise.id;
        return (
          <>
            <Text tone="muted">
              {used
                ? `Used in ${templates} ${templates === 1 ? "plan" : "plans"} and ${assignments} active ${assignments === 1 ? "assignment" : "assignments"} with unfinished sets. Choose what takes its place.`
                : "No plans use this exercise."}{" "}
              Recorded workouts and max history will be kept.
            </Text>
            {used ? (
              <ExercisePicker label="Replacement exercise" value={replacement?.name ?? ""} onPick={setReplacement} />
            ) : null}
            <Message tone="warning">{replacesItself ? "Choose a different exercise." : null}</Message>
            <Message>{remove.error ? errorMessage(remove.error) : null}</Message>
            <Button
              label="Delete exercise"
              variant="danger"
              disabled={used && (!replacement || replacesItself)}
              loading={remove.isPending}
              onPress={() => remove.mutate()}
            />
          </>
        );
      }}
    </QueryView>
  );
}
