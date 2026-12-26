"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pushBackHandler } from "@/lib/telegram/webapp";

/** Back to "what is the event?", also on Telegram's BackButton (the catalogue path hides it otherwise). */
export default function BackToQuestion({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  useEffect(() => pushBackHandler(() => router.push(href)), [router, href]);
  return <Link href={href} className="cine-back"><span aria-hidden="true">←</span> {label}</Link>;
}
