/** Local diagnostics only: fixed game dialogue may be logged for speech debugging; never log credentials. */
export function audioDiagnostic(event: string, details: unknown = {}, failure = false): void {
  if (!import.meta.env.DEV) return;
  if (failure) console.warn(`[game audio] ${event}`, details);
  else console.info(`[game audio] ${event}`, details);
}
