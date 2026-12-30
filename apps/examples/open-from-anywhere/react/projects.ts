import { askFirst } from "./layers";

const projects = new Set(["Website", "Shop"]);

/** No component, no hook. Any code can call it. */
export async function removeProject(name: string) {
  const ok = await askFirst.open({
    title: `Delete ${name}?`,
    action: "Delete",
  });
  if (ok) projects.delete(name);
  return [...projects];
}
