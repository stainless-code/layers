import { useStackHandles } from "@stainless-code/react-layers";
import { useEffect } from "react";
import { BackHandler } from "react-native";

// #region code
export function useBackButton() {
  const { states, getCall } = useStackHandles();
  const top = states.at(-1);

  useEffect(() => {
    if (!top) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      void getCall(top).end(undefined);
      return true;
    });
    return () => listener.remove();
  }, [top, getCall]);
}
// #endregion
