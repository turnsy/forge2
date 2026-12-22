import { createForgeApi } from "@forge/core/api/client";

/** Same-origin API client for browser components. Auth travels in cookies. */
export const forgeApi = createForgeApi();
