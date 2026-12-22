import type { ExerciseSearchOption } from "@forge/core/exercises/types";
import { errorMessage } from "@forge/core/api/errors";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronDown, Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { EmptyState, ListGroup, ListRow, Message, QueryView, SearchField, Sheet, Text } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useMe } from "@/lib/services/session";
import { useDebounced } from "@/lib/use-debounced";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

/** A form field that opens the coach's exercise library to choose from. */
export function ExercisePicker({
  label,
  value,
  placeholder = "Choose an exercise",
  onPick,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onPick: (exercise: ExerciseSearchOption) => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      <Pressable
        role="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <View style={styles.value}>
          <Text tone={value ? "text" : "faint"} numberOfLines={1}>
            {value || placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={colors.faint} />
      </Pressable>
      <Sheet tall open={open} title={label} onClose={() => setOpen(false)}>
        <ExerciseSearch
          onPick={(exercise) => {
            onPick(exercise);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

function ExerciseSearch({ onPick }: { onPick: (exercise: ExerciseSearchOption) => void }) {
  const api = useApi();
  // Only coaches add to the library; athletes choose from their coach's.
  const isCoach = useMe().role === "coach";
  const [text, setText] = useState("");
  const query = useDebounced(text.trim());
  const search = useQuery({
    queryKey: queryKeys.exerciseSearch(query),
    queryFn: () => (isCoach ? api.coach : api.athlete).searchExercises(query),
    placeholderData: (previous) => previous,
  });
  const confirm = useMutation({
    mutationFn: (input: { exerciseId: string } | { name: string }) =>
      "exerciseId" in input ? (isCoach ? api.coach : api.athlete).confirmExercise(input) : api.coach.confirmExercise(input),
    onSuccess: onPick,
  });
  const canCreate =
    isCoach &&
    query !== "" &&
    query === text.trim() &&
    search.data !== undefined &&
    !search.data.some((option) => option.name.toLowerCase() === query.toLowerCase());

  return (
    <>
      <SearchField autoFocus value={text} onChange={setText} placeholder="Search exercises" />
      <Message>{confirm.error ? errorMessage(confirm.error) : null}</Message>
      {canCreate ? (
        <ListGroup>
          <ListRow
            title={`Create “${query}”`}
            icon={Plus}
            tone="accent"
            trailing={null}
            disabled={confirm.isPending}
            onPress={() => confirm.mutate({ name: query })}
          />
        </ListGroup>
      ) : null}
      <QueryView
        query={search}
        isEmpty={(options) => options.length === 0}
        empty={
          canCreate ? null : (
            <EmptyState
              title={query ? "No matching exercises" : "No exercises yet"}
              description={isCoach ? "Type a name to create one." : "Your coach adds exercises to the library."}
            />
          )
        }
      >
        {(options) => (
          <ListGroup>
            {options.map((option) => (
              <ListRow
                key={option.id}
                title={option.name}
                trailing={null}
                disabled={confirm.isPending}
                onPress={() => confirm.mutate({ exerciseId: option.id })}
              />
            ))}
          </ListGroup>
        )}
      </QueryView>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: space.xs + 2 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 50,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  value: { flex: 1, minWidth: 0 },
  pressed: { backgroundColor: colors.raised },
}));
