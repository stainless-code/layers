/** Tries the four programs that apps/docs/scripts/sizes.ts measures. */
import { useState } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

import * as layers from "./layers";
import * as niceModal from "./nice-modal-react";
import * as overlayKit from "./overlay-kit";
import * as reactCall from "./react-call";

const programs = {
  layers,
  "react-call": reactCall,
  "nice-modal-react": niceModal,
  "overlay-kit": overlayKit,
};

function Try({
  name,
  program,
}: {
  name: string;
  program: {
    ask: (title: string) => Promise<boolean>;
    Root: ComponentType<object>;
  };
}) {
  const [answer, setAnswer] = useState("nothing");
  return (
    <div>
      <button
        onClick={async () => setAnswer(String(await program.ask(`${name}?`)))}
      >
        {name}
      </button>{" "}
      <output aria-label={`Answer of ${name}`}>{answer}</output>
      <program.Root />
    </div>
  );
}

createRoot(document.querySelector("#app")!).render(
  Object.entries(programs).map(([name, program]) => (
    <Try key={name} name={name} program={program} />
  )),
);
