import { errorMessage } from "@forge/core/api/errors";
import { History, UserPen } from "lucide-react-native";
import { useState } from "react";
import { Button, EmptyState, ListGroup, ListRow, Message, QueryView, Screen, useToast } from "@/components/ui";
import { useDiscardGuard } from "@/components/use-discard-guard";
import { useMe } from "@/lib/services/session";
import { ProfileHistorySheet } from "./profile-history-sheet";
import { ProfileInputs } from "./profile-inputs";
import { useProfile, useProfileDraft, useSaveProfile } from "./use-profile";
import { missingLabel } from "./values";

/** An athlete's answers to their coach's questions. Both of them can change these. */
export function ProfileScreen({
  athleteId,
  name,
  onBack,
}: {
  athleteId: string;
  /** Whose profile this is, when it isn't the reader's own. */
  name?: string;
  onBack: () => void;
}) {
  const toast = useToast();
  const isCoach = useMe().role === "coach";
  const profile = useProfile(athleteId);
  const draft = useProfileDraft();
  const save = useSaveProfile(athleteId);
  const [historyOpen, setHistoryOpen] = useState(false);
  const guard = useDiscardGuard({
    dirty: draft.dirty,
    busy: save.isPending,
    description: "Your changes to this profile haven’t been saved.",
    onLeave: onBack,
  });
  const snapshot = profile.data;
  const stored = Object.fromEntries((snapshot?.values ?? []).map((answer) => [answer.field_id, answer.value]));

  function submit() {
    const answers = draft.collect(snapshot?.fields ?? []);
    if (!answers) return;
    save.mutate(answers, {
      onSuccess: () => {
        draft.reset();
        toast("Profile saved");
      },
    });
  }

  return (
    <Screen
      title={name ? "Profile" : "Your profile"}
      subtitle={name ?? "Your coach uses this to plan your training."}
      onBack={guard.leave}
      footer={
        snapshot && snapshot.fields.length > 0 ? (
          <>
            <Message>{draft.problemSummary ?? (save.error ? errorMessage(save.error) : null)}</Message>
            <Button label="Save profile" disabled={!draft.dirty} loading={save.isPending} onPress={submit} />
          </>
        ) : null
      }
    >
      <QueryView
        query={profile}
        isEmpty={({ fields }) => fields.length === 0}
        empty={
          <EmptyState
            icon={UserPen}
            title="No questions yet"
            description={
              isCoach ? "Add profile fields in Settings to ask your athletes about themselves." : "Your coach hasn’t asked for anything."
            }
          />
        }
      >
        {({ fields, missing }) => (
          <>
            {missing.length > 0 ? (
              <Message tone="warning">{`${missingLabel(missing.length)}. You can finish later.`}</Message>
            ) : null}
            <ProfileInputs
              fields={fields}
              values={{ ...stored, ...draft.edits }}
              problems={draft.problems}
              disabled={save.isPending}
              onChange={draft.change}
            />
            <ListGroup>
              <ListRow title="Change history" icon={History} onPress={() => setHistoryOpen(true)} />
            </ListGroup>
          </>
        )}
      </QueryView>
      <ProfileHistorySheet athleteId={athleteId} open={historyOpen} onClose={() => setHistoryOpen(false)} />
      {guard.confirmation}
    </Screen>
  );
}
