import type { Face } from "../face";
import { make } from "../make";

export const toast: Face = ({ title }, end) => make`
  <section class="toast" role="group" aria-label="${title}">
    <p>${title}</p>
    <button onclick=${() => end(true)}>Yes</button>
    <button onclick=${() => end(false)}>No</button>
  </section>`;
