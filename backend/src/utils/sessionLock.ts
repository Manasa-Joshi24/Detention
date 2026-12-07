const sessionQueues = new Map<string, Promise<void>>();

/**
 * Serializes async operations per sessionId so concurrent requests
 * (e.g. duplicate level completions or simultaneous finalize calls)
 * cannot interleave reads and writes or award duplicate points.
 */
export async function withSessionLock<T>(
  sessionId: string,
  task: () => Promise<T>,
): Promise<T> {
  const previous = sessionQueues.get(sessionId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const nextTail = previous.then(() => current, () => current);
  sessionQueues.set(sessionId, nextTail);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (sessionQueues.get(sessionId) === nextTail) {
      sessionQueues.delete(sessionId);
    }
  }
}
