import { errorMessage } from "@forge/core/api/errors";
import type { UserRole } from "@forge/core/auth/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Message, SegmentedControl, WelcomeScreen } from "@/components/ui";
import { useServices } from "@/lib/services/context";
import { ThemeProvider } from "@/theme/theme";
import { ROLE_OPTIONS } from "./roles";

/** The last step for people who signed up with Google. */
export function ChooseRoleScreen() {
  const { api, auth } = useServices();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<UserRole>("athlete");
  const choose = useMutation({
    mutationFn: () => api.selectRole(role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });
  return (
    <ThemeProvider role={role}>
      <WelcomeScreen title="How will you use Forge?" subtitle="This can’t be changed later.">
        <SegmentedControl label="I am" options={ROLE_OPTIONS} value={role} onChange={setRole} />
        <Message>{choose.error ? errorMessage(choose.error) : null}</Message>
        <Button
          label={role === "coach" ? "Continue as a coach" : "Continue as an athlete"}
          loading={choose.isPending}
          onPress={() => choose.mutate()}
        />
        <Button label="Sign out" variant="ghost" onPress={() => void auth.signOut()} />
      </WelcomeScreen>
    </ThemeProvider>
  );
}
