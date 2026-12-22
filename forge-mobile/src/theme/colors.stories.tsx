import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { ForgeLogo, ForgeMark, ForgeWorking, Text } from "@/components/ui";
import { useTheme } from "./theme";
import { radius } from "./tokens";

function Palette() {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 12 }}>
      {Object.entries(colors).map(([name, value]) => (
        <View key={name} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: value,
            }}
          />
          <View>
            <Text variant="label">{name}</Text>
            <Text variant="caption" tone="muted">
              {value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const meta = { title: "Foundations/Colors", component: Palette } satisfies Meta<typeof Palette>;

export default meta;

export const Colors: StoryObj<typeof meta> = {};
export const Logo: StoryObj<typeof meta> = { render: () => (
    <View style={{ alignItems: "flex-start", gap: 32 }}>
      <ForgeLogo height={48} />
      <ForgeMark size={48} />
      <ForgeWorking size={48} />
    </View>
  ) };
