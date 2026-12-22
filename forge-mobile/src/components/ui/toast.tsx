import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

const ToastContext = createContext<(message: string) => void>(() => {});

/** Confirms something that finished. Problems belong in a `Message` instead. */
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const show = useCallback((message: string) => setToast({ id: Date.now(), message }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? <Toast message={toast.message} /> : null}
    </ToastContext.Provider>
  );
}

export function Toast({ message }: { message: string }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.anchor, { top: insets.top + space.sm }]}>
      <View role="status" aria-live="polite" style={styles.toast}>
        <Text variant="label" style={styles.text}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  anchor: { position: "absolute", left: space.lg, right: space.lg, alignItems: "center" },
  toast: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.full,
    backgroundColor: colors.text,
  },
  text: { color: colors.background },
}));
