import { api, folder } from "./folder";
import { undo } from "./layers";

export async function deleteFile(name: string) {
  folder.hide(name);
  const back = await undo.open({
    text: `${name} deleted`,
    time: 6000,
  });
  if (back) folder.show(name);
  else await api.remove(name);
}
