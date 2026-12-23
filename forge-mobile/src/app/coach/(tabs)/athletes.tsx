import { router } from "expo-router";
import { AthletesScreen } from "@/features/athletes/athletes-screen";

export default function Athletes() {
  return (
    <AthletesScreen
      onOpen={(athleteId) => router.push({ pathname: "/coach/athletes/[athleteId]", params: { athleteId } })}
      onOpenInvites={() => router.push("/coach/invites")}
    />
  );
}
