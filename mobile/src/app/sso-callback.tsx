import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import LoadingScreen from "../components/LoadingScreen";

// Completes the popup handshake started by useSSO's openAuthSessionAsync on web.
WebBrowser.maybeCompleteAuthSession();

export default function SSOCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    // In a popup, the opener closes this window once it receives the callback.
    if (typeof window !== "undefined" && window.opener) return;

    // Opened as a normal page: there is no pending auth session to complete.
    const timeout = setTimeout(() => router.replace("/"), 100);
    return () => clearTimeout(timeout);
  }, [router]);

  return <LoadingScreen />;
}
