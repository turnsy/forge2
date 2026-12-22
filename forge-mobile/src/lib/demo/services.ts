import { createMockAssistant } from "@/features/assistant/mock-assistant";
import type { AuthService, Services } from "../services/types";
import { createDemoApi } from "./api";
import { createDemoData, DEMO_ATHLETE_ID, DEMO_COACH_ID, type DemoData } from "./seed";

/** The whole app without a server. Data resets when the app restarts. */
export function createDemoServices({
  data = createDemoData(),
  userId = null,
  delayMs,
}: { data?: DemoData; userId?: string | null; delayMs?: number } = {}): Services {
  let current = userId;
  const listeners = new Set<(userId: string | null) => void>();
  function become(next: string | null) {
    current = next;
    for (const listener of listeners) listener(next);
  }

  const auth: AuthService = {
    currentUserId: async () => current,
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async signIn({ email }) {
      const user = data.users.find((candidate) => candidate.email === email.trim().toLowerCase());
      if (!user) throw new Error("No demo account uses that email. Create one, or use a sample account.");
      become(user.id);
    },
    async signUp({ email, fullName, role }) {
      const address = email.trim().toLowerCase();
      if (data.users.some((user) => user.email === address)) {
        throw new Error("An account with that email already exists.");
      }
      const id = `demo-user-${data.users.length + 1}`;
      data.users.push({
        id,
        email: address,
        fullName: fullName.trim(),
        role,
        inviteCode: role === "coach" ? `FORGE-${String(data.users.length).padStart(4, "0")}` : null,
      });
      become(id);
      return { needsConfirmation: false };
    },
    async signInWithGoogle() {
      throw new Error("Google sign-in isn’t available in the demo.");
    },
    async updateEmail(email) {
      const user = data.users.find((candidate) => candidate.id === current);
      if (user) user.email = email.trim().toLowerCase();
    },
    async signOut() {
      become(null);
    },
    async demoSignIn(role) {
      become(role === "coach" ? DEMO_COACH_ID : DEMO_ATHLETE_ID);
    },
  };

  return {
    auth,
    api: createDemoApi({ data, currentUserId: () => current, delayMs }),
    assistant: createMockAssistant({ paceMs: delayMs === 0 ? 0 : undefined }),
  };
}
