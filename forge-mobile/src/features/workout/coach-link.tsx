import type { AthleteCoachLink } from "@forge/core/links/types";
import { errorMessage } from "@forge/core/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Hourglass } from "lucide-react-native";
import { useState } from "react";
import { Button, EmptyState, Message, TextField } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

export function LinkCoachForm() {
  const api = useApi();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const link = useMutation({
    mutationFn: () => api.athlete.requestLink(code.trim()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.athleteHome }),
  });
  const submit = () => {
    if (code.trim()) link.mutate();
  };
  return (
    <>
      <TextField
        label="Invite code"
        placeholder="Your coach can share this with you"
        autoCapitalize="characters"
        autoCorrect={false}
        value={code}
        onChangeText={setCode}
        onSubmitEditing={submit}
        error={link.error ? errorMessage(link.error) : null}
      />
      <Button label="Link to coach" disabled={!code.trim()} loading={link.isPending} onPress={submit} />
    </>
  );
}

export function LinkPending({ link }: { link: AthleteCoachLink }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => api.updateLink(link.relationshipId, "cancel"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.athleteHome }),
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
    </>
  );
}
