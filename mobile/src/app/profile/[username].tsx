import { useLocalSearchParams } from "expo-router";

import ProfileView from "../../components/ProfileView";

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const value = Array.isArray(username) ? username[0] : username;

  if (!value) return null;

  return <ProfileView username={value} />;
}
