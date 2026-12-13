import { useAuth } from "@clerk/expo";
import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import LoadingScreen from "../components/LoadingScreen";

// Completes the popup handshake started by useSSO's openAuthSessionAsync on web.
WebBrowser.maybeCompleteAuthSession();

export default function SSOCallbackScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    // In a popup, the opener closes this window once it receives the callback.
    if (typeof window !== "undefined" && window.opener) return;

    // Wait for Clerk to finish loading and for the session (activated by
    // startSSOFlow's setActive) to land. Redirecting before that just makes
    // the protected-route guard in _layout bounce back to sign-in, which
    // looks like "the callback did nothing".
    if (!isLoaded) return;

    if (isSignedIn) {
      router.replace("/");
      return;
    }

    // Loaded but no session: the flow genuinely did not complete (or this
    // route was opened directly). Give setActive a moment to propagate,
    // then fall back to sign-in instead of hanging on the loader forever.
    const timeout = setTimeout(() => router.replace("/sign-in"), 3000);
    return () => clearTimeout(timeout);
  }, [isLoaded, isSignedIn, router]);

  return <LoadingScreen />;
}
