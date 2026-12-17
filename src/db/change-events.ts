/**
 * Minimal change notification: every write bumps a version, and hooks that read
 * from SQLite re-query when it changes. Enough for a single-user local app.
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let version = 0;

export function notifyDataChanged(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}

export function subscribeToDataChanges(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDataVersion(): number {
  return version;
}
