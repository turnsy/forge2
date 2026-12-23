import { UserPen } from "lucide-react-native";
import { ListGroup, ListRow } from "@/components/ui";
import { useMe } from "@/lib/services/session";
import { useProfile } from "./use-profile";
import { missingLabel } from "./values";

/** The way to an athlete's own answers. Only useful once there is a coach asking. */
export function ProfileRow({ onPress }: { onPress: () => void }) {
  const missing = useProfile(useMe().id).data?.missing.length ?? 0;
  return (
    <ListGroup>
      <ListRow
        title="Your profile"
        subtitle={missing > 0 ? missingLabel(missing) : "What your coach knows about you"}
        icon={UserPen}
        onPress={onPress}
      />
    </ListGroup>
  );
}
