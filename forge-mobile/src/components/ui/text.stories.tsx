import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { typeScale } from "@/theme/tokens";
import { Text, type TextProps } from "./text";

const meta = { title: "Foundations/Type", component: Text } satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scale: Story = {
  render: () => (
    <View style={{ gap: 16 }}>
      {(Object.keys(typeScale) as (keyof typeof typeScale)[]).map((variant) => (
        <Text key={variant} variant={variant}>
          {variant} 5 × 72.5 kg
        </Text>
      ))}
    </View>
  ),
};

const tones: NonNullable<TextProps["tone"]>[] = ["text", "muted", "faint", "accent", "success", "warning", "danger"];

export const Tones: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      {tones.map((tone) => (
        <Text key={tone} tone={tone}>
          {tone}
        </Text>
      ))}
    </View>
  ),
};
