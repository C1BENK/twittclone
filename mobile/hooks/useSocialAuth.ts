import { useState } from "react";
import { useSSO } from "@clerk/expo";
import { useSignIn } from "@clerk/react/legacy";
import * as Linking from "expo-linking";
import { Alert, Platform } from "react-native";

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

export const useSocialAuth = () => {
  const [loadingStrategy, setLoadingStrategy] = useState<SocialStrategy | null>(null);
  const { startSSOFlow } = useSSO();
  const { signIn } = useSignIn();

  const handleSocialAuth = async (strategy: SocialStrategy) => {
    if (loadingStrategy) return;

    setLoadingStrategy(strategy);

    try {
      if (Platform.OS === "web") {
        if (!signIn) {
          throw new Error("Sign in is still loading. Please try again.");
        }

        await signIn.authenticateWithRedirect({
          strategy,
          redirectUrl: `${window.location.origin}/sso-callback`,
          redirectUrlComplete: "/",
        });

        // The browser navigates away; the callback route finishes the flow.
        return;
      }

      // Explicit redirect back into the app. This URL must be allowlisted in
      // the Clerk Dashboard (Native applications -> Redirect URLs), otherwise
      // Clerk will not append the rotating_token_nonce and no session is
      // created: "mobile://sso-callback" for a development/production build,
      // the exp://... URL printed by Metro when running in Expo Go.
      const redirectUrl = Linking.createURL("sso-callback");
      const result = await startSSOFlow({ strategy, redirectUrl });

      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
        return;
      }

      // User dismissed the provider sheet: stay silent.
      if (
        result.authSessionResult?.type === "cancel" ||
        result.authSessionResult?.type === "dismiss"
      ) {
        return;
      }

      // startSSOFlow already performs the sign-up transfer internally
      // (signIn.firstFactorVerification.status === "transferable" ->
      // signUp.create({ transfer: true })). What can still be missing is a
      // completed session: a new account may owe required fields, or the
      // sign-in may need a second factor. Never swallow that silently.
      const { signIn: resultSignIn, signUp: resultSignUp } = result;

      if (resultSignUp?.status === "missing_requirements") {
        const missing = resultSignUp.missingFields.join(", ");
        Alert.alert(
          "Sign in incomplete",
          `Your account still needs: ${missing}. ` +
            "Make those fields optional in the Clerk Dashboard " +
            "(User & authentication) or complete them to continue."
        );
        return;
      }

      if (resultSignIn?.status && resultSignIn.status !== "complete") {
        Alert.alert(
          "Sign in incomplete",
          `Additional verification is required (${resultSignIn.status}). Please try again.`
        );
        return;
      }

      Alert.alert(
        "Sign in incomplete",
        "The provider returned without a session. " +
          `Check that ${redirectUrl} is allowlisted in the Clerk Dashboard, then try again.`
      );
    } catch (error) {
      console.log("Error in social auth", error);

      const message = getAuthErrorMessage(error);

      if (/cancel/i.test(message)) return;

      const provider = strategy === "oauth_google" ? "Google" : "Apple";
      Alert.alert(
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
