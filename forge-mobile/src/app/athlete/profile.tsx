import { ProfileScreen } from "@/features/profile/profile-screen";
import { goBack } from "@/lib/go-back";
import { useMe } from "@/lib/services/session";

export default function Profile() {
  return <ProfileScreen athleteId={useMe().id} onBack={() => goBack("/athlete")} />;
}
