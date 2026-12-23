import type { Meta, StoryObj } from "@storybook/react-native";
import { Plus, Trash2 } from "lucide-react-native";
import { View } from "react-native";
import { IconButton } from "./icon-button";

const meta = {
  title: "Primitives/Icon button",
  component: IconButton,
  args: { icon: Plus, label: "Add", onPress: () => {} },
} satisfies Meta<typeof IconButton>;

export default meta;

export const Variants: StoryObj<typeof meta> = {
  render: (args) => (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <IconButton {...args} />
      <IconButton {...args} filled />
      <IconButton {...args} icon={Trash2} tone="danger" />
      <IconButton {...args} disabled />
    </View>
  ),
};
