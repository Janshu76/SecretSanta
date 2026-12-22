import type { GiftStatus } from "../types/api";

export const VIBE_TAGS = [
  "Snacks",
  "Tech/Desk",
  "Cozy",
  "Funny",
  "Aesthetic",
  "Books/Stationery",
  "Practical",
  "Minimal",
] as const;

export const HARD_NO_PRESETS = [
  "No Mugs",
  "No Chocolates",
  "No Showpieces",
  "No Perfumes",
  "No Keychains",
  "No Candles",
] as const;

export const GIFT_STATUS_OPTIONS: {
  value: GiftStatus;
  label: string;
  caption: string;
}[] = [
  { value: "pending", label: "Pending", caption: "Just revealed" },
  { value: "browsing", label: "Browsing", caption: "Hunting for ideas" },
  { value: "ordered", label: "Ordered", caption: "On the way" },
  { value: "wrapped", label: "Wrapped", caption: "Ready to gift" },
];

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
] as const;

export function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatExchangeDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
