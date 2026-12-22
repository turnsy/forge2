import { router, type Href } from "expo-router";

/** Back when there is somewhere to go; otherwise the parent, as after a deep link. */
export function goBack(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
