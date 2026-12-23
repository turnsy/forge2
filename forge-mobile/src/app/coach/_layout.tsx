import { Stack } from "expo-router";
import { AssistantProvider } from "@/features/assistant/assistant-store";

export const unstable_settings = { anchor: "(tabs)" };

// Swiping back would skip the editor's warning about unsaved changes.
const EDITOR = { gestureEnabled: false } as const;

export default function CoachLayout() {
  return (
    <AssistantProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="draft" options={EDITOR} />
        <Stack.Screen name="plans/new" options={EDITOR} />
        <Stack.Screen name="plans/[planId]/edit" options={EDITOR} />
        <Stack.Screen name="athletes/[athleteId]/edit-plan" options={EDITOR} />
        <Stack.Screen name="athletes/[athleteId]/profile" options={EDITOR} />
        <Stack.Screen name="profile-fields/new" options={EDITOR} />
        <Stack.Screen name="profile-fields/[fieldId]" options={EDITOR} />
      </Stack>
    </AssistantProvider>
  );
}
