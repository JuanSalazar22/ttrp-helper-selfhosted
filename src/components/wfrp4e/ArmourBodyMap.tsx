import { Fragment } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';
import {
  ARMOUR_BODY_ASPECT, ARMOUR_BODY_REGIONS, ARMOUR_BODY_VIEWBOX, ARMOUR_FRAME, SHIELD,
} from '@/data/wfrp-content/armourBodyPaths';
import { apLevel, GLOW_ALPHA } from './armourGlow';
import type { Wfrp4eCharacter } from '@/types/wfrp4e';

type Props = { armourPoints: Wfrp4eCharacter['armourPoints'] };
const locations = Object.keys(ARMOUR_BODY_REGIONS) as (keyof typeof ARMOUR_BODY_REGIONS)[];

export function ArmourBodyMap({ armourPoints }: Props) {
  const { colors, compact, headingFont } = useTheme();
  const tr = useTranslation();
  const showShield = armourPoints.shield > 1;
  const labels = locations.map(loc => ({ loc, name: tr(`wfrp.combat.loc.${loc}`) }));
  const captions = labels.map(({ loc, name }) => `${name}: ${armourPoints[loc]}`);
  if (showShield) captions.push(`${tr('wfrp.combat.loc.shield')}: ${armourPoints.shield}`);
  const countStyle = {
    fill: colors.goldText, fontFamily: compact ? 'sans-serif' : headingFont, fontWeight: 'bold',
  } as const;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={captions.join(', ')}
      style={[styles.wrap, compact && styles.compact]}
    >
      <Svg viewBox={ARMOUR_BODY_VIEWBOX} width="100%" height="100%">
        {!compact && (
          <G fill="none" stroke={colors.border}>
            <Circle cx={205} cy={177} r={142} strokeDasharray="2 5" />
            <Circle cx={205} cy={177} r={130} />
            <Path d={ARMOUR_FRAME} opacity={0.55} />
          </G>
        )}

        {locations.map((loc) => {
          const { layers, transform } = ARMOUR_BODY_REGIONS[loc];
          const level = apLevel(armourPoints[loc]);
          const materials = {
            plate: {
              fill: level === 0 ? colors.border : colors.accent + GLOW_ALPHA[level],
              stroke: level === 0 ? colors.textMuted : colors.accentFg, strokeWidth: 1.1,
            },
            joint: { fill: colors.background, stroke: colors.textMuted },
            glove: { fill: colors.backgroundSecondary, stroke: colors.textMuted },
            buckle: { fill: colors.accent, stroke: colors.gold, strokeWidth: 2 },
            etch: { fill: 'none', stroke: colors.gold },
          };
          return (
            <G key={loc} transform={transform} strokeLinejoin="round">
              {layers.map(([material, d]) => (
                <Fragment key={d}>
                  {/* A solid backing keeps the joints from showing through translucent plates. */}
                  {material === 'plate' && <Path d={d} fill={colors.backgroundSecondary} />}
                  <Path d={d} {...materials[material]} />
                </Fragment>
              ))}
            </G>
          );
        })}

        {showShield && (
          <G strokeLinejoin="round">
            <Path d={SHIELD.rim} fill={colors.accent} stroke={colors.gold} strokeWidth={2} />
            <Path d={SHIELD.inset} fill="none" stroke={colors.gold} />
            <Path d={SHIELD.highlight} fill={colors.gold} opacity={0.35} />
            <Path d={SHIELD.star} fill={colors.backgroundSecondary} stroke={colors.gold} />
            <Circle cx={298} cy={189} r={16} fill={colors.background} stroke={colors.gold} />
            <SvgText x={298} y={195} textAnchor="middle" fontSize={armourPoints.shield > 99 ? 14 : 20} {...countStyle}>
              {String(armourPoints.shield)}
            </SvgText>
          </G>
        )}

        {labels.map(({ loc, name }) => {
          const { pin, leader, label: [x, y], anchor } = ARMOUR_BODY_REGIONS[loc];
          // The helmet callout sits beside its count to leave room above the visor.
          const helmet = loc === 'head';
          return (
            <G key={loc}>
              <Path d={leader} fill="none" stroke={colors.textMuted} />
              <Circle cx={pin[0]} cy={pin[1]} r={3} fill={colors.gold} />
              <SvgText
                x={x} y={y} textAnchor={anchor} fill={colors.textSecondary}
                fontFamily="sans-serif" fontSize={15} fontWeight="600"
              >
                {name}
              </SvgText>
              <SvgText
                x={helmet ? 105 : x} y={helmet ? 21 : y + 34}
                textAnchor={helmet ? 'middle' : anchor} fontSize={23} {...countStyle}
              >
                {String(armourPoints[loc])}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center', width: '100%', maxWidth: 365 * ARMOUR_BODY_ASPECT,
    aspectRatio: ARMOUR_BODY_ASPECT, marginBottom: 12,
  },
  compact: { maxWidth: 255 * ARMOUR_BODY_ASPECT, marginBottom: 6 },
});
