import type { Field } from "@forge/core/metadata/domain";
import { ListChecks, Plus } from "lucide-react-native";
import { Button, EmptyState, IconButton, ListGroup, ListRow, QueryView, Screen } from "@/components/ui";
import { TYPE_LABELS } from "./definition";
import { useProfileFields } from "./use-profile";

/** The questions a coach asks every athlete. */
export function ProfileFieldsScreen({
  onOpen,
  onAdd,
  onBack,
}: {
  onOpen: (fieldId: string) => void;
  onAdd: () => void;
  onBack: () => void;
}) {
  const fields = useProfileFields();
  const row = (field: Field) => (
    <ListRow
      key={field.id}
      title={field.label}
      subtitle={field.required ? `${TYPE_LABELS[field.type]} · Required` : TYPE_LABELS[field.type]}
      onPress={() => onOpen(field.id)}
    />
  );
  return (
    <Screen
      title="Profile fields"
      subtitle="What you want to know about every athlete. You can both answer, and gaps never hold up linking or plans."
      onBack={onBack}
      onRefresh={() => fields.refetch()}
      actions={<IconButton icon={Plus} label="Add field" onPress={onAdd} />}
    >
      <QueryView
        query={fields}
        isEmpty={(all) => all.length === 0}
        empty={
          <EmptyState
            icon={ListChecks}
            title="No fields yet"
            description="Ask about sport, equipment, injuries or anything else you plan around."
            action={<Button label="Add field" size="sm" onPress={onAdd} />}
          />
        }
      >
        {(all) => (
          <>
            <ListGroup>{all.filter((field) => !field.archived).map(row)}</ListGroup>
            <ListGroup title="Archived">{all.filter((field) => field.archived).map(row)}</ListGroup>
          </>
        )}
      </QueryView>
    </Screen>
  );
}
