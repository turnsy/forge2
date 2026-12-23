import { router } from "expo-router";
import { SettingsScreen } from "@/features/account/settings-screen";
import { goBack } from "@/lib/go-back";

export default function Settings() {
  return <SettingsScreen onBack={() => goBack("/coach")} onOpenProfile={() => router.push("/coach/profile-fields")} />;
}
