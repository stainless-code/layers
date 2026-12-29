export interface Exception {
  id: string;
  package: string;
  reason: string;
  /** The last day it counts, as YYYY-MM-DD. */
  expires: string;
}

export interface Advisory {
  url: string;
  severity: string;
  title?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What `bun audit --json` printed. Throws when it didn't run, so that this never counts as "nothing found". */
export function readReport(output: string): Record<string, Advisory[]> {
  const report: unknown = JSON.parse(output);
  if (typeof report !== "object" || report === null || Array.isArray(report))
    throw new Error("`bun audit --json` printed no object");
  for (const [name, advisories] of Object.entries(report)) {
    if (!Array.isArray(advisories))
      throw new Error(`\`bun audit --json\` has no list for ${name}`);
  }
  return report as Record<string, Advisory[]>;
}

/** The parts of `bun.lock` that this check reads. */
export interface Lock {
  workspaces: Record<string, { dependencies?: Record<string, string> }>;
  packages: Record<string, unknown[]>;
}

/**
 * The names of everything that comes along when somebody installs one of these
 * workspaces. Peers aren't in it: the app chooses their versions.
 */
export function installedWith(lock: Lock, workspaces: string[]): Set<string> {
  const names = new Set<string>();
  const add = (dependencies: Record<string, string> = {}, parent = "") => {
    for (const name of Object.keys(dependencies)) {
      // A nested copy has the path of its parents before its name.
      let path = parent;
      while (path && !lock.packages[`${path}/${name}`])
        path = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
      const key = path ? `${path}/${name}` : name;
      const entry = lock.packages[key];
      if (!entry) throw new Error(`bun.lock has no package ${key}`);
      if (seen.has(key)) continue;
      seen.add(key);
      names.add(name);
      const own = String(entry[0]).split("@workspace:")[1];
      const { dependencies: next } = own
        ? (lock.workspaces[own] ?? {})
        : ((entry.find((part) => typeof part === "object") ?? {}) as {
            dependencies?: Record<string, string>;
          });
      add(next, own ? "" : key);
    }
  };
  const seen = new Set<string>();
  for (const workspace of workspaces) {
    if (!lock.workspaces[workspace])
      throw new Error(`bun.lock has no workspace ${workspace}`);
    add(lock.workspaces[workspace].dependencies);
  }
  return names;
}

/** `problems` are the reasons to stop, `unused` the exceptions that can go. */
export function findProblems(
  report: Record<string, Advisory[]>,
  exceptions: Exception[],
  today: string,
  published: Set<string> = new Set(),
): { problems: string[]; unused: string[] } {
  const problems: string[] = [];
  const used = new Set<Exception>();
  for (const [name, advisories] of Object.entries(report)) {
    for (const { url, severity, title } of advisories) {
      if (["info", "low", "moderate"].includes(severity)) continue;
      const id = url.split("/").pop();
      const exception = exceptions.find(
        (entry) => entry.id === id && entry.package === name,
      );
      if (exception) used.add(exception);
      else problems.push(`${name}: ${severity}, ${title ?? ""} ${url}`);
    }
  }
  for (const exception of exceptions) {
    const label = `The exception ${exception.id} for ${exception.package}`;
    if (!exception.reason?.trim()) problems.push(`${label} has no reason`);
    if (published.has(exception.package))
      problems.push(`${label} isn't allowed: users install this package`);
    if (!DAY.test(exception.expires))
      problems.push(`${label} needs an end date as YYYY-MM-DD`);
    else if (exception.expires < today)
      problems.push(`${label} ended on ${exception.expires}`);
  }
  const unused = exceptions
    .filter((exception) => !used.has(exception))
    .map(({ id, package: name }) => `${name}: ${id} needs no exception now`);
  return { problems, unused };
}
