import { useLocalSearchParams } from "expo-router";
import { MaxHistoryScreen } from "@/features/maxes/max-history-screen";
import { goBack } from "@/lib/go-back";

export default function MaxHistory() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  return <MaxHistoryScreen athleteId={null} exerciseId={exerciseId} onBack={() => goBack("/athlete/maxes")} />;
}
