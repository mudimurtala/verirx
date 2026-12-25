/** Display helpers. Nigerians read dates day first. */

/** "2029-03-31" becomes "31/03/2029". Empty stays empty. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}
