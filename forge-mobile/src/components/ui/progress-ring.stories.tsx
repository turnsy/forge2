import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { ProgressRing } from "./progress-ring";

const meta: Meta = { title: "Primitives/Progress ring" };
export default meta;

export const Values: StoryObj = {
  render: () => (
    <View style={{ flexDirection: "row", gap: 16 }}>
      {[0, 17, 50, 100].map((percent) => (
        <ProgressRing key={percent} percent={percent} />
      ))}
    </View>
  ),
};
