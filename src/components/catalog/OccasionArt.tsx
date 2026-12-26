import type { ReactNode } from "react";

// Original line art for the "What's the event?" buttons: one 48×48 drawing per occasion, inline and decorative.

const art: Record<string, ReactNode> = {
  // Two rings and a spark.
  wedding: <>
    <circle cx="19" cy="29" r="11" stroke="#f0cd85" strokeWidth="2.5" />
    <circle cx="30" cy="29" r="11" stroke="#fbe9bd" strokeWidth="2.5" />
    <path d="M30 6l2.2 5.8L38 14l-5.8 2.2L30 22l-2.2-5.8L22 14l5.8-2.2z" fill="#f0cd85" />
  </>,
  // Three pastel balloons.
  "birthday:kids": <>
    <path d="M15 27c0 6 7 8 6 17M33 27c0 6-7 8-6 17M24 33v11" stroke="#f6efe4" strokeWidth="1.2" opacity=".6" />
    <ellipse cx="14" cy="18" rx="8" ry="10" fill="#ffa7a0" />
    <ellipse cx="34" cy="18" rx="8" ry="10" fill="#9fe0cb" />
    <ellipse cx="24" cy="21" rx="9" ry="12" fill="#ffd77a" />
    <path d="M20 17c1-3 3-4 5-4" stroke="#fff" strokeWidth="2" />
  </>,
  // A gold medal with a round number.
  "birthday:adult": <>
    <path d="M15 31l-5 13 8-3 4 5 3-12M33 31l5 13-8-3-4 5-3-12" fill="#b88a3e" />
    <circle cx="24" cy="21" r="17" fill="#f3d99a" />
    <circle cx="24" cy="21" r="13.5" stroke="#8a6526" strokeWidth="1.2" strokeDasharray="2 2.5" />
    <text x="24" y="27" textAnchor="middle" fontFamily="Georgia,serif" fontSize="17" fontWeight="700" fill="#4a3410">50</text>
  </>,
  // Fireworks and a snowflake.
  newyear: <>
    <path d="M17 6v8M17 24v8M4 19h8M22 19h8M8 10l5.5 5.5M20.5 22.5L26 28M26 10l-5.5 5.5M13.5 22.5L8 28" stroke="#f0cd85" strokeWidth="2.4" />
    <path d="M34 26v18M26 30.5l16 9M42 30.5l-16 9M31 27l3 3 3-3M31 43l3-3 3 3" stroke="#cfe2ff" strokeWidth="2" />
    <circle cx="39" cy="11" r="2.4" fill="#cfe2ff" />
    <circle cx="11" cy="40" r="2" fill="#f0cd85" />
  </>,
  // A house with a lit doorway.
  family: <>
    <path d="M5 23L24 7l19 16" stroke="#ffd2a8" strokeWidth="3" />
    <path d="M10 22v20h28V22" stroke="#f6efe4" strokeWidth="2.5" />
    <path d="M19 42V31a5 5 0 0 1 10 0v11z" fill="#f0cd85" />
    <path d="M35 12V8h4v7" stroke="#ffd2a8" strokeWidth="2" />
  </>,
  // Two glasses meeting.
  corporate: <>
    <path d="M9 9l13 3-3 13c-1 4-4 6-7 5s-4-4-3-8zM39 9l-13 3 3 13c1 4 4 6 7 5s4-4 3-8z" stroke="#bfe6e4" strokeWidth="2.2" />
    <path d="M14 30l-3 12m-5-1l10 2M34 30l3 12m5-1l-10 2" stroke="#bfe6e4" strokeWidth="2.2" />
    <path d="M24 3v4M19 5l2 3M29 5l-2 3" stroke="#f0cd85" strokeWidth="2" />
  </>,
  // Mortarboard with a tassel.
  graduation: <>
    <path d="M13 24v10c6 7 16 7 22 0V24" stroke="#d9ccff" strokeWidth="2.5" />
    <path d="M24 9l21 10-21 10L3 19z" fill="#d9ccff" />
    <path d="M24 19l15 4v13" stroke="#f0cd85" strokeWidth="2.2" />
    <path d="M36.5 36h5l1 7h-7z" fill="#f0cd85" />
  </>,
};

export default function OccasionArt({ occasion }: { occasion: string }) {
  return (
    <svg className="pick-art" viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {art[occasion]}
    </svg>
  );
}
