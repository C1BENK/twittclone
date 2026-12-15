import { Alert, Platform } from "react-native";

// Single-message alerts. Alert.alert is a no-op for buttons on
// react-native-web, so info/error popups go through window.alert there.
export const showAlert = (title: string, message?: string) => {
  if (Platform.OS === "web") {
    globalThis.alert?.([title, message].filter(Boolean).join("\n\n"));
    return;
  }

  Alert.alert(title, message);
};
