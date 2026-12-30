let calls = 0;

/** Stands for your server. The first call fails, so that you see what happens then. */
export async function saveName(name: string): Promise<void> {
  calls += 1;
  const fails = calls === 1;
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (fails) throw new Error(`${name} wasn't saved`);
}
