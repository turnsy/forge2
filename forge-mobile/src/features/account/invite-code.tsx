import * as Clipboard from "expo-clipboard";
import { Copy } from "lucide-react-native";
import { Button, Card, Message, Text, useToast } from "@/components/ui";
import { useMe } from "@/lib/services/session";

/** The code athletes enter to link with this coach. */
export function InviteCode() {
  const { inviteCode } = useMe();
  const toast = useToast();
  if (!inviteCode) {
    return <Message>Your invite code is not available yet. Try signing out and back in.</Message>;
  }
  return (
    <Card>
      <Text variant="caption" tone="muted">
        Share this code with an athlete so they can link to you.
      </Text>
      <Text variant="title" selectable numeric>
        {inviteCode}
      </Text>
      <Button
        label="Copy invite code"
        icon={Copy}
        variant="secondary"
        onPress={() => void Clipboard.setStringAsync(inviteCode).then(() => toast("Invite code copied"))}
      />
    </Card>
  );
}
