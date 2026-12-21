const CURRENCY_SYMBOL: Record<string, string> = {
  GBP: "£",
  USD: "$",
  EUR: "€",
  PKR: "PKR ",
  AED: "AED ",
};

export function formatMoney(amount: number, currency = "GBP"): string {
  const sym = CURRENCY_SYMBOL[currency.toUpperCase()] ?? `${currency} `;
  return `${sym}${Number(amount || 0).toLocaleString()}`;
}
