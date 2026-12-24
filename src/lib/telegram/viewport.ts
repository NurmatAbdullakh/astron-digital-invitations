// Pure rules for the on-screen keyboard. The iOS keyboard does not shrink `dvh`, so we measure.

const KEYBOARD_MIN = 120;

export type ViewportReading = {
  innerHeight: number;
  visualHeight?: number;
  /** Telegram's viewportHeight / viewportStableHeight, when inside Telegram. */
  telegramHeight?: number;
  telegramStableHeight?: number;
  coarsePointer: boolean;
  textFocused: boolean;
};

export function visibleHeight({ innerHeight, visualHeight, telegramHeight }: ViewportReading) {
  return Math.min(visualHeight || innerHeight, telegramHeight || Infinity);
}

export function isKeyboardOpen(reading: ViewportReading) {
  const { innerHeight, visualHeight, telegramHeight, telegramStableHeight } = reading;
  if (visualHeight && innerHeight - visualHeight > KEYBOARD_MIN) return true;
  if (telegramHeight && telegramStableHeight && telegramStableHeight - telegramHeight > KEYBOARD_MIN) return true;
  // Android resize mode shrinks everything at once, so neither measurement sees it.
  return reading.coarsePointer && reading.textFocused;
}
