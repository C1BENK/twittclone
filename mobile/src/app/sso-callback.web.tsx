import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import LoadingScreen from "../components/LoadingScreen";
import { colors } from "../constants/theme";
import { HandleSSOCallback } from "../../lib/clerk";

export default function SSOCallbackScreen() {
  const router = useRouter();
  const { isSignedIn } = useAuth();

  useEffect(() => {
    // Safety net: if the provider returned without a usable session, don't
    // leave the user staring at a blank callback page.
    const timeout = setTimeout(() => router.replace("/sign-in"), 10000);
    return () => clearTimeout(timeout);
  }, [router]);

  useEffect(() => {
    if (isSignedIn) router.replace("/");
  }, [isSignedIn, router]);

  return (
    <View style={styles.container}>
      <LoadingScreen />
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => {
          const destination = decorateUrl("/");

          if (destination.startsWith("http")) {
            window.location.href = destination;
            return;
          }

          router.replace(destination);
        }}
        navigateToSignIn={() => router.replace("/sign-in")}
        navigateToSignUp={() => router.replace("/sign-in")}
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
