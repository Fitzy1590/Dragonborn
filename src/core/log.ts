/** Diagnostics are off by default; when off, nothing is stored. */
const KEY = /(token|password|passkey|secret|cookie|authorization|api[_-]?key|swid|espn_s2)(["']?\s*[:=]\s*["']?)([^\s"',;}]+)/gi;
export const redact = (s: string): string => s.replace(KEY, "$1$2[REDACTED]");

let on = false;
const lines: string[] = [];
export const logging = (): boolean => on;
export function setLogging(v: boolean): void {
  on = v;
  if (!v) lines.length = 0;
}
export function log(event: string, data?: () => unknown): void {
  if (!on) return;
  lines.push(redact(`${new Date().toISOString()} ${event} ${data ? JSON.stringify(data()) : ""}`));
  if (lines.length > 500) lines.shift();
}
export function diagnosticPackage(state: unknown, renderer: unknown): string {
  return redact([
    "Dragonborn diagnostics",
    `time: ${new Date().toISOString()}`,
    `agent: ${navigator.userAgent}`,
    `screen: ${innerWidth}x${innerHeight} @${devicePixelRatio}`,
    `renderer: ${JSON.stringify(renderer)}`,
    `state: ${JSON.stringify(state)}`,
    "log:",
    ...lines,
  ].join("\n"));
}
