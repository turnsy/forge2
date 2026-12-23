import { router } from "expo-router";
import { AssistantScreen } from "@/features/assistant/assistant-screen";

export default function Assistant() {
  return (
    <AssistantScreen
      onOpenPlan={() => router.push("/coach/draft")}
      onOpenProfile={(athlete) =>
        athlete
          ? router.push({
              pathname: "/coach/athletes/[athleteId]/profile",
              params: { athleteId: athlete.id, name: athlete.name },
            })
          : router.push("/coach/profile-fields")
      }
    />
  );
}
