import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Card } from "./card";
import { ProgressBar } from "./progress-bar";
import { Text } from "./text";

const meta = { title: "Primitives/Display", component: Badge, args: { label: "Current" } } satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Badges: Story = {
  render: (args) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Badge {...args} />
      <Badge {...args} label="Superset" tone="accent" />
      <Badge {...args} tone="success" />
      <Badge {...args} label="Invalidated" tone="warning" />
    </View>
  ),
};

export const Avatars: Story = {
  render: () => (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Avatar name="Maya Chen" />
      <Avatar name="Sam" size={56} />
    </View>
  ),
};

export const Cards: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      <Card>
        <Text variant="heading">Back Squat</Text>
        <ProgressBar percent={40} label="Sets logged" />
      </Card>
      <Card tone="success">
        <Text variant="heading">Finished</Text>
        <ProgressBar percent={100} label="Sets logged" />
      </Card>
    </View>
  ),
};
