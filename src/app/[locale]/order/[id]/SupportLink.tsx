"use client";

import { getWebApp } from "@/lib/telegram/webapp";

/** Opens the bot's chat: inside Telegram without leaving the app, elsewhere as a normal link. */
export default function SupportLink({ botName }: { botName: string }) {
  const href = `https://t.me/${botName}`;
  return (
    <a className="support-link" href={href} target="_blank" rel="noopener noreferrer" onClick={(event) => {
      const app = getWebApp();
      if (!app) return;
      event.preventDefault();
      app.openTelegramLink(href);
    }}>@{botName}</a>
  );
}
