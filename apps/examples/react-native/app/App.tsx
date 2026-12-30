import { StackProvider, useLayer } from "@stainless-code/react-layers";
import { useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";

import { confirm } from "./confirm";
import { LayerModal } from "./LayerModal";

function Project() {
  const dialog = useLayer(confirm);
  const [status, setStatus] = useState("The project is here.");

  async function remove() {
    const ok = await dialog.open({
      title: "Delete this project?",
      action: "Delete",
    });
    setStatus(ok ? "The project is deleted." : "You kept the project.");
  }

  return (
    <View style={styles.page}>
      <Button title="Delete project" onPress={remove} />
      <Text>{status}</Text>
    </View>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Project />
      <LayerModal />
    </StackProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
});
