import Svg, { Path } from "react-native-svg";

import { colors } from "../constants/theme";

type DevoraLogoProps = {
  size?: number;
  color?: string;
};

// Devora mark: rounded code brackets with a cut slash, drawn on a 24-grid.
const DevoraLogo = ({ size = 28, color = colors.blue }: DevoraLogoProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M8.2 5.4 3.6 12l4.6 6.6M15.8 5.4 20.4 12l-4.6 6.6M13.6 4.2l-3.2 15.6"
    />
    <Path fill={color} d="M10.1 16.6h5.8v2.2h-5.8z" opacity="0.85" />
  </Svg>
);

export default DevoraLogo;
