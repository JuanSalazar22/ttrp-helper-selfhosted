import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

type Props = {
  title: string;
  children: React.ReactNode;
  noPad?: boolean;
};

export function Section({ title, children, noPad }: Props) {
  const { compact, colors, headingFont } = useTheme();
  return (
    <View style={{ marginBottom: compact ? 16 : 26 }}>
      <View style={[styles.headerRow, { marginBottom: compact ? 8 : 14 }]}>
        <Text accessibilityRole="header" style={[styles.title, {
          color: colors.text, fontFamily: headingFont, fontSize: compact ? 17 : 21,
        }]}>{title}</Text>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        {!compact && <View style={[styles.diamond, { backgroundColor: colors.goldText }]} />}
      </View>
      <View style={noPad ? undefined : { gap: compact ? 5 : 8 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  title: { flexShrink: 1, fontWeight: '600' },
  rule: { flex: 1, height: 1, marginLeft: 10 },
  diamond: { width: 6, height: 6, marginRight: 2, transform: [{ rotate: '45deg' }] },
});
