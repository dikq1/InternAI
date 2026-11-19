/**
 * Telegram source adapters.
 *
 * MVP: announcements are pasted manually by an admin (ManualPasteAdapter).
 *
 * Future (P2): an authorised bot that is added as an ADMIN of the university
 * channel receives `channel_post` updates via webhook (Bot API). A bot cannot
 * read a channel's existing history and must never be used to scrape private
 * channels or bypass access restrictions. Every message from any adapter goes
 * through the same pipeline: extract → ground → dedupe → admin review → publish.
 */

export interface RawAnnouncement {
  text: string;
  sourceUrl: string | null;
  publishedAt: string | null; // ISO date
  channel: string | null;
}

export interface AnnouncementSource {
  readonly id: string;
  /** Returns new announcements since the last call. */
  pull(): Promise<RawAnnouncement[]>;
}

/** The only adapter enabled in the MVP: text pasted in /admin/internships/import. */
export class ManualPasteAdapter implements AnnouncementSource {
  readonly id = "manual-paste";
  private queue: RawAnnouncement[] = [];
  push(a: RawAnnouncement) {
    this.queue.push(a);
  }
  async pull() {
    const out = this.queue;
    this.queue = [];
    return out;
  }
}

/**
 * Shape of a Telegram Bot API `channel_post` update (subset). Kept here so the
 * future webhook route (`/api/telegram/webhook`) can map updates without
 * touching the rest of the pipeline.
 */
export interface TelegramChannelPost {
  message_id: number;
  date: number; // unix seconds
  chat: { id: number; username?: string; type: "channel" };
  text?: string;
  caption?: string;
}

export function channelPostToAnnouncement(post: TelegramChannelPost): RawAnnouncement | null {
  const text = post.text ?? post.caption;
  if (!text) return null;
  const username = post.chat.username;
  return {
    text,
    sourceUrl: username ? `https://t.me/${username}/${post.message_id}` : null,
    publishedAt: new Date(post.date * 1000).toISOString().slice(0, 10),
    channel: username ?? String(post.chat.id),
  };
}
