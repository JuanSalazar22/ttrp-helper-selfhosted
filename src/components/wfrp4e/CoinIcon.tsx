import Svg, { Circle, Path } from 'react-native-svg';
import type { Wfrp4eCharacter } from '@/types/wfrp4e';

export type CoinKey = keyof Wfrp4eCharacter['wealth'];

// Metal colours stay the same in every theme. Each coin also has its own emblem
// (crown, sword, hammer), so gold and brass don't rely on colour alone.
const COINS: Record<CoinKey, { face: string; rim: string; mark: string; emblem: string }> = {
  gold: {
    face: '#E9BE4B', rim: '#A87A1C', mark: '#6B4A0C',
    emblem: 'M9.5 20.5V12l3.5 3.5L16 10l3 5.5 3.5-3.5v8.5Z',
  },
  silver: {
    face: '#CDD3D8', rim: '#7F8A93', mark: '#48525A',
    emblem: 'M16 7.5l1.6 2.5v7.5H21v2h-3.9v4.5h-2.2v-4.5H11v-2h3.4V10Z',
  },
  brass: {
    face: '#C5804A', rim: '#7D4822', mark: '#4D2A11',
    emblem: 'M10 9.5h12v5.5h-4.8v8.5h-2.4V15H10Z',
  },
};

export function CoinIcon({ coin, size = 28 }: { coin: CoinKey; size?: number }) {
  const { face, rim, mark, emblem } = COINS[coin];
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Circle cx={16} cy={16} r={14.5} fill={face} stroke={rim} strokeWidth={2} />
      <Circle cx={16} cy={16} r={11.5} fill="none" stroke={rim} strokeWidth={1} strokeOpacity={0.6} />
      <Path d={emblem} fill={mark} />
    </Svg>
  );
}
