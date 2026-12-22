import { router } from "expo-router";
import { SettingsScreen } from "@/features/account/settings-screen";
import { goBack } from "@/lib/go-back";

export default function Settings() {
  return <SettingsScreen onBack={() => goBack("/athlete")} onOpenProfile={() => router.push("/athlete/profile")} />;
}
