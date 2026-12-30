import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { useEffect, useRef } from "react";
import { Animated, Button, StyleSheet, Text } from "react-native";

// #region code
function SavedNote({ call, transition }: LayerComponentProps<void>) {
  const opacity = useRef(new Animated.Value(1)).current;
  const isLeaving = transition === "exiting";

  useEffect(() => {
    if (!isLeaving) return;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => call.settle());
  }, [isLeaving]);

  return (
    <Animated.View style={[styles.note, { opacity }]}>
      <Text>Saved</Text>
      <Button title="OK" onPress={() => void call.end()} />
    </Animated.View>
  );
}

export const saved = layerOptions({
  key: ["saved"],
  component: SavedNote,
  exitingDelay: 1000,
});
// #endregion

const styles = StyleSheet.create({
  note: {
    marginTop: "auto",
    marginBottom: 64,
    alignSelf: "center",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "white",
  },
});
