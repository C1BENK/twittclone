import { View, StyleSheet } from "react-native";

import LoadingScreen from "../../components/LoadingScreen";
import ProfileView from "../../components/ProfileView";
import { colors } from "../../constants/theme";
import { useCurrentUser } from "../../../hooks/useCurrentUser";

export default function ProfileTabScreen() {
  const { currentUser, isLoading } = useCurrentUser();

  if (isLoading || !currentUser) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.container}>
      <ProfileView username={currentUser.username} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
