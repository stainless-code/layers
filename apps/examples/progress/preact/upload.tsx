import { layerOptions } from "@stainless-code/preact-layers";
import type { LayerComponentProps } from "@stainless-code/preact-layers";

interface Upload {
  file: string;
  percent: number;
}

function UploadToast({ payload }: LayerComponentProps<Upload>) {
  return (
    <label class="toast">
      {payload.file} <progress max={100} value={payload.percent} />
    </label>
  );
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
