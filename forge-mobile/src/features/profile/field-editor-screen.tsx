import { errorMessage } from "@forge/core/api/errors";
import type { Definition, Field } from "@forge/core/metadata/domain";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Plus, RotateCcw, X } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import {
  Button,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  Message,
  NumberField,
  OptionPills,
  QueryView,
  Screen,
  Text,
  TextField,
  useToast,
} from "@/components/ui";
import { useDiscardGuard } from "@/components/use-discard-guard";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import {
  definitionOf,
  hasOptions,
  moveField,
  newDefinition,
  readyDefinition,
  TYPE_LABELS,
  withType,
  type FieldType,
} from "./definition";
import { useProfileFields } from "./use-profile";

const TYPES = Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label }));

/** Adds a profile field, or changes the one with this id. */
export function FieldEditorScreen({ fieldId, onClose }: { fieldId: string | null; onClose: () => void }) {
  const fields = useProfileFields();
  const field = fieldId ? fields.data?.find((candidate) => candidate.id === fieldId) : null;
  if (!fields.data || field === undefined) {
    return (
      <Screen title="Profile field" onBack={onClose}>
        <QueryView query={fields} isEmpty={() => true} empty={<EmptyState title="Field not found" />}>
          {() => null}
        </QueryView>
      </Screen>
    );
  }
  return <FieldEditor field={field} fields={fields.data.filter((other) => !other.archived)} onClose={onClose} />;
}

function FieldEditor({ field, fields, onClose }: { field: Field | null; fields: Field[]; onClose: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();
  // Edits start from the version that was open, so a change made elsewhere is refused rather than lost.
  const [opened] = useState(field);
  const [initial] = useState<Definition>(() =>
    field ? definitionOf(field) : newDefinition(Math.max(-1, ...fields.map((other) => other.position)) + 1),
  );
  const [draft, setDraft] = useState(initial);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const ready = readyDefinition(draft);
  const change = (update: Partial<Definition>) => setDraft((current) => ({ ...current, ...update }));

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.profileFields }),
      queryClient.invalidateQueries({ queryKey: queryKeys.allProfiles }),
      queryClient.invalidateQueries({ queryKey: queryKeys.allAthletes }),
    ]);
  const save = useMutation({
    mutationFn: (definition: Definition) =>
      api.coach.saveProfileField({ definition, id: opened?.id, version: opened?.version }),
    onSuccess: async ({ field: saved, missingAthleteCount: missing }) => {
      await refresh();
      const status = !saved.archived ? "Field saved" : "Field archived";
      toast(missing > 0 ? `${status}. ${missing} ${missing === 1 ? "athlete still needs" : "athletes still need"} to answer it` : status);
      onClose();
    },
  });
  const move = useMutation({
    mutationFn: async (direction: -1 | 1) => {
      for (const moved of moveField(fields, opened!.id, direction)) {
        await api.coach.saveProfileField({ definition: definitionOf(moved), id: moved.id, version: moved.version });
      }
    },
    onSuccess: () => {
      toast("Order updated");
      onClose();
    },
    onSettled: refresh,
  });
  const busy = save.isPending || move.isPending;
  const guard = useDiscardGuard({
    dirty,
    busy,
    description: "Your changes to this field haven’t been saved.",
    onLeave: onClose,
  });
  const position = fields.findIndex((other) => other.id === opened?.id);

  return (
    <Screen
      title={opened ? "Edit field" : "New field"}
      onBack={guard.leave}
      footer={
        <>
          <Message>{save.error || move.error ? errorMessage(save.error ?? move.error) : null}</Message>
          {dirty && "problem" in ready ? <Message tone="warning">{ready.problem}</Message> : null}
          <Button
            label="Save field"
            disabled={!dirty || "problem" in ready || move.isPending}
            loading={save.isPending}
            onPress={() => {
              if ("definition" in ready) save.mutate(ready.definition);
            }}
          />
        </>
      }
    >
      <TextField
        label="Name"
        placeholder="e.g. Main sport"
        maxLength={100}
        value={draft.label}
        onChangeText={(label) => change({ label })}
      />
      <TextField
        label="Help text"
        placeholder="Optional"
        maxLength={500}
        value={draft.description ?? ""}
        onChangeText={(description) => change({ description: description || undefined })}
      />
      <OptionPills
        required
        label="Type of answer"
        options={TYPES}
        value={[draft.type]}
        onChange={([type]) => setDraft((current) => withType(current, type as FieldType))}
      />
      <TypeSettings draft={draft} savedOptionIds={initial.options.map((option) => option.id)} onChange={change} />
      <ListGroup>
        <ListRow
          title="Required"
          subtitle="Shows who still has to answer. It never blocks linking or plans."
          selected={draft.required}
          onPress={() => change({ required: !draft.required })}
        />
        {draft.type === "date" ? (
          <ListRow
            title="Date of birth"
            subtitle="Lets you filter athletes by age."
            selected={draft.semantic === "birth_date"}
            onPress={() => change({ semantic: draft.semantic ? undefined : "birth_date" })}
          />
        ) : null}
      </ListGroup>
      {opened ? (
        // These act straight away, so finish or discard other changes first.
        <ListGroup>
          {opened.archived ? null : (
            <ListRow title="Move up" icon={ArrowUp} trailing={null} disabled={dirty || busy || position <= 0} onPress={() => move.mutate(-1)} />
          )}
          {opened.archived ? null : (
            <ListRow
              title="Move down"
              icon={ArrowDown}
              trailing={null}
              disabled={dirty || busy || position === fields.length - 1}
              onPress={() => move.mutate(1)}
            />
          )}
          <ListRow
            title={opened.archived ? "Restore field" : "Archive field"}
            subtitle={opened.archived ? undefined : "Stops asking for it. Answers are kept."}
            icon={opened.archived ? ArchiveRestore : Archive}
            trailing={null}
            disabled={dirty || busy}
            onPress={() => save.mutate({ ...initial, archived: !opened.archived })}
          />
        </ListGroup>
      ) : null}
      {guard.confirmation}
    </Screen>
  );
}

