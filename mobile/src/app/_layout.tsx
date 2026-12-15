import { useCallback, useState } from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import LoadingScreen from "../components/LoadingScreen";
import { colors } from "../constants/theme";
import { useUserSync } from "../../hooks/useUserSync";
import { getAdminToken } from "../../utils/adminToken";
import { queryClient } from "../lib/queryClient";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

if (!publishableKey) {
  throw new Error("Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to the mobile .env file");
}

function RootNavigator() {
  const { isLoaded, isSignedIn } = useAuth();
  const [hasAdminToken, setHasAdminToken] = useState<boolean | null>(null);

  useUserSync();

  // Re-check on every focus so signing in through the hidden admin page
  // (which stores a separate token) unlocks the protected screens.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      getAdminToken().then((token) => {
        if (active) setHasAdminToken(Boolean(token));
      });

      return () => {
        active = false;
      };
    }, [])
  );

  if (!isLoaded || hasAdminToken === null) {
    return <LoadingScreen />;
  }

  const isAuthed = Boolean(isSignedIn || hasAdminToken);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Protected guard={isAuthed}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="compose"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="edit-profile"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="profile/[username]" />
      </Stack.Protected>

      <Stack.Protected guard={!isAuthed}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Screen name="sso-callback" options={{ animation: "none" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
            <StatusBar style="light" />
            <RootNavigator />
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
