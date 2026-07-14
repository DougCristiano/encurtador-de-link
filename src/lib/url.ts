// Bloqueia esquemas como javascript:, data: ou file: — sem isso o
// encurtador vira um vetor de open redirect / XSS via link malicioso.
export function isSafeRedirectUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
