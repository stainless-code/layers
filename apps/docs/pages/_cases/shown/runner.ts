/** As much of a test runner as this page needs. */
type Run = () => Promise<void>;
const tests: [name: string, run: Run][] = [];

export const test = (name: string, run: Run): void => {
  tests.push([name, run]);
};
export const expect = (got: unknown) => ({
  toBe(want: unknown) {
    if (!Object.is(got, want))
      throw new Error(`expected ${String(want)}, got ${String(got)}`);
  },
});

export interface Result {
  name: string;
  milliseconds: number;
  error?: string;
}
export const runTests = async (): Promise<Result[]> => {
  const results: Result[] = [];
  for (const [name, run] of tests) {
    const start = performance.now();
    let error: string | undefined;
    try {
      await run();
    } catch (caught) {
      error = (caught as Error).message;
    }
    const milliseconds = performance.now() - start;
    results.push({ name, milliseconds, ...(error && { error }) });
  }
  return results;
};
