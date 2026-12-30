let isBatching = false;
const scheduled = new Set<() => void>();

/** How many listeners are running right now. */
export let listening = 0;

/**
 * Calls a listener of the app. An error does not reach the core, which may be in the middle
 * of something, or the other listeners. A page reports it like any uncaught one. Elsewhere
 * it goes to the console: in Bun and Deno, `reportError` ends the process.
 */
export function callListener(listener: () => unknown): void {
  listening++;
  const page = globalThis.document?.defaultView;
  try {
    const result = listener() as PromiseLike<unknown> | undefined;
    // An async listener: a page reports its rejection itself, but Node would end.
    if (!page && typeof result?.then === "function")
      result.then(undefined, (error) => console.error(error));
  } catch (error) {
    if (page?.reportError) page.reportError(error);
    else console.error(error);
  } finally {
    listening--;
  }
}

/**
 * Coalesces listener calls by identity within a synchronous batch.
 * Nested batches flush only when the outer batch completes; wrapped listeners
 * called repeatedly during that interval run once.
 */
export const notifyManager = {
  batch<T>(fn: () => T): T {
    if (isBatching) {
      return fn();
    }
    isBatching = true;
    try {
      return fn();
    } finally {
      isBatching = false;
      for (const listener of scheduled) {
        callListener(listener);
      }
      scheduled.clear();
    }
  },

  batchCalls(listener: () => void): () => void {
    return () => {
      if (isBatching) {
        scheduled.add(listener);
      } else {
        callListener(listener);
      }
    };
  },
};
