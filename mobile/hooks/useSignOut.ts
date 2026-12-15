import { useClerk } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

import { clearAdminToken } from "../utils/adminToken";

export const useSignOut = () => {
  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  const handleSignOut = () => {
    Alert.alert("Log out of X?", "You can always log back in at any time.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          // Drop cached queries so the next account never sees the previous
          // account's search/suggested results (which include this user).
          queryClient.clear();
          clearAdminToken().catch(() => {});
          signOut().catch(() => {});
        },
      },
    ]);
  };

  return { handleSignOut };
};
