import type { Mention } from "./types";

/** What follows an @ being typed at the end of the message, or null. */
export function mentionQuery(text: string): string | null {
  const match = /(?:^|\s)@([^@\n]{0,30})$/.exec(text);
  return match ? match[1] : null;
}

export function insertMention(text: string, mention: Mention): string {
  return text.replace(/@([^@\n]{0,30})$/, `@${mention.name} `);
}

/** Deleting a name from the message drops the mention with it. */
export function keepMentioned(text: string, mentions: readonly Mention[]): Mention[] {
  return mentions.filter((mention) => text.includes(`@${mention.name}`));
}
