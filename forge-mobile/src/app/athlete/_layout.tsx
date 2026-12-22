import { Stack } from "expo-router";

export const unstable_settings = { anchor: "(tabs)" };

export default function AthleteLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Swiping back would skip the warning about unsaved changes. */}
      <Stack.Screen name="profile" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
