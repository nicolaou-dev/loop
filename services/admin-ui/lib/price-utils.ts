/**
 * Convert euros to cents (e.g., 15.50 => 1550)
 */
export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

/**
 * Convert cents to euros (e.g., 1550 => 15.50)
 */
export function centsToEuros(cents: number | bigint): number {
  const centsAsNumber = typeof cents === 'bigint' ? Number(cents) : cents;
  return centsAsNumber / 100;
}

/**
 * Format cents as euro price string (e.g., 1550 => "€15.50")
 */
export function formatCentsAsEuros(cents: number | bigint): string {
  const euros = centsToEuros(cents);
  return `€${euros.toFixed(2)}`;
}

/**
 * Parse euro string to cents (e.g., "15.50" => 1550)
 */
export function parseEuroStringToCents(euroString: string): number {
  const euros = parseFloat(euroString) || 0;
  return eurosToCents(euros);
}