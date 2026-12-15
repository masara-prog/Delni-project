/**
 * One parameter of the address's query string, as plain text. The router writes values that look like numbers
 * or JSON with quotes (?review="1", ?driver="878787"), so surrounding quotes are removed.
 */
export function searchParam(searchStr: string, key: string): string {
  const raw = new URLSearchParams(searchStr).get(key);
  if (raw === null) return "";
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    try {
      return String(JSON.parse(raw));
    } catch {
      return raw.slice(1, -1);
    }
  }
  return raw;
}
