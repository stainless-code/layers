export interface Person {
  name: string;
  team: string;
}

let calls = 0;

/** Stands for your server. The first call fails, so that you see what happens then. */
export async function fetchPerson(
  id: string,
  signal: AbortSignal,
): Promise<Person> {
  calls += 1;
  const fails = calls === 1;
  await new Promise((resolve) => setTimeout(resolve, 600));
  signal.throwIfAborted();
  if (fails) throw new Error("no connection");
  return id === "ada"
    ? { name: "Ada", team: "Design" }
    : { name: "Grace", team: "Support" };
}
