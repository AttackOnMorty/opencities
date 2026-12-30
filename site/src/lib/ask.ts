/**
 * Sends decisions to /api/decide, or null when no answer comes.
 * One request begins at a time, in all tabs, because each renewal of a sign-in ends the one before. The answer starts right after that, so nobody waits for a whole Submit to take a Go back.
 */
export async function ask(body: object, post: typeof fetch = fetch, locks: Pick<LockManager, "request"> | undefined = navigator.locks): Promise<Response | null> {
  const once = () => post("/api/decide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  // Another tab may have renewed the sign-in a moment ago, and then the second try works.
  const twice = async () => { const first = await once(); return first?.status === 401 ? once() : first; };
  return locks ? locks.request("opencities-sign-in", twice) : twice();
}
