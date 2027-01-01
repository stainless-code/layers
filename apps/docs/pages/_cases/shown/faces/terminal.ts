import type { Face } from "../face";
import { make } from "../make";

export const terminal: Face = ({ title, text }, end) => make`
  <div class="prompt">
    <p>${text}</p>
    <label>? ${title} (y/n)
      <input autocapitalize="none" maxlength="1"
        oninput=${({ data }: InputEvent) => {
          if (data === "y") end(true);
          if (data === "n") end(false);
        }}>
    </label>
  </div>`;
