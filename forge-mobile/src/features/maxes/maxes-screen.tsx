import { Plus } from "lucide-react-native";
import { useState } from "react";
import { IconButton, Screen } from "@/components/ui";
import { MaxFormSheet, type MaxDraft } from "./max-form-sheet";
import { MaxList } from "./max-list";
import { useMaxes } from "./use-maxes";

export const NEW_MAX: MaxDraft = { exercise: null, value: null, unit: "kg" };

export function MaxesScreen({ onOpen }: { onOpen: (exerciseId: string) => void }) {
  const { refetch } = useMaxes(null);
  const [draft, setDraft] = useState<MaxDraft | null>(null);
  return (
    <Screen
      title="Maxes"
      onRefresh={refetch}
      actions={<IconButton icon={Plus} label="Add max" onPress={() => setDraft(NEW_MAX)} />}
    >
      <MaxList athleteId={null} onOpen={onOpen} onAdd={() => setDraft(NEW_MAX)} />
      <MaxFormSheet athleteId={null} draft={draft} onClose={() => setDraft(null)} />
    </Screen>
  );
}
