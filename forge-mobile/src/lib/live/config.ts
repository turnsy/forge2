export type LiveConfig = {
  apiUrl: string;
  supabaseUrl: string;
  supabaseKey: string;
};

/** Null when the build isn't pointed at a server, which runs the demo instead. */
export function readLiveConfig(): LiveConfig | null {
  // Expo inlines these, so each has to be read by its full name.
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const given = [apiUrl, supabaseUrl, supabaseKey].filter(Boolean).length;
  if (given === 0) return null;
  if (!apiUrl || !supabaseUrl || !supabaseKey) {
    throw new Error(
      "Set EXPO_PUBLIC_API_URL, EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY together, or none of them to run the demo.",
    );
  }
  return { apiUrl, supabaseUrl, supabaseKey };
}
