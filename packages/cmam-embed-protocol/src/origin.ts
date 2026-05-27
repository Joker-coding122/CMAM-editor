export const CMAM_DEFAULT_ALLOWED_ORIGINS = ["http://localhost:3000"] as const;

export function parseAllowedOrigins(input: string | undefined): string[] {
  return input
    ? input
        .split(",")
        .map(origin => origin.trim())
        .filter(origin => origin.length > 0)
    : [];
}

export function isAllowedOrigin(origin: string, allowlist: readonly string[]): boolean {
  return allowlist.some(allowed => allowed === origin || isLocalhostWildcardMatch(origin, allowed));
}

function isLocalhostWildcardMatch(origin: string, allowed: string): boolean {
  return allowed === "http://localhost:*" && /^http:\/\/localhost:\d+$/.test(origin);
}
