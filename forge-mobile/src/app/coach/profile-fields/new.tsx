import { FieldEditorScreen } from "@/features/profile/field-editor-screen";
import { goBack } from "@/lib/go-back";

export default function NewProfileField() {
  return <FieldEditorScreen fieldId={null} onClose={() => goBack("/coach/profile-fields")} />;
}
