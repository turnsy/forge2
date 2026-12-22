import { router, useLocalSearchParams } from "expo-router";
import { AthleteScreen } from "@/features/athletes/athlete-screen";
import { goBack } from "@/lib/go-back";

export default function Athlete() {
  const { athleteId } = useLocalSearchParams<{ athleteId: string }>();
  return (
    <AthleteScreen
      athleteId={athleteId}
      onBack={() => goBack("/coach/athletes")}
      onEditPlan={() => router.push({ pathname: "/coach/athletes/[athleteId]/edit-plan", params: { athleteId } })}
      onEditProfile={(name) =>
        router.push({ pathname: "/coach/athletes/[athleteId]/profile", params: { athleteId, name } })
      }
      onOpenHistory={(assignmentId) =>
        router.push({ pathname: "/coach/athletes/[athleteId]/history/[assignmentId]", params: { athleteId, assignmentId } })
      }
      onOpenMax={(exerciseId) =>
        router.push({ pathname: "/coach/athletes/[athleteId]/maxes/[exerciseId]", params: { athleteId, exerciseId } })
      }
    />
  );
}
