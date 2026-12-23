import { useLocalSearchParams } from "expo-router";
import { MaxHistoryScreen } from "@/features/maxes/max-history-screen";
import { goBack } from "@/lib/go-back";

export default function AthleteMaxHistory() {
  const { athleteId, exerciseId } = useLocalSearchParams<{ athleteId: string; exerciseId: string }>();
  return (
    <MaxHistoryScreen athleteId={athleteId} exerciseId={exerciseId} onBack={() => goBack("/coach/athletes")} />
  );
}
