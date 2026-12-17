import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';

type TrayProps = {
  title: string;
  color: string;
  children: ReactNode;
  effects?: ReactNode;
  onClose: () => void;
  onReroll: () => void;
};

export function RollTray({ title, color, children, effects, onClose, onReroll }: TrayProps) {
  const { colors, compact } = useTheme();
  const tr = useTranslation();
  return (
    <Modal visible transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={[styles.tray, {
          backgroundColor: colors.card, borderColor: color, borderRadius: compact ? 12 : 22,
          padding: compact ? 14 : 20,
        }]}>
          {effects}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: colors.textSecondary }]}>{title}</Text>
            {children}
          </ScrollView>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={onReroll}
              style={[styles.action, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
              <Text style={[styles.buttonText, { color: colors.accentText }]}>{tr('common.rollAgain')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onClose}
              style={[styles.action, { borderColor: colors.border }]}>
              <Text style={[styles.buttonText, { color: colors.text }]}>{tr('common.done')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type FaceProps = { value: number; color: string; animate: boolean; roll: object };

export function RollFace({ value, color, animate, roll }: FaceProps) {
  const { compact, colors, headingFont } = useTheme();
  const progress = useSharedValue(animate ? 0 : 1);
  const size = compact ? 88 : 114;
  useEffect(() => {
    if (!animate) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: compact ? 180 : 440 });
  }, [roll, animate, compact, progress]);

  const tumble = useAnimatedStyle(() => ({
    transform: [
      { translateX: (1 - progress.value) * (compact ? 0 : -25) },
      { translateY: interpolate(progress.value, [0, .65, .85, 1], [compact ? -6 : -16, 5, -2, 0]) },
      { rotate: `${(progress.value - 1) * (compact ? 12 : 125)}deg` },
      { scale: .72 + .28 * progress.value },
    ],
  }));
  const pulse = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, .6, .75, 1], [0, 0, .65, 0]),
    transform: [{ scale: interpolate(progress.value, [0, .6, 1], [.7, .7, 1.3]) }],
  }));

  return (
    <View style={[styles.face, { width: size, height: size }]}>
      {!compact && animate && <Animated.View style={[styles.pulse, { borderColor: color }, pulse]} />}
      <Animated.View style={[styles.die, animate && tumble]}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          <Path d="M50 2L93 25V75L50 98L7 75V25Z" fill={colors.background} stroke={color} strokeWidth={2} />
          <Path d="M7 25L50 14L93 25L84 73L50 98L16 73ZM16 73H84L50 14ZM50 2V14M7 75L16 73M93 75L84 73"
            stroke={color} strokeWidth={1.3} fill={color} fillOpacity={.09} />
        </Svg>
        <Text testID="roll-face" numberOfLines={1} adjustsFontSizeToFit
          style={[styles.faceText, { color: colors.text, fontFamily: headingFont, fontSize: size * .29, backgroundColor: colors.background }]}>
          {value}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,.66)' },
  tray: { width: '100%', maxWidth: 410, maxHeight: '94%', borderWidth: 1.5 },
  content: { alignItems: 'center', gap: 12, paddingBottom: 4 },
  title: { fontSize: 13, fontWeight: '700', textAlign: 'center', letterSpacing: 1, textTransform: 'uppercase' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  action: { flex: 1, minHeight: 46, padding: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  face: { alignItems: 'center', justifyContent: 'center', marginVertical: 7 },
  die: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  faceText: { maxWidth: '70%', paddingHorizontal: 3, fontWeight: '700', textAlign: 'center', borderRadius: 8 },
  pulse: { ...StyleSheet.absoluteFill, borderRadius: 80, borderWidth: 1.5 },
});
