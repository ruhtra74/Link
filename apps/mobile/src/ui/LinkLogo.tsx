/**
 * Logo LINK (maquette) : un nœud central relié à ses satellites, puis le mot « LINK ».
 * Couleur de la marque (caramel) ; version éclaircie en mode sombre pour rester lisible.
 */
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { useColors } from '../theme/ThemeProvider';
import { FONT } from '../theme/tokens';
import { AppText } from './AppText';

// Satellites : [angle en degrés, distance, rayon] autour du nœud central (repère 100 × 100).
const SATELLITES: [number, number, number][] = [
  [-130, 40, 6],
  [-60, 40, 4.5],
  [-10, 42, 6.5],
  [25, 42, 6],
  [60, 40, 6.5],
  [100, 38, 5.5],
  [130, 42, 4],
  [160, 42, 6.5],
  [195, 42, 6],
];

export function LinkLogo({ size = 64, withText = true }: { size?: number; withText?: boolean }) {
  // Couleur de marque (fixe) : seul rôle où elle apparaît, avec le nom « LINK » de l'en-tête.
  const color = useColors().brand;
  const rad = (deg: number) => (deg * Math.PI) / 180;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.2 }} accessibilityRole="image" accessibilityLabel="LINK">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {SATELLITES.map(([angle, dist, r], i) => {
          const x = 50 + Math.cos(rad(angle)) * dist;
          const y = 50 + Math.sin(rad(angle)) * dist;
          return (
            <Line key={`l${i}`} x1={50} y1={50} x2={x} y2={y} stroke={color} strokeWidth={1.6} />
          );
        })}
        <Circle cx={50} cy={50} r={20} fill={color} />
        {SATELLITES.map(([angle, dist, r], i) => (
          <Circle key={`c${i}`} cx={50 + Math.cos(rad(angle)) * dist} cy={50 + Math.sin(rad(angle)) * dist} r={r} fill={color} />
        ))}
      </Svg>
      {withText ? (
        <AppText style={{ fontFamily: FONT.extrabold, fontSize: size * 0.62, lineHeight: size * 0.75, color, letterSpacing: 1 }}>LINK</AppText>
      ) : null}
    </View>
  );
}
