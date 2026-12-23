import type { Meta, StoryObj } from "@storybook/react-native";
import { Plus } from "lucide-react-native";
import { View } from "react-native";
import { Button } from "./button";

const meta = {
  title: "Primitives/Button",
  component: Button,
  args: { label: "Save plan", onPress: () => {} },
  argTypes: {
    variant: { control: "select", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "select", options: ["md", "sm"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <View style={{ gap: 12 }}>
      <Button {...args} />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="danger" label="Delete plan" />
      <Button {...args} icon={Plus} size="sm" variant="secondary" label="Add set" />
    </View>
  ),
};

export const States: Story = {
  render: (args) => (
    <View style={{ gap: 12 }}>
      <Button {...args} loading />
      <Button {...args} disabled />
    </View>
  ),
};
