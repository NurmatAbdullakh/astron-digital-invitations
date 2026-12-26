import { Cormorant_Garamond, El_Messiri, Forum, Caveat, Great_Vibes, IBM_Plex_Mono, Noto_Serif_Display, Nunito, Oranienbaum, Unbounded, Playfair, Prata, Spectral, EB_Garamond, Alumni_Sans, Comforter, Yeseva_One, Tenor_Sans, Cormorant_Infant, Marck_Script, Comfortaa, Lobster, Oswald, Pacifico, Monoton } from "next/font/google";

// Invitation template fonts (spec §3.4). Self-hosted at build time (CSP font-src 'self'),
// Latin + Cyrillic (Latin covers the Uzbek ‘ and ʻ). Not preloaded: a browser downloads
// a file only when text uses it, so each invitation fetches only its own template's fonts.

export const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"], weight: ["400", "500", "600"], style: ["normal", "italic"],
  variable: "--font-cormorant", display: "swap", preload: false,
});

// Botanical v2 script for the names: Great Vibes ships Latin and Cyrillic (font-data.json and a glyph check).
export const greatVibes = Great_Vibes({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-great-vibes", display: "swap", preload: false,
});

// Heritage v2 names: El Messiri (Latin and Cyrillic).
export const elMessiri = El_Messiri({
  subsets: ["latin", "cyrillic"], weight: ["500", "600"], variable: "--font-el-messiri", display: "swap", preload: false,
});

// Night v2 names and headings: Forum, a Roman inscriptional face (Latin and Cyrillic; no U+02BB).
export const forum = Forum({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-forum", display: "swap", preload: false,
});

// Minimal v2 names and numerals: Spectral light (Latin, Cyrillic incl. Ў Қ Ғ Ҳ, and U+02BB).
export const spectral = Spectral({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["200", "300"], style: ["normal", "italic"],
  variable: "--font-spectral", display: "swap", preload: false,
});

// Confetti v2: round, heavy Nunito for names and numerals, Caveat for the handwritten lines.
export const nunito = Nunito({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["700", "800", "900"], variable: "--font-nunito", display: "swap", preload: false,
});
export const caveat = Caveat({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: "700", variable: "--font-caveat", display: "swap", preload: false,
});

export const prata = Prata({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-prata", display: "swap", preload: false,
});

// Editorial v2 masthead and names: Playfair at its largest optical size (Latin and Cyrillic).
export const playfairDisplayCut = Playfair({
  subsets: ["latin", "cyrillic"], style: ["normal", "italic"], axes: ["opsz"],
  variable: "--font-playfair-cut", display: "swap", preload: false,
});

// Summit v2 serif against Manrope: hosts, date numerals, message (Latin, Cyrillic, U+02BB).
export const notoSerifDisplay = Noto_Serif_Display({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], weight: ["300", "400"], style: ["normal", "italic"],
  variable: "--font-noto-display", display: "swap", preload: false,
});

// Campus v2: a book serif for diploma text (Latin, Cyrillic incl. Ў Қ Ғ Ҳ, and U+02BB).
export const ebGaramond = EB_Garamond({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], style: ["normal", "italic"], variable: "--font-eb-garamond", display: "swap", preload: false,
});
// Campus v2 collegiate numerals only: the year, the day, the countdown (no user text: it lacks Ҳ Қ Ғ).
export const alumniSans = Alumni_Sans({
  subsets: ["latin", "cyrillic"], weight: "800", variable: "--font-alumni", display: "swap", preload: false,
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap", preload: false,
});

// Nikoh: Comforter script for the names (no U+02BB).
export const comforter = Comforter({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-comforter", display: "swap", preload: false,
});
// Atlas: a high-contrast book serif for names and numerals (Latin, Cyrillic incl. Ў Қ Ғ Ҳ; no U+02BB).
export const oranienbaum = Oranienbaum({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: "400", variable: "--font-oranienbaum", display: "swap", preload: false,
});

// Cloudlet: a soft nursery serif (Latin, Cyrillic incl. Ў Қ Ғ Ҳ, U+02BB) and a tender hand for the names (no U+02BB).
export const cormorantInfant = Cormorant_Infant({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], weight: ["400", "500", "600"], style: ["normal", "italic"],
  variable: "--font-cormorant-infant", display: "swap", preload: false,
});
export const marckScript = Marck_Script({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-marck", display: "swap", preload: false,
});

// Balloons: a wide, round modern face for names and numerals (Latin, Cyrillic incl. Ў Қ Ғ Ҳ).
export const unbounded = Unbounded({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], variable: "--font-unbounded", display: "swap", preload: false,
});

// Frost: a crisp humanist display for names and headings (Latin and Cyrillic; no U+02BB).
export const tenorSans = Tenor_Sans({
  subsets: ["latin", "cyrillic"], weight: "400", variable: "--font-tenor", display: "swap", preload: false,
});

// Archa (New Year wish) and cake (names and numerals): Yeseva One (Latin, Cyrillic incl. Ў Қ Ғ Ҳ).
export const yeseva = Yeseva_One({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: "400", variable: "--font-yeseva", display: "swap", preload: false,
});

// Neon: a retro tube script for names (Latin and Cyrillic incl. Ў Қ Ғ Ҳ) and a three-line neon face for digits only (Latin).
export const pacifico = Pacifico({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], weight: "400", variable: "--font-pacifico", display: "swap", preload: false,
});
export const monoton = Monoton({
  subsets: ["latin"], weight: "400", variable: "--font-monoton", display: "swap", preload: false,
});

// Carnival: a show-poster script for the names and headings, a condensed poster face for labels and numerals (Latin and Cyrillic).
export const lobster = Lobster({
  subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: "400", variable: "--font-lobster", display: "swap", preload: false,
});
export const oswald = Oswald({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], variable: "--font-oswald", display: "swap", preload: false,
});
// Teddy: a soft, round, yarn-like face for names and numerals (Latin and Cyrillic).
export const comfortaa = Comfortaa({
  subsets: ["latin", "cyrillic", "cyrillic-ext", "latin-ext"], weight: ["700"], variable: "--font-comfortaa", display: "swap", preload: false,
});

export const templateFontVariables = [comfortaa.variable, lobster.variable, oswald.variable, tenorSans.variable, cormorantInfant.variable, marckScript.variable, oranienbaum.variable, cormorant.variable, greatVibes.variable, elMessiri.variable, prata.variable, ebGaramond.variable, alumniSans.variable, plexMono.variable, playfairDisplayCut.variable, forum.variable, spectral.variable, nunito.variable, caveat.variable, notoSerifDisplay.variable, comforter.variable, yeseva.variable, unbounded.variable, pacifico.variable, monoton.variable].join(" ");
