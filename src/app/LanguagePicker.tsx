"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOCALES, localeFromLanguageCode, localeNames, readSavedLocale, resolveLocale, saveLocale, type EntryTarget, type Locale } from "@/lib/i18n/locale";
import { getWebApp, isTelegramLaunch, onTelegramReady } from "@/lib/telegram/webapp";

const noSubscription = () => () => undefined;

export default function LanguagePicker({ target }: { target: EntryTarget }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [chosen, setChosen] = useState<Locale>();
  // Only outlines a button, never selects it.
  const suggested = useSyncExternalStore(noSubscription, () => localeFromLanguageCode(navigator.language), () => undefined);

  useEffect(() => {
    const go = (locale: Locale | undefined) => {
      if (locale) router.replace(`/${locale}/${target}`);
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
      go(resolveLocale({ saved: readSavedLocale(), startParam: app.initDataUnsafe?.start_param, languageCode: app.initDataUnsafe?.user?.language_code }));
    };
    const timer = window.setTimeout(() => { done = true; setReady(true); }, 2000);
    const off = onTelegramReady(decide);
    queueMicrotask(decide);
    return () => { done = true; off(); window.clearTimeout(timer); };
  }, [router, target]);

  return (
    <main className="langpick" data-state={ready ? "ready" : "resolving"}>
      <p className="brand"><span className="brand-mark">a.</span><span>astron</span></p>
      <div className="langpick-choices">
        <h1 lang="uz">Tilni tanlang</h1>
        <p><span lang="ru">Выберите язык</span> · <span lang="en">Choose a language</span></p>
        <ul>
          {LOCALES.map((code) => (
            <li key={code}>
              <Link href={`/${code}/${target}`} replace lang={code} data-suggested={suggested === code || undefined}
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
