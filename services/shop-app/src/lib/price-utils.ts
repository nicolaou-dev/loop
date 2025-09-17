/**
 * Format price for display
 * @param priceInCents - Price value in cents (e.g., 1000 = €10.00)
 * @param currency - Currency code (default: EUR)
 * @param locale - Locale for formatting (default: en-US)
 * @returns Formatted price string
 */
export function formatPrice(
  priceInCents: number | bigint,
  currency: string = "EUR",
  locale: string = "en-US"
): string {
  // Convert bigint to number
  const centsAsNumber = typeof priceInCents === 'bigint' ? Number(priceInCents) : priceInCents;
  
  // Convert cents to euros (divide by 100)
  const priceInEuros = centsAsNumber / 100;
  
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(priceInEuros);
}

/**
 * Format price specifically for Cyprus/Euro display
 * @param priceInCents - Price value in cents (e.g., 1000 = €10.00)
 * @returns Formatted price string with Euro symbol
 */
export function formatEuroPrice(priceInCents: number | bigint): string {
  return formatPrice(priceInCents, "EUR", "en-CY");
}