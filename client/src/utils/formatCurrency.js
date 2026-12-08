/**
 * Shared Indian Rupee formatting utilities so every card renders consistent
 * tabular currency figures without duplicating formatting logic.
 */

/**
 * Formats a numeric rupee amount with Indian digit grouping (e.g. ₹3,434 or −₹286).
 * @param {number} value
 * @returns {string}
 */
export function formatRs(value) {
  const rounded = Math.round(Number(value) || 0);
  const abs = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `−₹${abs}` : `₹${abs}`;
}

/**
 * Formats a net profit/loss figure with an explicit sign and suffix (e.g. +₹88 net or −₹14 net).
 * @param {number} value
 * @returns {string}
 */
export function formatSignedNetRs(value) {
  const rounded = Math.round(Number(value) || 0);
  const abs = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `−₹${abs} net` : `+₹${abs} net`;
}
