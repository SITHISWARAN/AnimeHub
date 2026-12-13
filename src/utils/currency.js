const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an authoritative integer paise amount into Indian Rupees (INR).
 * Example: 149900 -> "₹1,499.00"
 */
export function formatInrFromPaise(amountInPaise) {
  if (!Number.isInteger(amountInPaise)) {
    throw new TypeError('Monetary amounts must be provided as integer paise.');
  }

  return inrFormatter.format(amountInPaise / 100);
}

/**
 * Converts a rupee input value to integer paise safely.
 */
export function rupeesToPaise(rupees) {
  const numeric = Number(rupees);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new RangeError('Rupee amount must be a non-negative finite number.');
  }

  return Math.round(numeric * 100);
}
