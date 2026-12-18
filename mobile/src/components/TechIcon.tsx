import { MaterialCommunityIcons } from "@expo/vector-icons";

import { getTechMeta } from "../constants/tech";

type TechIconProps = {
  tech?: string;
  size?: number;
  color?: string;
};

const TechIcon = ({ tech, size = 20, color }: TechIconProps) => {
  const meta = getTechMeta(tech);

  return <MaterialCommunityIcons name={meta.glyph} size={size} color={color ?? meta.color} />;
};

export default TechIcon;
