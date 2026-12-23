import type { AthleteCoachLink } from "@forge/core/links/types";
import { errorMessage } from "@forge/core/api/errors";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, LogOut, Unlink } from "lucide-react-native";
import { useState } from "react";
import { ConfirmSheet, ListGroup, ListRow, Message, Screen, useToast } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi, useServices } from "@/lib/services/context";
import { useMe } from "@/lib/services/session";
import { ProfileRow } from "../profile/profile-row";
import { EditFieldSheet } from "./edit-field-sheet";
import { InviteCode } from "./invite-code";

/** Shared by both roles. Coaches define profile fields where athletes answer them. */
export function SettingsScreen({ onBack, onOpenProfile }: { onBack: () => void; onOpenProfile: () => void }) {
  const { api, auth } = useServices();
  const me = useMe();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<"name" | "email" | null>(null);
  const signOut = useMutation({ mutationFn: () => auth.signOut() });

  async function saveName(fullName: string) {
    await api.updateFullName(fullName);
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    toast("Name updated");
  }
  async function saveEmail(email: string) {
    await auth.updateEmail(email);
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    toast("Check your inbox to confirm the new email");
  }

  return (
    <Screen title="Settings" onBack={onBack}>
      <ListGroup title="Profile">
        <ListRow title="Name" value={me.fullName ?? "Add your name"} onPress={() => setEditing("name")} />
        <ListRow title="Email" value={me.email ?? ""} onPress={() => setEditing("email")} />
      </ListGroup>
      {me.role === "coach" ? (
        <>
          <ListGroup title="Athletes">
            <ListRow title="Profile fields" subtitle="What you ask every athlete" icon={ListChecks} onPress={onOpenProfile} />
          </ListGroup>
          <InviteCode />
        </>
      ) : (
        <CoachLinkSettings onOpenProfile={onOpenProfile} />
      )}
      <ListGroup>
        <ListRow
          title="Sign out"
          icon={LogOut}
          trailing={null}
          disabled={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
      </ListGroup>
      <Message>{signOut.error ? errorMessage(signOut.error) : null}</Message>
      <EditFieldSheet
        open={editing === "name"}
        title="Edit name"
        label="Full name"
        initialValue={me.fullName ?? ""}
        inputProps={{ autoComplete: "name", autoCapitalize: "words" }}
        onSave={saveName}
        onClose={() => setEditing(null)}
      />
      <EditFieldSheet
        open={editing === "email"}
        title="Change email"
        label="Email"
        initialValue={me.email ?? ""}
        inputProps={{ autoComplete: "email", autoCapitalize: "none", keyboardType: "email-address" }}
        onSave={saveEmail}
        onClose={() => setEditing(null)}
      />
    </Screen>
  );
}

function CoachLinkSettings({ onOpenProfile }: { onOpenProfile: () => void }) {
  const api = useApi();
  const home = useQuery({ queryKey: queryKeys.athleteHome, queryFn: api.athlete.home });
  const link = home.data?.link;
  if (!link) return null;
  return (
    <>
      <ProfileRow onPress={onOpenProfile} />
      {link.status === "active" ? <LinkedCoach link={link} /> : null}
    </>
  );
}

function LinkedCoach({ link }: { link: AthleteCoachLink }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const unlink = useMutation({
    mutationFn: () => api.updateLink(link.relationshipId, "unlink"),
    onSuccess: async () => {
      setConfirming(false);
      queryClient.removeQueries({ queryKey: queryKeys.allProfiles });
      await queryClient.invalidateQueries({ queryKey: ["athlete"] });
    },
  });
  return (
    <>
      <ListGroup title="Coaching">
        <ListRow title="Your coach" value={link.coachName} />
        <ListRow title="Unlink coach" icon={Unlink} tone="danger" trailing={null} onPress={() => setConfirming(true)} />
      </ListGroup>
      <ConfirmSheet
        destructive
        open={confirming}
        title="Unlink coach?"
        description={`You will no longer be linked to ${link.coachName}. Your coach will lose access to your active plan and progress.`}
        confirmLabel="Unlink coach"
        pending={unlink.isPending}
        error={unlink.error ? errorMessage(unlink.error) : null}
        onConfirm={() => unlink.mutate()}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
