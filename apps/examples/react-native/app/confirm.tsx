import { layerOptions } from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import { Button, StyleSheet, Text, View } from "react-native";

interface Question {
  title: string;
  action: string;
}

function ConfirmDialog({
  call,
  payload,
}: LayerComponentProps<Question, boolean | undefined>) {
  return (
    <View accessibilityViewIsModal style={styles.backdrop}>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {payload.title}
        </Text>
        <Button title="Keep it" onPress={() => void call.end(false)} />
        <Button title={payload.action} onPress={() => void call.end(true)} />
      </View>
    </View>
  );
}

export const confirm = layerOptions({
  key: ["confirm"],
  component: ConfirmDialog,
});

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    padding: 32,
    backgroundColor: "rgb(0 0 0 / 0.4)",
  },
  card: { gap: 8, padding: 24, borderRadius: 16, backgroundColor: "white" },
  title: { fontSize: 18, fontWeight: "600" },
});
