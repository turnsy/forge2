import { createForgeApi } from "@forge/core/api/client";
import { createClient } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { AppState, Platform } from "react-native";
import { createMockAssistant } from "@/features/assistant/mock-assistant";
import type { AuthService, Services } from "../services/types";
import type { LiveConfig } from "./config";
import { createChunkedStorage } from "./session-storage";

export function createLiveServices(config: LiveConfig): Services {
  const supabase = createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      // The web preview keeps Supabase's own localStorage; devices use the keychain.
      storage: Platform.OS === "web" ? undefined : createChunkedStorage(SecureStore),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  });

  // Timers pause in the background, so refresh the token only while the app is open.
  if (Platform.OS !== "web") {
    AppState.addEventListener("change", (state) => {
      if (state === "active") void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    });
  }

  const redirectTo = Linking.createURL("auth/callback");

  const auth: AuthService = {
    async currentUserId() {
      const { data } = await supabase.auth.getSession();
      return data.session?.user.id ?? null;
    },
    onChange(listener) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        // The first read is currentUserId's job.
        if (event !== "INITIAL_SESSION") listener(session?.user.id ?? null);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(input) {
      const { error } = await supabase.auth.signInWithPassword(input);
      if (error) throw error;
    },
    async signUp({ email, password, fullName, role }) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { role, full_name: fullName }, emailRedirectTo: redirectTo },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    async signInWithGoogle() {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== "success") return false;
      const { queryParams } = Linking.parse(result.url);
      if (typeof queryParams?.code !== "string") {
        throw new Error("Google sign-in didn’t finish. Try again.");
      }
      const exchange = await supabase.auth.exchangeCodeForSession(queryParams.code);
      if (exchange.error) throw exchange.error;
      return true;
    },
    async updateEmail(email) {
      const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: redirectTo });
      if (error) throw error;
    },
    async signOut() {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
    },
  };

  return {
    auth,
    api: createForgeApi({
      baseUrl: config.apiUrl,
      getAccessToken: async () => {
        const { data } = await supabase.auth.getSession();
        return data.session?.access_token ?? null;
      },
    }),
    // The assistant is scripted everywhere until it is connected to the real agent.
    assistant: createMockAssistant(),
  };
}
