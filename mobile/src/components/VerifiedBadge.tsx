import { Ionicons } from "@expo/vector-icons";

import { colors } from "../constants/theme";

type VerifiedBadgeProps = {
  size?: number;
};

const VerifiedBadge = ({ size = 15 }: VerifiedBadgeProps) => (
  <Ionicons name="checkmark-circle" size={size} color={colors.blue} />
);

export default VerifiedBadge;
