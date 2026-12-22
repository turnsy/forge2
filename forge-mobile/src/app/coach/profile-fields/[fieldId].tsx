import { useLocalSearchParams } from "expo-router";
import { FieldEditorScreen } from "@/features/profile/field-editor-screen";
import { goBack } from "@/lib/go-back";

export default function EditProfileField() {
  const { fieldId } = useLocalSearchParams<{ fieldId: string }>();
  return <FieldEditorScreen fieldId={fieldId} onClose={() => goBack("/coach/profile-fields")} />;
}
