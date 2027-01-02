import type { Face } from "../face";
import { make } from "../make";

export const terminal: Face = ({ title, text }, end) => make`
  <div class="prompt">
    <p>${text}</p>
    <label>? ${title} (y/n)
      <input autocapitalize="none" maxlength="1"
        oninput=${({ target }: InputEvent) => {
          const input = target as HTMLInputElement;
          const key = input.value.toLowerCase();
          input.value = "";
          if (key === "y") end(true);
          if (key === "n") end(false);
        }}>
    </label>
  </div>`;
