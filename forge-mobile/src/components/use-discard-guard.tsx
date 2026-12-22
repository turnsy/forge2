import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { BackHandler, Platform } from "react-native";
import { ConfirmSheet } from "@/components/ui";

/**
 * Asks before leaving a screen with unsaved changes. The route also has to turn
 * off swiping back, which can't be interrupted.
 */
export function useDiscardGuard({
  dirty,
  busy,
  description,
  onLeave,
}: {
  dirty: boolean;
  /** Stays on the screen while a save is running. */
  busy: boolean;
  description: string;
  onLeave: () => void;
}): { leave: () => void; confirmation: ReactNode } {
  const [discarding, setDiscarding] = useState(false);

  function leave() {
    if (busy) return;
    if (dirty) setDiscarding(true);
    else onLeave();
  }

  const onHardwareBack = useEffectEvent(() => {
    leave();
    return true;
  });
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => onHardwareBack());
    return () => subscription.remove();
  }, []);

  return {
    leave,
    confirmation: (
      <ConfirmSheet
        destructive
        open={discarding}
        title="Discard changes?"
        description={description}
        confirmLabel="Discard changes"
        onConfirm={onLeave}
        onClose={() => setDiscarding(false)}
      />
    ),
  };
}
