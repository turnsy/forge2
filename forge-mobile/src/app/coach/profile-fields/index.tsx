import { router } from "expo-router";
import { ProfileFieldsScreen } from "@/features/profile/fields-screen";
import { goBack } from "@/lib/go-back";

export default function ProfileFields() {
  return (
    <ProfileFieldsScreen
      onOpen={(fieldId) => router.push({ pathname: "/coach/profile-fields/[fieldId]", params: { fieldId } })}
      onAdd={() => router.push("/coach/profile-fields/new")}
      onBack={() => goBack("/coach/settings")}
    />
  );
}
