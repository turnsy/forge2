import { InvitesScreen } from "@/features/athletes/invites-screen";
import { goBack } from "@/lib/go-back";

export default function Invites() {
  return <InvitesScreen onBack={() => goBack("/coach/athletes")} />;
}
