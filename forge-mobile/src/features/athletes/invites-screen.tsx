import type { LinkAction } from "@forge/core/api/contract";
import { errorMessage } from "@forge/core/api/errors";
import { formatDate } from "@forge/core/format/date";
import type { PendingInvite } from "@forge/core/links/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MailOpen, UserPen } from "lucide-react-native";
import { View } from "react-native";
import { Avatar, Button, Card, EmptyState, Message, QueryView, Screen, Text } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { useProfile } from "../profile/use-profile";

type OpenProfile = (athleteId: string, athleteName: string) => void;

export function InvitesScreen({ onBack, onOpenProfile }: { onBack: () => void; onOpenProfile: OpenProfile }) {
  const api = useApi();
  const invites = useQuery({ queryKey: queryKeys.invites, queryFn: api.coach.invites });
  return (
    <Screen title="Link requests" onBack={onBack} onRefresh={() => invites.refetch()}>
      <QueryView
        query={invites}
        isEmpty={(items) => items.length === 0}
        empty={
          <EmptyState
            icon={MailOpen}
            title="No pending requests"
            description="Athletes who enter your invite code will appear here."
          />
        }
      >
        {(items) => items.map((invite) => <InviteCard key={invite.relationshipId} invite={invite} onOpenProfile={onOpenProfile} />)}
      </QueryView>
    </Screen>
  );
}

function InviteCard({ invite, onOpenProfile }: { invite: PendingInvite; onOpenProfile: OpenProfile }) {
  const styles = useStyles();
  const api = useApi();
  const queryClient = useQueryClient();
  const respond = useMutation({
    mutationFn: (action: Extract<LinkAction, "accept" | "reject">) => api.updateLink(invite.relationshipId, action),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.invites }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allAthletes }),
      ]),
  });
  const pending = (action: string) => respond.isPending && respond.variables === action;
  return (
    <Card>
      <View style={styles.person}>
        <Avatar name={invite.athleteName} />
        <View style={styles.name}>
          <Text variant="label">{invite.athleteName}</Text>
          <Text variant="caption" tone="muted">
            {invite.athleteEmail} · {formatDate(invite.requestedAt)}
          </Text>
        </View>
      </View>
      <InviteProfile athleteId={invite.athleteId} onOpen={() => onOpenProfile(invite.athleteId, invite.athleteName)} />
      <Message>{respond.error ? errorMessage(respond.error) : null}</Message>
      <View style={styles.actions}>
        <Button
          label="Decline"
          accessibilityLabel={`Decline ${invite.athleteName}`}
          variant="secondary"
          size="sm"
          style={styles.action}
          disabled={respond.isPending}
          loading={pending("reject")}
          onPress={() => respond.mutate("reject")}
        />
        <Button
          label="Accept"
          accessibilityLabel={`Accept ${invite.athleteName}`}
          size="sm"
          style={styles.action}
          disabled={respond.isPending}
          loading={pending("accept")}
          onPress={() => respond.mutate("accept")}
        />
      </View>
    </Card>
  );
}

/** Answers can be read or filled in before accepting, but never hold it up. */
function InviteProfile({ athleteId, onOpen }: { athleteId: string; onOpen: () => void }) {
  const profile = useProfile(athleteId).data;
  if (!profile || profile.fields.length === 0) return null;
  return (
    <Button
      label={profile.missing.length > 0 ? `Review profile · ${profile.missing.length} missing` : "Review profile"}
      icon={UserPen}
      variant="ghost"
      size="sm"
      onPress={onOpen}
    />
  );
}

const useStyles = makeStyles(() => ({
  person: { flexDirection: "row", alignItems: "center", gap: space.md },
  name: { flex: 1, minWidth: 0 },
  actions: { flexDirection: "row", gap: space.sm },
  action: { flex: 1 },
}));
