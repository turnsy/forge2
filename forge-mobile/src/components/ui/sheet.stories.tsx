import type { Meta, StoryObj } from "@storybook/react-native";
import { Copy, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { ActionSheet } from "./action-sheet";
import { Button } from "./button";
import { ConfirmSheet } from "./confirm-sheet";
import { Sheet } from "./sheet";
import { TextField } from "./text-field";

type Kind = "form" | "actions" | "confirm";

function Sheets() {
  const [open, setOpen] = useState<Kind | null>(null);
  const close = () => setOpen(null);
  return (
    <View style={{ gap: 12 }}>
      <Button label="Form" variant="secondary" onPress={() => setOpen("form")} />
      <Button label="Actions, then confirm" variant="secondary" onPress={() => setOpen("actions")} />
      <Sheet
        open={open === "form"}
        title="Edit name"
        onClose={close}
        footer={<Button label="Save" onPress={close} />}
      >
        <TextField label="Full name" defaultValue="Maya Chen" />
      </Sheet>
      <ActionSheet
        open={open === "actions"}
        title="Set 1"
        onClose={close}
        actions={[
          { label: "Copy to all sets", icon: Copy, onPress: () => {} },
          { label: "Delete set", icon: Trash2, destructive: true, onPress: () => setOpen("confirm") },
        ]}
      />
      <ConfirmSheet
        destructive
        open={open === "confirm"}
        title="Delete set?"
        description="This can’t be undone."
        confirmLabel="Delete set"
        onConfirm={close}
        onClose={close}
      />
    </View>
  );
}

const meta = { title: "Patterns/Sheets", component: Sheets } satisfies Meta<typeof Sheets>;

export default meta;

export const Open: StoryObj<typeof meta> = {};
