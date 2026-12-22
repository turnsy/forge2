import { Search, X } from "lucide-react-native";
import { TextInput, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { NO_FOCUS_RING, fonts, radius, space } from "@/theme/tokens";
import { IconButton } from "./icon-button";

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  return (
    <View style={styles.wrap}>
      <Search size={18} color={colors.faint} />
      <TextInput
        accessibilityLabel={placeholder}
        role="searchbox"
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        selectionColor={colors.accent}
        keyboardAppearance={scheme}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="search"
        value={value}
        onChangeText={onChange}
        style={styles.input}
      />
      {value ? <IconButton icon={X} label="Clear search" tone="muted" onPress={() => onChange("")} /> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    height: 46,
    paddingLeft: space.md + 2,
    borderRadius: radius.md,
    backgroundColor: colors.raised,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
    ...NO_FOCUS_RING,
  },
}));
