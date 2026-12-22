import { errorMessage } from "@forge/core/api/errors";
import { canContinueLogin, canContinueSignup } from "@forge/core/auth/form-validation";
import type { UserRole } from "@forge/core/auth/types";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { Button, Card, ForgeLogo, Message, Screen, SegmentedControl, Text, TextField } from "@/components/ui";
import { useServices } from "@/lib/services/context";
import { ThemeProvider, makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { ROLE_OPTIONS } from "./roles";

type Mode = "signIn" | "signUp";

export function SignInScreen() {
  const styles = useStyles();
  const { auth } = useServices();
  const [mode, setMode] = useState<Mode>("signIn");
  const [role, setRole] = useState<UserRole>("athlete");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const signingUp = mode === "signUp";

  const submit = useMutation({
    mutationFn: async () => {
      if (!signingUp) return auth.signIn({ email: email.trim(), password });
      const { needsConfirmation } = await auth.signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      if (needsConfirmation) {
        setMode("signIn");
        setNotice("Check your email to confirm your account, then sign in.");
      }
    },
  });
  const google = useMutation({ mutationFn: () => auth.signInWithGoogle() });
  const error = submit.error ?? google.error;
  const ready = signingUp ? canContinueSignup(fullName, email, password) : canContinueLogin(email, password);

  function switchTo(next: Mode) {
    setMode(next);
    setNotice(null);
    submit.reset();
    google.reset();
  }

  const form = (
    <>
      {signingUp ? (
        <>
          <SegmentedControl label="I am" options={ROLE_OPTIONS} value={role} onChange={setRole} />
          <TextField
            label="Full name"
            autoComplete="name"
            textContentType="name"
            value={fullName}
            onChangeText={setFullName}
          />
        </>
      ) : null}
      <TextField
        label="Email"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete={signingUp ? "new-password" : "current-password"}
        textContentType={signingUp ? "newPassword" : "password"}
        hint={signingUp ? "At least 8 characters" : undefined}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => {
          if (ready) submit.mutate();
        }}
      />
      <Message>{error ? errorMessage(error) : null}</Message>
      <View style={styles.actions}>
        <Button
          label={signingUp ? "Create account" : "Sign in"}
          disabled={!ready}
          loading={submit.isPending}
          onPress={() => submit.mutate()}
        />
        <Button
          label="Continue with Google"
          variant="secondary"
          loading={google.isPending}
          onPress={() => google.mutate()}
        />
        <Button
          label={signingUp ? "I already have an account" : "Create an account"}
          variant="ghost"
          onPress={() => switchTo(signingUp ? "signIn" : "signUp")}
        />
      </View>
    </>
  );

  return (
    // The accent previews the side of the app being signed up for.
    <ThemeProvider role={signingUp ? role : "neutral"}>
      <Screen title={signingUp ? "Create your account" : "Welcome to Forge"}>
        <Message tone="success">{notice}</Message>
        {form}
        {auth.demoSignIn ? <DemoAccounts onPick={(picked) => void auth.demoSignIn?.(picked)} /> : null}
        <View style={styles.logo}>
          <ForgeLogo size={24} />
        </View>
      </Screen>
    </ThemeProvider>
  );
}

function DemoAccounts({ onPick }: { onPick: (role: UserRole) => void }) {
  const styles = useStyles();
  return (
    <Card>
      <Text variant="heading">Look around first</Text>
      <Text variant="label" tone="muted">
        This build isn’t connected to a server. Try a sample account; changes reset when you reopen the app.
      </Text>
      <View style={styles.demo}>
        <Button label="Demo athlete" size="sm" variant="secondary" style={styles.half} onPress={() => onPick("athlete")} />
        <Button label="Demo coach" size="sm" variant="secondary" style={styles.half} onPress={() => onPick("coach")} />
      </View>
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  actions: { gap: space.sm },
  demo: { flexDirection: "row", gap: space.sm },
  half: { flex: 1 },
  logo: { alignItems: "center", paddingTop: space.lg },
}));
