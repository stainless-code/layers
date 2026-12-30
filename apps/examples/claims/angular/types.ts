/** The pages promise it: the types reach the code that asks. Checked by `typecheck`. */
import { createLayer, LayerClient } from "@stainless-code/angular-layers";

import { confirm } from "../../confirm-dialog/angular/confirm";

const dialog = createLayer(confirm, new LayerClient());
const question = { title: "Delete it?", action: "Delete" };

export const answer: Promise<boolean> = dialog.open(question);
// @ts-expect-error the answer is a boolean
export const wrongAnswer: Promise<string> = dialog.open(question);
// @ts-expect-error a field is missing
void dialog.open({ title: "Delete it?" });
// @ts-expect-error `boolean` has no `undefined`, so there has to be an answer
void dialog.dismiss();
