/**
 * Generate a unique ID using timestamp + random characters.
 * Format: "tx_abc123" — prefix makes IDs identifiable by entity type.
 */
export function generateId(prefix: string = 'id'): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `${prefix}_${timestamp}${random}`;
}

/**
 * Format a date as "Mon D, 'YY" (e.g. "Jun 5, '26")
 */
export function formatDateShort(date: Date = new Date()): string {
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = date.getDate();
  const year = date.getFullYear().toString().slice(-2);
  return `${month} ${day}, '${year}`;
}

/**
 * Format a date as ISO date string YYYY-MM-DD
 */
export function formatDateISO(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

/**
 * Format time as "h:mm a" (e.g. "2:30 pm")
 */
export function formatTime(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).toLowerCase();
}
