import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { useTheme } from '@/hooks/useTheme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { DisplayedWfrpRoll } from '@/hooks/useWfrpRoll';
import { useTranslation } from '@/i18n';
import { WFRP_DIFFICULTIES } from '@/dice/types';
import { flairOf } from '@/dice/wfrp';
import { CrumbleOverlay } from './CrumbleOverlay';
import { RollFace, RollTray } from './RollTray';

type Props = {
  result: DisplayedWfrpRoll | null;
  onClose: () => void;
  onReroll: () => void;
  onDifficulty: (mod: number) => void;
  onManualRoll: (roll: number) => void;
};

const captions = {
  chaos: 'ui.wfrpRoll.flairChaos',
  autoSuccess: 'ui.wfrpRoll.flairAutoSuccess',
  autoFailure: 'ui.wfrpRoll.flairAutoFailure',
} as const;

function signed(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

export function WfrpRollModal({ result, onClose, onReroll, onDifficulty, onManualRoll }: Props) {
  const { colors, headingFont, compact } = useTheme();
  const tr = useTranslation();
  const reducedMotion = useReducedMotion();
  if (!result) return null;

  const flair = flairOf(result);
  const animate = !reducedMotion && !result.adjusted;
  const color = flair === 'chaos' ? colors.chaos
    : result.isCrit ? colors.goldText
    : result.success ? colors.success : colors.dangerText;
  const label = result.isCrit ? tr('roll.critical') : result.isFumble ? tr('roll.fumble')
    : result.success ? tr('roll.success') : tr('roll.failure');
  const caption = flair === 'chaos' || flair === 'autoSuccess' || flair === 'autoFailure' ? captions[flair] : null;
  const effects = animate && !compact && (
    <View key={result.timestamp} pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flair === 'chaos' && (
        <LottieView source={require('@/assets/lottie/flames.json')} autoPlay loop={false}
          style={styles.flames} webStyle={{ width: '100%', height: 150 }} />
      )}
      {(flair === 'crit' || flair === 'autoSuccess') && (
        <LottieView source={require('@/assets/lottie/halo.json')} autoPlay loop={false}
          style={styles.halo} webStyle={{ width: 190, height: 100 }} />
      )}
      {!result.success && flair && <CrumbleOverlay trigger={1} color={colors.card} borderColor={color} />}
    </View>
  );

  return (
    <RollTray title={`${result.label} · d100`} color={color} effects={effects} onClose={onClose} onReroll={onReroll}>
      <View style={styles.summary}>
        <EditableRoll key={result.timestamp} result={result} color={color} animate={animate} onSave={onManualRoll} />
        <View style={styles.outcome} accessibilityLiveRegion="polite">
          <Text style={[styles.label, { color, fontFamily: headingFont }]}>{label}</Text>
          <Text style={[styles.sl, { color: colors.text, fontFamily: headingFont }]}>
            {result.sl === 0 ? '+0' : signed(result.sl)} SL
          </Text>
          <Text style={[styles.target, { color: colors.textSecondary }]}>
            {tr('roll.target')} {result.effectiveTarget}
            {result.difficulty !== 0 ? ` (${result.baseTarget}${signed(result.difficulty)})` : ''}
          </Text>
        </View>
      </View>
      {caption && <Text style={[styles.flair, { color }]}>{tr(caption)}</Text>}
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>{tr('roll.difficulty')}</Text>
      <View style={styles.difficulties} accessibilityRole="radiogroup" accessibilityLabel={tr('roll.difficulty')}>
        {WFRP_DIFFICULTIES.map(({ mod }) => {
          const active = mod === result.difficulty;
          return (
            <Pressable key={mod} accessibilityRole="radio" aria-checked={active} onPress={() => onDifficulty(mod)}
              style={[styles.chip, {
                borderColor: active ? colors.accentFg : colors.border,
                backgroundColor: active ? colors.accent + '26' : colors.backgroundSecondary,
              }]}>
              <Text style={[styles.mod, { color: active ? colors.accentFg : colors.textSecondary }]}>{signed(mod)}</Text>
            </Pressable>
          );
        })}
      </View>
    </RollTray>
  );
}

function EditableRoll({ result, color, animate, onSave }: {
  result: DisplayedWfrpRoll; color: string; animate: boolean; onSave: (roll: number) => void;
}) {
  const tr = useTranslation();
  const { colors, compact } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const committed = useRef(false);
  function commit() {
    if (committed.current) return;
    committed.current = true;
    const value = Number(draft);
    setDraft(null);
    if (Number.isInteger(value) && value >= 1 && value <= 100) onSave(value);
  }

  const label = tr('ui.wfrpRoll.editRoll');
  return draft !== null ? (
    <TextInput accessibilityLabel={label} value={draft} onChangeText={setDraft}
      style={[styles.input, { color: colors.text, borderColor: color, width: compact ? 88 : 114 }]}
      keyboardType="number-pad" autoFocus selectTextOnFocus maxLength={3} onSubmitEditing={commit} onBlur={commit} />
  ) : (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: String(result.roll) }}
      onPress={() => { committed.current = false; setDraft(String(result.roll)); }}>
      <RollFace value={result.roll} color={color} animate={animate} roll={result} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  outcome: { flexShrink: 1, gap: 3 },
  label: { fontSize: 23, fontWeight: '700' },
  sl: { fontSize: 28, fontWeight: '700' },
  target: { fontSize: 14 },
  input: { fontSize: 32, fontWeight: '700', textAlign: 'center', borderBottomWidth: 2 },
  flair: { fontSize: 14, fontStyle: 'italic', textAlign: 'center' },
  subtitle: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '700' },
  difficulties: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' },
  chip: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1 },
  mod: { fontSize: 14, fontWeight: '700' },
  flames: { position: 'absolute', bottom: 0, width: '100%', height: 150 },
  halo: { position: 'absolute', top: -58, alignSelf: 'center', width: 190, height: 100 },
});
