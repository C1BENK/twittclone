import { useEffect, useState } from "react";
import { useSignIn, useSSO } from "@clerk/expo";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { showAlert } from "../utils/alert";

// Required so the browser auth session can be completed when the app is
// resumed on web/Android after the provider redirect.
WebBrowser.maybeCompleteAuthSession();

const NATIVE_SSO_TIMEOUT_MS = 120_000;

type SocialStrategy = "oauth_google" | "oauth_apple";

type ClerkError = {
  errors?: Array<{ message?: string; longMessage?: string }>;
};

const getAuthErrorMessage = (error: unknown) => {
  if (error && typeof error === "object" && "errors" in error) {
    const [first] = (error as ClerkError).errors ?? [];

    if (first?.longMessage || first?.message) {
      return first.longMessage ?? first.message ?? "";
    }
  }

  return error instanceof Error ? error.message : "";
};

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number) =>
  new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("SIGN_IN_TIMEOUT")),
      timeoutMs
    );

    promise.then(
      (value) => {
        clearTimeout(timeout);
        resolve(value);
      },
      (error) => {
        clearTimeout(timeout);
        reject(error);
      }
    );
  });

// Preloads the browser on Android so the sign-in sheet opens faster.
const useWarmUpBrowser = () => {
  useEffect(() => {
    if (Platform.OS !== "android") return;

    WebBrowser.warmUpAsync().catch(() => {});

    return () => {
      WebBrowser.coolDownAsync().catch(() => {});
    };
  }, []);
};

export const useSocialAuth = () => {
  const [loadingStrategy, setLoadingStrategy] = useState<SocialStrategy | null>(null);
  const { startSSOFlow } = useSSO();
  const { signIn } = useSignIn();
  const router = useRouter();

  useWarmUpBrowser();

  const handleSocialAuth = async (strategy: SocialStrategy) => {
    if (loadingStrategy) return;

    setLoadingStrategy(strategy);

    try {
      if (Platform.OS === "web") {
        if (!signIn) {
          throw new Error("Sign in is still loading. Please try again.");
        }

        const callbackUrl = `${window.location.origin}/sso-callback`;

        // Full-page redirect flow: the browser leaves the app, and
        // /sso-callback finishes the session when the provider returns.
        await signIn.sso({
          strategy,
          redirectUrl: callbackUrl,
          redirectCallbackUrl: callbackUrl,
        });

        return;
      }

      // Expo Go uses an exp:// URL, which must be allowlisted in Clerk.
      const redirectUrl = Linking.createURL("sso-callback");
      const result = await withTimeout(
        startSSOFlow({ strategy, redirectUrl }),
        NATIVE_SSO_TIMEOUT_MS
      );

      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
        router.replace("/");
        return;
      }

      if (result.authSessionResult?.type === "success") {
        console.log("SSO returned without a session", {
          redirectUrl,
          signInStatus: result.signIn?.status,
          signUpStatus: result.signUp?.status,
        });

        showAlert(
          "Sign in incomplete",
          "The provider returned without a session. Make sure this redirect URL is allowed in Clerk: " +
            redirectUrl
        );
      }
    } catch (error) {
      console.log("Error in social auth", error);

      if (error instanceof Error && error.message === "SIGN_IN_TIMEOUT") {
        showAlert(
          "Sign in timed out",
          "The browser did not return to the app. Please try again."
        );
        return;
      }

      const message = getAuthErrorMessage(error);

      if (/cancel|dismiss/i.test(message)) return;

      const provider = strategy === "oauth_google" ? "Google" : "Apple";
      showAlert(
        "Sign in failed",
        message || `Could not continue with ${provider}. Please try again.`
      );
    } finally {
      setLoadingStrategy(null);
    }
  };

  return {
    isLoading: Boolean(loadingStrategy),
    loadingStrategy,
    handleSocialAuth,
  };
};
