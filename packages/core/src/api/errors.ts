export class ForgeApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ForgeApiError";
    this.status = status;
  }

  /** The session is missing or expired, so the user must sign in again. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

export const NETWORK_ERROR_MESSAGE =
  "Can’t reach Forge. Check your connection and try again.";

export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Try again.",
): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
