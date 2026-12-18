import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "../constants/theme";
import XLogo from "./XLogo";

const LoadingScreen = () => (
  <View style={styles.container}>
    <XLogo size={44} />
    <ActivityIndicator color={colors.text} style={styles.spinner} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  spinner: {
    marginTop: 20,
  },
});

export default LoadingScreen;
