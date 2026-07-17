const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(cents: number, currency = "BRL") {
  const key = `${currency}:pt-BR`;
  let formatter = currencyFormatters.get(key);

  if (!formatter) {
    formatter = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
    });
    currencyFormatters.set(key, formatter);
  }

  return formatter.format(cents / 100);
}

export function parseMoneyToCents(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;

  const cleaned = value
    .trim()
    .replace(/\s/g, "")
    .replace(/^R\$/i, "");

  let normalized: string;

  if (cleaned.includes(",")) {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(cleaned)) return null;
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+\.\d{1,2}$/.test(cleaned)) {
    normalized = cleaned;
  } else if (/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, "");
  } else {
    return null;
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}
