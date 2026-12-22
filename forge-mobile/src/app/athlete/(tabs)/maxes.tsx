import { router } from "expo-router";
import { MaxesScreen } from "@/features/maxes/maxes-screen";

export default function Maxes() {
  return (
    <MaxesScreen
      onOpen={(exerciseId) => router.push({ pathname: "/athlete/maxes/[exerciseId]", params: { exerciseId } })}
    />
  );
}
