import { Redirect } from "expo-router";
import { useSession } from "@/lib/services/session";

/** Sends everyone to the side of the app that is theirs. */
export default function Index() {
  const session = useSession();
  if (session.status !== "signedIn") return <Redirect href="/sign-in" />;
  if (!session.me.role) return <Redirect href="/choose-role" />;
  return <Redirect href={session.me.role === "coach" ? "/coach" : "/athlete"} />;
}
