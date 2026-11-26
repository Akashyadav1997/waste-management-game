/** Coalesce effect setup/cleanup before touching the browser's speech engine. */
export function afterEffectSettles(action: () => void): () => void {
  let obsolete = false;
  queueMicrotask(() => {
    if (!obsolete) action();
  });
  return () => { obsolete = true; };
}
