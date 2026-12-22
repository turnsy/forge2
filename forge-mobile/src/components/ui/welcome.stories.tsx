import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { Button } from "./button";
import { TextField } from "./text-field";
import { Welcome, WelcomeScreen } from "./welcome";

const meta = {
  title: "Patterns/Welcome",
  component: Welcome,
  args: { title: "Welcome to Forge" },
} satisfies Meta<typeof Welcome>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Greeting: Story = {};

export const WithSubtitle: Story = {
  args: { title: "How will you use Forge?", subtitle: "This can’t be changed later." },
};

export const Page: Story = {
  render: (args) => (
    <View style={{ height: 560, marginHorizontal: -16 }}>
      <WelcomeScreen {...args}>
        <TextField label="Email" />
        <Button label="Continue" onPress={() => {}} />
      </WelcomeScreen>
    </View>
  ),
};
