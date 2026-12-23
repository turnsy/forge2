import { cookies, headers } from "next/headers";
import { readBearerToken } from "@/utils/supabase/access-token";
import {
  createClient as createDataClient,
  registerAccessTokenReader,
  registerNextCookieStoreFactory,
} from "@/utils/supabase/data-client";

registerAccessTokenReader(async () =>
  readBearerToken((await headers()).get("authorization")),
);

registerNextCookieStoreFactory(async () => {
  const cookieStore = await cookies();

  return {
    getAll() {
      return cookieStore.getAll();
    },
    setAll(cookiesToSet) {
      try {
        cookiesToSet.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options),
        );
      } catch {
        // Called from a Server Component; proxy refreshes sessions.
      }
    },
  };
});

export async function createClient() {
  return createDataClient();
}
