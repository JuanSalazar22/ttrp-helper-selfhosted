import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from '@/i18n';

type Props = {
  value: number;
  label: string;
  large?: boolean;
  onRoll?: (value: number, label: string) => void;
};

export function RollModifier({ value, label, large, onRoll }: Props) {
  const { colors, headingFont } = useTheme();
  const tr = useTranslation();
  const signed = value >= 0 ? `+${value}` : String(value);
  const number = (
    <Text style={{
      fontFamily: large ? headingFont : undefined, fontSize: large ? 28 : 15,
      fontWeight: '700', color: onRoll ? colors.accentFg : colors.text,
    }}>{signed}</Text>
  );
  if (!onRoll) return number;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${tr('common.roll')}: ${label}`}
      accessibilityValue={{ text: signed }} onPress={() => onRoll(value, label)}
      style={[styles.button, { backgroundColor: colors.accent + '15' }]}>
      {number}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, minWidth: 44, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
});
