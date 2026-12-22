import { router } from "expo-router";
import { TodayScreen } from "@/features/workout/today-screen";

export default function Today() {
  return <TodayScreen onOpenProfile={() => router.push("/athlete/profile")} />;
}
