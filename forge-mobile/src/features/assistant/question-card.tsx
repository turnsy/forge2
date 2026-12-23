import type { WeightUnit } from "@forge/core/maxes/units";
import { ListChecks, UserPen } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button, ListGroup, ListRow, Text, TextField } from "@/components/ui";
import { normalizeDecimal } from "@/components/ui/value-entry";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import type { AssistantAnswer, AssistantQuestion, ChoiceQuestion, MaxesQuestion, ProfileQuestion } from "./types";

/** A question from the assistant, then a record of what was answered. */
export function QuestionCard({
  question,
  answer,
  disabled,
  onAnswer,
  onOpenProfile,
}: {
  question: AssistantQuestion;
  answer: AssistantAnswer | null;
  disabled: boolean;
  onAnswer: (answer: AssistantAnswer) => void;
  onOpenProfile: (athlete: ProfileQuestion["athlete"]) => void;
}) {
  const styles = useStyles();
  if (answer) {
    return (
      <View style={styles.answered}>
        <Text variant="caption" tone="muted">
          {question.prompt}
        </Text>
        <Text variant="label">{describeAnswer(question, answer)}</Text>
      </View>
    );
  }
  const respond = (given: Partial<AssistantAnswer>) =>
    onAnswer({ questionId: question.id, optionIds: [], maxes: [], skipped: false, ...given });
  return (
    <View style={styles.question}>
      <Text variant="heading">{question.prompt}</Text>
      {question.kind === "maxes" ? (
        <MaxFields question={question} disabled={disabled} onRespond={respond} />
      ) : question.kind === "profile" ? (
        <>
          <ListGroup>
            <ListRow
              title={question.athlete ? `${question.athlete.name}’s profile` : "Profile fields"}
              icon={question.athlete ? UserPen : ListChecks}
              disabled={disabled}
              onPress={() => onOpenProfile(question.athlete)}
            />
          </ListGroup>
          <Actions
            ready
            confirmLabel="Continue"
            disabled={disabled}
            onConfirm={() => respond({})}
            onSkip={() => respond({ skipped: true })}
          />
        </>
      ) : (
        <Choices question={question} disabled={disabled} onRespond={respond} />
      )}
    </View>
  );
}

export function describeAnswer(question: AssistantQuestion, answer: AssistantAnswer): string {
  if (question.kind === "profile") return answer.skipped ? "Skipped" : "Done";
  const given =
    question.kind === "maxes"
      ? answer.maxes.map((max) => {
          const field = question.fields.find((candidate) => candidate.id === max.id);
          return `${field?.label ?? max.id} ${max.value} ${max.unit}`;
        })
      : question.options.filter((option) => answer.optionIds.includes(option.id)).map((option) => option.label);
  return given.length > 0 ? given.join(", ") : "Skipped";
}

type Respond = (answer: Partial<AssistantAnswer>) => void;

function Choices({ question, disabled, onRespond }: { question: ChoiceQuestion; disabled: boolean; onRespond: Respond }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const pick = (id: string) => {
    if (question.kind === "single") setChosen([id]);
    else setChosen(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id]);
  };
  return (
    <>
      <ListGroup>
        {question.options.map((option) => (
          <ListRow
            key={option.id}
            title={option.label}
            subtitle={option.description}
            selected={chosen.includes(option.id)}
            disabled={disabled}
            onPress={() => pick(option.id)}
          />
        ))}
      </ListGroup>
      <Actions
        disabled={disabled}
        ready={chosen.length > 0}
        onConfirm={() => onRespond({ optionIds: chosen })}
        onSkip={() => onRespond({ skipped: true })}
      />
    </>
  );
}

function MaxFields({ question, disabled, onRespond }: { question: MaxesQuestion; disabled: boolean; onRespond: Respond }) {
  const styles = useStyles();
  const [values, setValues] = useState<Record<string, string>>({});
  const [unit, setUnit] = useState<WeightUnit>(question.fields[0]?.unit ?? "kg");
  const typed = question.fields.filter((field) => values[field.id]?.trim());
  const maxes = typed.map((field) => ({ id: field.id, value: Number(values[field.id]), unit }));
  const valid = maxes.every((max) => Number.isFinite(max.value) && max.value > 0);
  return (
    <>
      <View style={styles.fields}>
        {question.fields.map((field) => (
          <TextField
            key={field.id}
            label={`${field.label} (${unit})`}
            keyboardType="decimal-pad"
            editable={!disabled}
            value={values[field.id] ?? ""}
            onChangeText={(text) => setValues({ ...values, [field.id]: normalizeDecimal(text) })}
          />
        ))}
      </View>
      <Button
        label={unit === "kg" ? "Use lb instead" : "Use kg instead"}
        variant="ghost"
        size="sm"
        disabled={disabled}
        onPress={() => setUnit(unit === "kg" ? "lb" : "kg")}
      />
      <Actions
        disabled={disabled}
        ready={maxes.length > 0 && valid}
        onConfirm={() => onRespond({ maxes })}
        onSkip={() => onRespond({ skipped: true })}
      />
    </>
  );
}

function Actions({
  ready,
  confirmLabel = "Confirm",
  disabled,
  onConfirm,
  onSkip,
}: {
  ready: boolean;
  confirmLabel?: string;
  disabled: boolean;
  onConfirm: () => void;
  onSkip: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.actions}>
      <Button label="Skip" variant="secondary" size="sm" style={styles.action} disabled={disabled} onPress={onSkip} />
      <Button label={confirmLabel} size="sm" style={styles.action} disabled={disabled || !ready} onPress={onConfirm} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  answered: { gap: 2, paddingLeft: space.md, borderLeftWidth: 2, borderLeftColor: colors.line },
  question: { gap: space.md },
  fields: { gap: space.md },
  actions: { flexDirection: "row", gap: space.sm },
  action: { flex: 1 },
}));
