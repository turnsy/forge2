import type { Meta, StoryObj } from "@storybook/react-native";
import { Users } from "lucide-react-native";
import { View } from "react-native";
import { Button } from "./button";
import { Message } from "./message";
import { EmptyState, ErrorState, LoadingState } from "./state-view";
import { useToast } from "./toast";

const meta = {
  title: "Patterns/Feedback",
  component: Message,
  args: { children: "Could not save max." },
} satisfies Meta<typeof Message>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Messages: Story = {
  render: (args) => (
    <View style={{ gap: 12 }}>
      <Message {...args} />
      <Message {...args} tone="warning">
        Choose an exercise for every entry before saving.
      </Message>
      <Message {...args} tone="success">
        Check your email to confirm your account.
      </Message>
      <Message {...args} tone="neutral">
        This day has been trained, so it can’t be changed.
      </Message>
    </View>
  ),
};

export const Empty: Story = {
  render: () => (
    <EmptyState
      icon={Users}
      title="No athletes yet"
      description="Share your invite code and they’ll appear here once they link."
      action={<Button label="Invite athlete" size="sm" onPress={() => {}} />}
    />
  ),
};
export const Loading: Story = { render: () => <LoadingState /> };
export const Failed: Story = {
  render: () => <ErrorState message="Can’t reach Forge. Check your connection and try again." onRetry={() => {}} />,
};

function ToastDemo() {
  const toast = useToast();
  return <Button label="Show toast" onPress={() => toast("Plan saved")} />;
}
export const Toast: Story = { render: () => <ToastDemo /> };
