export function sum(amountMinor: string | number | null) {
  if (amountMinor === null) return "—";
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(Number(amountMinor) / 100)} сум`;
}

export function when(date: Date | null) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Tashkent" }).format(date);
}
