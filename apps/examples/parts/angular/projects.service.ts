import { inject, Injectable } from "@angular/core";
import { injectLayer } from "@stainless-code/angular-layers";

import { confirm } from "../../confirm-dialog/angular/confirm";

@Injectable({ providedIn: "root" })
abstract class Api {
  abstract removeProject(): Promise<void>;
}

// #region code
@Injectable({ providedIn: "root" })
export class Projects {
  readonly api = inject(Api);
  readonly dialog = injectLayer(confirm);

  async remove() {
    const ok = await this.dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    if (ok) await this.api.removeProject();
  }
}
// #endregion
