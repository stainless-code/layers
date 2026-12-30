/** Every framework with examples. Each one gets a server of its own: their JSX differs. */
export const FRAMEWORKS = [
  "react",
  "preact",
  "vue",
  "solid",
  "svelte",
  "svelte-store",
  "angular",
  "lit",
  "plain",
] as const;
export type Framework = (typeof FRAMEWORKS)[number];

export const portOf = (framework: Framework): number =>
  4310 + FRAMEWORKS.indexOf(framework);
