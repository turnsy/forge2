import type { Meta, StoryObj } from "@storybook/react-native";
import { ClipboardList, Dumbbell, History, SquarePen, Users } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Avatar } from "./avatar";
import { Card } from "./card";
import { ForgeMark } from "./logo";
import { IconButton } from "./icon-button";
import { TabPicker } from "./tab-picker";
import { Text } from "./text";
import { TopBar } from "./top-bar";

const meta: Meta = { title: "Primitives/Glass" };
export default meta;

type Story = StoryObj;

const TABS = [
  { name: "assistant", title: "Assistant", icon: ForgeMark },
  { name: "athletes", title: "Athletes", icon: Users },
  { name: "plans", title: "Plans", icon: ClipboardList },
  { name: "exercises", title: "Exercises", icon: Dumbbell },
];

function Picker() {
  const [index, setIndex] = useState(0);
  return (
    <View style={{ justifyContent: "flex-end" }}>
      <Card>
        <Text variant="title">Back Squat</Text>
        <Text>Glass only sits on controls that float over content like this.</Text>
        <Text tone="muted">3 sets of 5 × 75%</Text>
      </Card>
      <View style={{ marginTop: -40, paddingHorizontal: 8 }}>
        <TabPicker items={TABS} index={index} onSelect={setIndex} />
      </View>
    </View>
  );
}

export const TabPickerStory: Story = { name: "Tab picker", render: () => <Picker /> };

export const TopBarStory: Story = {
  name: "Top bar",
  render: () => (
    <View style={{ height: 200 }}>
      <TopBar
        leading={
          <View style={{ padding: 5 }}>
            <Avatar name="Sam Rivera" size={34} />
          </View>
        }
        title="A 4-week strength block with a long name"
        actions={
          <>
            <IconButton icon={History} label="Chat history" onPress={() => {}} />
            <IconButton icon={SquarePen} label="New chat" onPress={() => {}} />
          </>
        }
      />
    </View>
  ),
};
