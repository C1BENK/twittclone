import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import LoadingScreen from "../components/LoadingScreen";

// Finishes the native OAuth session opened by Clerk's Expo `useSSO` hook.
WebBrowser.maybeCompleteAuthSession();

export default function SSOCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => router.replace("/"), 150);
    return () => clearTimeout(timeout);
  }, [router]);

  return <LoadingScreen />;
}
