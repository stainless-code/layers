import { createStackHook } from "@stainless-code/react-layers";
import { useSyncExternalStore } from "react";

import { photo } from "./photo";

const { StackProvider, AppHost, AppLayer } = createStackHook();

/** The part of the address after `#`. Your router has something like it. */
function useHash() {
  return useSyncExternalStore(
    (changed) => {
      addEventListener("hashchange", changed);
      return () => removeEventListener("hashchange", changed);
    },
    () => location.hash.slice(1),
  );
}

function Album() {
  const id = useHash();

  return (
    <>
      <a href="#sunset">Sunset</a>
      <AppLayer
        key={id}
        options={photo}
        open={id !== ""}
        payload={{ id }}
        onResolved={() => {
          if (location.hash.slice(1) === id) location.hash = "";
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Album />
      <AppHost />
    </StackProvider>
  );
}
