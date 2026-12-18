import { useEffect, useState } from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import LoadingScreen from "../components/LoadingScreen";
import { colors } from "../constants/theme";
import { useUserSync } from "../../hooks/useUserSync";
import { getAdminToken, subscribeAdminToken } from "../../utils/adminToken";
import { queryClient } from "../lib/queryClient";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

if (!publishableKey) {
  throw new Error("Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to the mobile .env file");
}

function RootNavigator() {
  const { isLoaded, isSignedIn } = useAuth();
  const [hasAdminToken, setHasAdminToken] = useState<boolean | null>(null);

  useUserSync();

  // Track the hidden admin token: initial read plus live updates when the
  // admin page stores/clears it, so the protected screens unlock instantly.
  useEffect(() => {
    let active = true;

    getAdminToken().then((token) => {
      if (active) setHasAdminToken(Boolean(token));
    });

    const unsubscribe = subscribeAdminToken((token) => {
      setHasAdminToken(Boolean(token));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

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
        <Stack.Screen name="search" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="room/[slug]" />
        <Stack.Screen
          name="room-new"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen name="snippet/[id]" />
        <Stack.Screen
          name="snippet-new"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen name="forum/[id]" />
        <Stack.Screen
          name="forum-new"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen name="collab-new" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="contribute" />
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
