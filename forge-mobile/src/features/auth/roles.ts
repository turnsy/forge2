import type { UserRole } from "@forge/core/auth/types";

export const ROLE_OPTIONS: readonly { value: UserRole; label: string }[] = [
  { value: "athlete", label: "Athlete" },
  { value: "coach", label: "Coach" },
];
