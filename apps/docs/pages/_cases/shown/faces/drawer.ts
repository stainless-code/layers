import type { Face } from "../face";
import { make } from "../make";

export const drawer: Face = ({ title, text }, end) => make`
  <section class="drawer" role="dialog" aria-label="${title}">
    <h4>${title}</h4>
    <p>${text}</p>
    <button onclick=${() => end(false)}>Keep it</button>
    <button onclick=${() => end(true)}>Cancel booking</button>
  </section>`;
