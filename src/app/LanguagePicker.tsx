"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOCALES, localeFromLanguageCode, localeNames, readSavedLocale, resolveLocale, saveLocale, type EntryTarget, type Locale } from "@/lib/i18n/locale";
import type { InvitationEventType } from "@/lib/invitations/draft";
import { parseStartParam, queryString, type SourceCode } from "@/lib/invitations/entry-link";
import { getWebApp, isTelegramLaunch, onTelegramReady } from "@/lib/telegram/webapp";

const noSubscription = () => () => undefined;

export default function LanguagePicker({ target, type, subtype, src }: { target: EntryTarget; type?: InvitationEventType; subtype?: string; src?: SourceCode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [chosen, setChosen] = useState<Locale>();
  // `/?type=wedding&src=ig`, or the same from Telegram's start param.
  const [link, setLink] = useState({ type, subtype, src });
  const suffix = target === "templates" ? queryString(link) : "";
  // Only outlines a button, never selects it.
  const suggested = useSyncExternalStore(noSubscription, () => localeFromLanguageCode(navigator.language), () => undefined);

  useEffect(() => {
    const go = (locale: Locale | undefined, entry = { type, subtype, src }) => {
      setLink(entry);
      if (locale) router.replace(`/${locale}/${target}${target === "templates" ? queryString(entry) : ""}`);
      else setReady(true);
    };
    if (!isTelegramLaunch(window.location.hash, () => window.sessionStorage)) {
      queueMicrotask(() => go(readSavedLocale()));
      return;
    }
    // Inside Telegram wait for its script: leaving earlier would drop the launch parameters.
    let done = false;
    const decide = () => {
      const app = getWebApp();
      if (done || !app) return;
      done = true;
      window.clearTimeout(timer);
      const start = parseStartParam(app.initDataUnsafe?.start_param);
      // An event link written for one language opens in it; a language alone never overrides the saved choice.
      const locale = (start.type && start.locale) || resolveLocale({ saved: readSavedLocale(), startParam: start.locale, languageCode: app.initDataUnsafe?.user?.language_code });
      go(locale, { type: start.type ?? type, subtype: start.type ? start.subtype : subtype, src: start.src ?? src });
    };
    const timer = window.setTimeout(() => { done = true; setReady(true); }, 2000);
    const off = onTelegramReady(decide);
    queueMicrotask(decide);
    return () => { done = true; off(); window.clearTimeout(timer); };
  }, [router, target, type, subtype, src]);

  return (
    <main className="langpick" data-state={ready ? "ready" : "resolving"}>
      <p className="brand"><span className="brand-mark">a.</span><span>astron</span></p>
      <div className="langpick-choices">
        <h1 lang="uz">Tilni tanlang</h1>
        <p><span lang="ru">Выберите язык</span> · <span lang="en">Choose a language</span></p>
        <ul>
          {LOCALES.map((code) => (
            <li key={code}>
              <Link href={`/${code}/${target}${suffix}`} replace lang={code} data-suggested={suggested === code || undefined}
                data-pressed={chosen === code || undefined} aria-disabled={chosen && chosen !== code ? true : undefined}
                onClick={(event) => {
                  if (chosen) { event.preventDefault(); return; }
                  saveLocale(code);
                  setChosen(code);
                }}>{localeNames[code]}</Link>
            </li>
          ))}
        </ul>
        <small><span lang="uz">Keyin o‘zgartirish mumkin</span> · <span lang="ru">Можно изменить позже</span> · <span lang="en">You can change it later</span></small>
      </div>
    </main>
  );
}