function TypeSettings({
  draft,
  savedOptionIds,
  onChange,
}: {
  draft: Definition;
  savedOptionIds: string[];
  onChange: (update: Partial<Definition>) => void;
}) {
  const styles = useStyles();
  if (hasOptions(draft.type)) {
    return <OptionsEditor options={draft.options} savedIds={savedOptionIds} onChange={(options) => onChange({ options })} />;
  }
  if (draft.type === "number") {
    const limit = (key: "min" | "max" | "precision", label: string) => (
      <View style={styles.column}>
        <NumberField
          label={label}
          placeholder="Any"
          negative={key !== "precision"}
          value={draft[key] ?? null}
          onChange={(value) => onChange({ [key]: value ?? undefined })}
        />
      </View>
    );
    return (
      <>
        <TextField
          label="Unit"
          placeholder="Optional, e.g. kg or cm"
          hint="Switching between kg and lb, or cm, in and m, converts existing answers."
          autoCapitalize="none"
          maxLength={30}
          value={draft.unit ?? ""}
          onChangeText={(unit) => onChange({ unit: unit || undefined })}
        />
        <View style={styles.columns}>
          {limit("min", "Minimum")}
          {limit("max", "Maximum")}
          {limit("precision", "Decimals")}
        </View>
      </>
    );
  }
  if (draft.type === "text") {
    return (
      <NumberField
        label="Longest answer, in characters"
        placeholder="10000"
        value={draft.maxLength ?? null}
        onChange={(value) => onChange({ maxLength: value ?? undefined })}
      />
    );
  }
  return null;
}

/** Saved options are retired instead of deleted, because answers point at them. */
function OptionsEditor({
  options,
  savedIds,
  onChange,
}: {
  options: Definition["options"];
  savedIds: string[];
  onChange: (options: Definition["options"]) => void;
}) {
  const styles = useStyles();
  const update = (id: string, change: Partial<Definition["options"][number]>) =>
    onChange(options.map((option) => (option.id === id ? { ...option, ...change } : option)));
  return (
    <View style={styles.options}>
      <Text variant="caption" tone="muted">
        Options
      </Text>
      {options.map((option, index) => {
        const name = option.label.trim() || `option ${index + 1}`;
        return (
          <View key={option.id} style={styles.option}>
            <View style={styles.column}>
              <TextField
                hideLabel
                label={`Option ${index + 1}`}
                placeholder={`Option ${index + 1}`}
                hint={option.archived ? "Retired. Athletes can’t choose it any more." : undefined}
                editable={!option.archived}
                maxLength={100}
                value={option.label}
                onChangeText={(label) => update(option.id, { label })}
              />
            </View>
            {option.archived ? (
              <IconButton icon={RotateCcw} label={`Bring back ${name}`} tone="muted" onPress={() => update(option.id, { archived: undefined })} />
            ) : (
              <IconButton
                icon={X}
                label={`Remove ${name}`}
                tone="muted"
                onPress={() =>
                  savedIds.includes(option.id)
                    ? update(option.id, { archived: true })
                    : onChange(options.filter((other) => other.id !== option.id))
                }
              />
            )}
          </View>
        );
      })}
      <Button
        label="Add option"
        icon={Plus}
        variant="ghost"
        size="sm"
        disabled={options.length >= 100}
        onPress={() => onChange([...options, { id: crypto.randomUUID(), label: "" }])}
      />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  columns: { flexDirection: "row", gap: space.md },
  column: { flex: 1, minWidth: 0 },
  options: { gap: space.sm },
  option: { flexDirection: "row", gap: space.xs },
}));
