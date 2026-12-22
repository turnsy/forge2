import type { AthleteCoachLink } from "@forge/core/links/types";
import { errorMessage } from "@forge/core/api/errors";
import type { AnswerInput, Field } from "@forge/core/metadata/domain";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Hourglass } from "lucide-react-native";
import { useState } from "react";
import { Button, EmptyState, Message, Text, TextField } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { ProfileInputs } from "../profile/profile-inputs";
import { ProfileRow } from "../profile/profile-row";
import { useProfileDraft } from "../profile/use-profile";

/** The invite code, then the coach's questions if there are any. */
export function LinkCoachForm() {
  const api = useApi();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [questions, setQuestions] = useState<Field[] | null>(null);
  const request = async (answers: AnswerInput[]) => {
    await api.athlete.requestLink(code.trim(), answers);
    queryClient.removeQueries({ queryKey: queryKeys.allProfiles });
    await queryClient.invalidateQueries({ queryKey: queryKeys.athleteHome });
  };
  const lookUp = useMutation({
    mutationFn: async () => {
      const fields = await api.athlete.inviteFields(code.trim());
      if (fields.length > 0) setQuestions(fields);
      else await request([]);
    },
  });
  const submit = () => {
    if (code.trim()) lookUp.mutate();
  };
  if (questions) return <Intake questions={questions} onRequest={request} onBack={() => setQuestions(null)} />;
  return (
    <>
      <Text tone="muted">Enter your coach’s invite code to get started.</Text>
      <TextField
        label="Invite code"
        placeholder="Your coach can share this with you"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={30}
        value={code}
        onChangeText={setCode}
        onSubmitEditing={submit}
        error={lookUp.error ? errorMessage(lookUp.error) : null}
      />
      <Button label="Continue" disabled={!code.trim()} loading={lookUp.isPending} onPress={submit} />
    </>
  );
}

function Intake({
  questions,
  onRequest,
  onBack,
}: {
  questions: Field[];
  onRequest: (answers: AnswerInput[]) => Promise<void>;
  onBack: () => void;
}) {
  const draft = useProfileDraft();
  const link = useMutation({ mutationFn: onRequest });
  return (
    <>
      <Text tone="muted">A few questions from your coach. Leave any blank and finish them later.</Text>
      <ProfileInputs
        fields={questions}
        values={draft.edits}
        problems={draft.problems}
        disabled={link.isPending}
        onChange={draft.change}
      />
      <Message>{draft.problemSummary ?? (link.error ? errorMessage(link.error) : null)}</Message>
      <Button
        label="Send request"
        loading={link.isPending}
        onPress={() => {
          const answers = draft.collect(questions);
          if (answers) link.mutate(answers);
        }}
      />
      <Button label="Use a different code" variant="ghost" size="sm" disabled={link.isPending} onPress={onBack} />
    </>
  );
}

export function LinkPending({ link, onOpenProfile }: { link: AthleteCoachLink; onOpenProfile: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => api.updateLink(link.relationshipId, "cancel"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.athleteHome });
      queryClient.removeQueries({ queryKey: queryKeys.allProfiles });
    },
  });
  return (
    <>
      <EmptyState
        icon={Hourglass}
        title={`Waiting for ${link.coachName} to accept`}
        description="Your plan will appear here once you’re linked."
        action={
          <Button
            label="Cancel request"
            variant="secondary"
            size="sm"
            loading={cancel.isPending}
            onPress={() => cancel.mutate()}
          />
        }
      />
      <Message>{cancel.error ? errorMessage(cancel.error) : null}</Message>
      <ProfileRow onPress={onOpenProfile} />
    </>
  );
}
