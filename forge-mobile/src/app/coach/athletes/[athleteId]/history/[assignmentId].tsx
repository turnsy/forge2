import { useLocalSearchParams } from "expo-router";
import { AthleteHistoryScreen } from "@/features/athletes/athlete-plan-screens";
import { goBack } from "@/lib/go-back";

export default function AthleteHistory() {
  const { athleteId, assignmentId } = useLocalSearchParams<{ athleteId: string; assignmentId: string }>();
  return (
    <AthleteHistoryScreen
      athleteId={athleteId}
      assignmentId={assignmentId}
      onBack={() => goBack("/coach/athletes")}
    />
  );
}
