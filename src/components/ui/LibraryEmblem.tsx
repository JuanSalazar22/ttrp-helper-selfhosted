import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';

export function LibraryEmblem() {
  const { colors } = useTheme();
  return (
    <Svg width={248} height={142} viewBox="0 0 248 142" accessible={false}>
      <Path fill={colors.backgroundSecondary} d="M28 102a96 96 0 0 1 192 0Z" />
      <Path fill={colors.goldText} d="M52 41l2 8 7 2-7 2-2 8-2-8-7-2 7-2Z M186 21l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z M208 54l1 4 5 1-5 1-1 5-1-5-4-1 4-1Z" />
      <Path fill={colors.card} stroke={colors.goldText} strokeWidth={1.5} strokeLinejoin="round"
        d="M9 102l35-32 9 8 21-28 37 52Z M146 102l35-46 19 23 8-6 31 29Z" />
      <Path stroke={colors.goldText} fill="none" strokeWidth={1.5}
        d="M32 102l21-24 9 3 12-31 M181 56l9 28 10-5 19 23 M40 113h32m104 0h32M61 122h24m78 0h24" />
      <Path fill={colors.accent} stroke={colors.background} strokeWidth={6} strokeLinejoin="round"
        d="M124 13l52 30v60l-52 30-52-30V43Z" />
      <Path stroke={colors.accentText} strokeWidth={1.6} fill="none" strokeLinejoin="round"
        d="M124 22l44 25v51l-44 26-44-26V47Z M124 22v17l-44 8 14 40-14 11 44 26-30-37h60l-30 37 M124 39l44 8-14 40 14 11 M94 87l30-48 30 48" />
      <Path fill={colors.accentText} d="M124 54l3 12 10 4-10 3-3 9-3-9-10-3 10-4Z" />
    </Svg>
  );
}
