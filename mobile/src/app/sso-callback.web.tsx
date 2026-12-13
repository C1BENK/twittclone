import { AuthenticateWithRedirectCallback } from "@clerk/react";
import { StyleSheet, View } from "react-native";

import { colors } from "../constants/theme";

export default function SSOCallbackScreen() {
  return (
    <View style={styles.container}>
      <AuthenticateWithRedirectCallback
        signInUrl="/sign-in"
        signUpUrl="/sign-in"
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
