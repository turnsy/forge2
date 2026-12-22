import type { ForgeApi } from "@forge/core/api/contract";
import type { UserRole } from "@forge/core/auth/types";
import type { Assistant } from "@/features/assistant/types";

export type SignUpInput = {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
};

export type AuthService = {
  /** Who is signed in on this device, if anyone. */
  currentUserId(): Promise<string | null>;
  onChange(listener: (userId: string | null) => void): () => void;
  signIn(input: { email: string; password: string }): Promise<void>;
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  /** Resolves false when the user backs out of the browser. */
  signInWithGoogle(): Promise<boolean>;
  updateEmail(email: string): Promise<void>;
  signOut(): Promise<void>;
  /** Only the demo has these: one tap into a sample account. */
  demoSignIn?(role: UserRole): Promise<void>;
};

/** Everything the app needs from outside. Swapped as a set for the demo and tests. */
export type Services = {
  api: ForgeApi;
  auth: AuthService;
  assistant: Assistant;
};
