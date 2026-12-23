import { useLocalSearchParams } from "expo-router";
import { ProfileScreen } from "@/features/profile/profile-screen";
import { goBack } from "@/lib/go-back";

export default function AthleteProfile() {
  const { athleteId, name = "Athlete" } = useLocalSearchParams<{ athleteId: string; name?: string }>();
  return <ProfileScreen athleteId={athleteId} name={name} onBack={() => goBack("/coach/athletes")} />;
}
