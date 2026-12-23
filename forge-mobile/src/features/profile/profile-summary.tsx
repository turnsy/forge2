import { Pencil } from "lucide-react-native";
import { Badge, ListGroup, ListRow, QueryView } from "@/components/ui";
import { useProfile } from "./use-profile";
import { displayValue } from "./values";

/** Longer answers go under the question instead of beside it. */
const FITS_BESIDE = 22;

/** A coach's view of an athlete's answers. */
export function ProfileSummary({ athleteId, onEdit }: { athleteId: string; onEdit: () => void }) {
  const profile = useProfile(athleteId);
  return (
    <QueryView query={profile} isEmpty={({ fields }) => fields.length === 0} empty={null}>
      {({ fields, values, missing }) => (
        <ListGroup title="Profile">
          {fields.map((field) => {
            const value = displayValue(field, values.find((answer) => answer.field_id === field.id)?.value);
            const isMissing = missing.some((other) => other.id === field.id);
            const beside = value !== null && value.length <= FITS_BESIDE;
            return (
              <ListRow
                key={field.id}
                title={field.label}
                value={beside ? value : undefined}
                subtitle={beside || isMissing ? undefined : (value ?? "Not answered")}
                trailing={isMissing ? <Badge label="Missing" tone="warning" /> : undefined}
              />
            );
          })}
          <ListRow title="Edit profile" icon={Pencil} onPress={onEdit} />
        </ListGroup>
      )}
    </QueryView>
  );
}
