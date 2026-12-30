import { layerOptions } from "@stainless-code/solid-layers";
import type { LayerComponentProps } from "@stainless-code/solid-layers";

interface Upload {
  file: string;
  percent: number;
}

function UploadToast(props: LayerComponentProps<Upload>) {
  return (
    <label class="toast">
      {props.payload.file} <progress max={100} value={props.payload.percent} />
    </label>
  );
}

export const uploadToast = layerOptions<Upload>({
  stack: "toasts",
  key: ["upload"],
  component: UploadToast,
});
