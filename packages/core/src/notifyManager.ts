let isBatching = false;
const scheduled = new Set<() => void>();

/**
 * Calls a listener of the app. An error does not reach the core, which may be in the middle
 * of something, or the other listeners. A page reports it like any uncaught one. Elsewhere
 * it goes to the console: in Bun and Deno, `reportError` ends the process.
 */
export function callListener(listener: () => void): void {
  try {
    listener();
  } catch (error) {
    const page = globalThis.document?.defaultView;
    if (page?.reportError) page.reportError(error);
    else console.error(error);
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
