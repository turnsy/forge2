import type { LucideIcon } from "lucide-react-native";
import { useRef } from "react";
import { ListGroup, ListRow } from "./list";
import { Sheet } from "./sheet";

export type SheetAction = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
};

/** A menu of actions. The chosen one runs after the sheet has closed. */
export function ActionSheet({
  open,
  title,
  actions,
  onClose,
}: {
  open: boolean;
  title: string;
  actions: readonly SheetAction[];
  onClose: () => void;
}) {
  const chosen = useRef<(() => void) | null>(null);
  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      onClosed={() => {
        const run = chosen.current;
        chosen.current = null;
        run?.();
      }}
    >
      <ListGroup>
        {actions.map((action) => (
          <ListRow
            key={action.label}
            title={action.label}
            icon={action.icon}
            tone={action.destructive ? "danger" : "text"}
            disabled={action.disabled}
            trailing={null}
            onPress={() => {
              chosen.current = action.onPress;
              onClose();
            }}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}
