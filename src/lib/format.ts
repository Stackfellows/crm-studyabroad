const CURRENCY_SYMBOL: Record<string, string> = {
  PKR: "PKR ",
  GBP: "£",
  USD: "$",
  EUR: "€",
  AED: "AED ",
  AUD: "A$ ",
  CAD: "C$ ",
};

export function formatMoney(amount: number, currency = "PKR"): string {
  const sym = CURRENCY_SYMBOL[currency.toUpperCase()] ?? `${currency} `;
  return `${sym}${Number(amount || 0).toLocaleString()}`;
}
