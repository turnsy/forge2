import { router } from "expo-router";
import { InvitesScreen } from "@/features/athletes/invites-screen";
import { goBack } from "@/lib/go-back";

export default function Invites() {
  return (
    <InvitesScreen
      onBack={() => goBack("/coach/athletes")}
      onOpenProfile={(athleteId, name) =>
        router.push({ pathname: "/coach/athletes/[athleteId]/profile", params: { athleteId, name } })
      }
    />
  );
}
