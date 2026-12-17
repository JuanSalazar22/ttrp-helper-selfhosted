import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTranslation } from '@/i18n';
import type { RollResult } from '@/dice/types';
import { RollFace, RollTray } from './RollTray';

type Props = {
  result: RollResult | null;
  onClose: () => void;
  onReroll: () => void;
};

function DicePip({ sides, value, dropped }: { sides: number; value: number; dropped?: boolean }) {
  const t = useTheme();
  return (
    <View style={[
      styles.pip,
      {
        backgroundColor: dropped ? t.colors.backgroundSecondary : t.colors.accent + '22',
        borderColor: dropped ? t.colors.border : t.colors.accent,
        opacity: dropped ? 0.4 : 1,
      },
    ]}>
      <Text style={[styles.pipDie, { color: t.colors.textSecondary }]}>d{sides}</Text>
      <Text style={[styles.pipVal, { color: dropped ? t.colors.textMuted : t.colors.text, fontFamily: t.headingFont, textDecorationLine: dropped ? 'line-through' : 'none' }]}>
        {value}
      </Text>
    </View>
  );
}

export function RollModal({ result, onClose, onReroll }: Props) {
  const t = useTheme();
  const tr = useTranslation();
  const reducedMotion = useReducedMotion();
  if (!result) return null;

  const { modifier, dice, total, mode, isCrit, isFumble } = result;
  const values = dice.filter(d => !d.dropped).map(d => d.value);
  const color = isCrit ? t.colors.success : isFumble ? t.colors.dangerText : t.colors.goldText;
  const label = isCrit ? tr('roll.criticalHit') : isFumble ? tr('roll.fumble') : tr('roll.total');
  const mod = modifier === 0 ? '' : ` ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}`;

  return (
    <RollTray title={result.label || result.expression} color={color} onClose={onClose} onReroll={onReroll}>
      <View style={styles.result}>
        <RollFace value={total - modifier} color={color} animate={!reducedMotion} roll={result} />
        <View style={styles.outcome} accessibilityLiveRegion="polite">
          <Text style={[styles.label, { color }]}>{label}</Text>
          <Text testID="roll-total" numberOfLines={1} adjustsFontSizeToFit
            style={[styles.total, { color: t.colors.text, fontFamily: t.headingFont, fontSize: t.compact ? 36 : 46 }]}>{total}</Text>
          {result.label && <Text style={{ color: t.colors.textSecondary }}>{result.expression}</Text>}
        </View>
      </View>
      {mode !== 'normal' && (
        <Text style={[styles.label, { color: t.colors.accentFg }]}>
          {mode === 'advantage' ? tr('roll.advantage') : tr('roll.disadvantage')}
        </Text>
      )}
      {dice.length > 1 && (
        <View style={styles.pips}>
          {dice.map((d, i) => <DicePip key={i} {...d} />)}
        </View>
      )}
      {(modifier !== 0 || values.length > 1) && (
        <Text style={[styles.modifier, { color: t.colors.textSecondary }]}>{values.join(' + ')}{mod} = {total}</Text>
      )}
    </RollTray>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  outcome: { flexShrink: 1, minWidth: 72 },
  label: { fontSize: 13, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  total: { fontWeight: '700' },
  pips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pip: { borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center', gap: 2, minWidth: 54 },
  pipDie: { fontSize: 9, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  pipVal: { fontSize: 22, fontWeight: '700' },
  modifier: { fontSize: 15, textAlign: 'center' },
});
