import type { ReactNode } from "react";

// Original line art for the "What's the event?" and wedding-side buttons: one 48×48 drawing each, inline and decorative.

const art: Record<string, ReactNode> = {
  // Two rings and a spark.
  wedding: <>
    <circle cx="19" cy="29" r="11" stroke="#f0cd85" strokeWidth="2.5" />
    <circle cx="30" cy="29" r="11" stroke="#fbe9bd" strokeWidth="2.5" />
    <path d="M30 6l2.2 5.8L38 14l-5.8 2.2L30 22l-2.2-5.8L22 14l5.8-2.2z" fill="#f0cd85" />
  </>,
  // A cake with candles.
  birthday: <>
    <path d="M9 42V28a3 3 0 0 1 3-3h24a3 3 0 0 1 3 3v14M6 42h36" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M9 31c3 4 7 4 10 0 3 4 7 4 10 0 3 4 7 4 10 0" stroke="#ffa7a0" strokeWidth="2.5" />
    <path d="M16 25v-8M24 25v-8M32 25v-8" stroke="#9fe0cb" strokeWidth="2.5" />
    <path d="M16 8c3 3 2 6 0 6s-3-3 0-6zM24 6c3 3 2 6 0 6s-3-3 0-6zM32 8c3 3 2 6 0 6s-3-3 0-6z" fill="#ffd77a" />
  </>,
  // Fireworks and a snowflake.
  newyear: <>
    <path d="M17 6v8M17 24v8M4 19h8M22 19h8M8 10l5.5 5.5M20.5 22.5L26 28M26 10l-5.5 5.5M13.5 22.5L8 28" stroke="#f0cd85" strokeWidth="2.4" />
    <path d="M34 26v18M26 30.5l16 9M42 30.5l-16 9M31 27l3 3 3-3M31 43l3-3 3 3" stroke="#cfe2ff" strokeWidth="2" />
    <circle cx="39" cy="11" r="2.4" fill="#cfe2ff" />
    <circle cx="11" cy="40" r="2" fill="#f0cd85" />
  </>,
  // A pink and a blue balloon around a question.
  genderparty: <>
    <path d="M13 29c0 6 8 8 7 15M35 29c0 6-8 8-7 15" stroke="#f6efe4" strokeWidth="1.2" opacity=".7" />
    <ellipse cx="12" cy="18" rx="9" ry="11" fill="#ff9ec4" />
    <ellipse cx="36" cy="18" rx="9" ry="11" fill="#8cc8ff" />
    <path d="M20.5 15c0-5 7-5 7 0 0 3-3.5 3-3.5 7" stroke="#fff" strokeWidth="2.6" />
    <circle cx="24" cy="28" r="1.8" fill="#fff" />
  </>,
  // An envelope sealed with a heart.
  "wedding:guests": <>
    <path d="M6 14h36v26H6z" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M6 15l18 15 18-15" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M24 37c-9-5-8-13-3-13 2 0 3 2 3 3 0-1 1-3 3-3 5 0 6 8-3 13z" fill="#f0cd85" />
  </>,
  // A tiara and veil.
  "wedding:bride": <>
    <path d="M10 25C9 33 7 39 4 43M38 25c1 8 3 14 6 18M12 27c3 8 3 12 2 16M36 27c-3 8-3 12-2 16" stroke="#f6efe4" strokeWidth="1.6" opacity=".75" />
    <path d="M10 25l2-12 7 7 5-11 5 11 7-7 2 12z" fill="#f3d99a" />
    <circle cx="24" cy="5" r="2.2" fill="#fff" />
    <circle cx="12" cy="10" r="1.8" fill="#fff" />
    <circle cx="36" cy="10" r="1.8" fill="#fff" />
  </>,
  // A jacket with a bow tie.
  "wedding:groom": <>
    <path d="M16 8L6 14v28h36V14L32 8l-8 22z" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M16 8l8 5 8-5v11l-8-5-8 5z" fill="#f0cd85" />
    <circle cx="24" cy="34" r="1.6" fill="#f0cd85" />
    <circle cx="24" cy="39" r="1.6" fill="#f0cd85" />
  </>,
  // A bouquet.
  "wedding:bridesmaids": <>
    <path d="M15 22l9 22 9-22" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M19 33h10" stroke="#f0cd85" strokeWidth="3" />
    <circle cx="15" cy="17" r="7" fill="#ffa7c2" />
    <circle cx="33" cy="17" r="7" fill="#d9ccff" />
    <circle cx="24" cy="12" r="8" fill="#ffd77a" />
    <circle cx="24" cy="12" r="2.5" fill="#fff" />
  </>,
  // A dish of plov with steam.
  "wedding:groomsmen": <>
    <path d="M5 29h38c-2 9-9 14-19 14S7 38 5 29z" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M10 29c3-9 8-12 14-12s11 3 14 12z" fill="#f0cd85" />
    <path d="M18 24l3-2M27 22l3 2M23 26h3" stroke="#a4571e" strokeWidth="2" />
    <path d="M17 12c-3-3 3-4 0-8M25 11c-3-3 3-4 0-8M33 12c-3-3 3-4 0-8" stroke="#f6efe4" strokeWidth="1.6" opacity=".7" />
  </>,
};

export default function OccasionArt({ occasion }: { occasion: string }) {
  return (
    <svg className="pick-art" viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {art[occasion]}
    </svg>
  );
}
