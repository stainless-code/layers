import { store } from "./store";
export interface Entry {
  name: string;
  kind: string;
  size: string;
  changed: string;
  isHidden?: boolean;
}
const names: readonly Entry[] = [
  {
    name: "Ground floor, rev C.pdf",
    kind: "Plan",
    size: "4.2 MB",
    changed: "29 Dec",
  },
  {
    name: "Stair detail.dwg",
    kind: "Drawing",
    size: "1.8 MB",
    changed: "28 Dec",
  },
  { name: "Window list.xlsx", kind: "Table", size: "86 kB", changed: "22 Dec" },
  {
    name: "Site photos.zip",
    kind: "Archive",
    size: "212 MB",
    changed: "19 Dec",
  },
  {
    name: "Structural report.pdf",
    kind: "Report",
    size: "3.1 MB",
    changed: "12 Dec",
  },
];
const list = store(names);
const mark = (name: string, isHidden: boolean): void =>
  list.set(
    list
      .get()
      .map((file) => (file.name === name ? { ...file, isHidden } : file)),
  );
/** The names that the server has deleted for good. */
export const removed = store<readonly string[]>([]);
export const folder = {
  ...list,
  hide: (name: string) => mark(name, true),
  show: (name: string) => mark(name, false),
  reset() {
    list.set(names);
    removed.set([]);
  },
};
/** Stands for a server. */
export const api = {
  async remove(name: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    removed.set([...removed.get(), name]);
  },
};
