import { act } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { Dnd5eSheet } from '@/components/dnd5e/Dnd5eSheet';
import { Wfrp4eSheet } from '@/components/wfrp4e/Wfrp4eSheet';
import { ArmourBodyMap } from '@/components/wfrp4e/ArmourBodyMap';
import { CharacterDetails } from '@/components/wfrp4e/CharacterDetails';
import { sampleDnd5eCharacter } from '@/fixtures/sampleDnd5e';
import { fontFamily } from '@/tokens/typography';
import { compactDark } from '@/tokens/colors';
import { Stepper } from '../Stepper';
import { defaultDnd5eCharacter } from '@/types/dnd5e';
import { defaultWfrp4eCharacter } from '@/types/wfrp4e';
import { ThemeProvider } from '@/hooks/useTheme';
import { LocaleProvider } from '@/i18n';
import { CharacterPortrait } from '../CharacterPortrait';
import { TextEditModal } from '../TextEditModal';
import { Section } from '../Section';

const mockRollCheck = jest.fn();
jest.mock('@/hooks/useRoll', () => ({ useRoll: () => ({ rollCheck: mockRollCheck }) }));
jest.mock('@/hooks/useWfrpRoll', () => ({ useWfrpRoll: () => ({}) }));
jest.mock('../RollModal', () => ({ RollModal: () => null }));
jest.mock('../WfrpRollModal', () => ({ WfrpRollModal: () => null }));
jest.mock('../PortraitCropper', () => ({ PortraitCropper: () => null }));
const mockDb = { getFirstAsync: async () => null };
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/hooks/useWideLayout', () => ({ useWideLayout: () => mockLayout }));

const narrow = { width: 340, height: 560, wide: false };
let mockLayout = narrow;
let screen: ReactTestRenderer;
const props = { onChange: jest.fn(), portraitUri: 'file:///hero.jpg', onPortraitChange: jest.fn() };
const tab = (accessibilityLabel: string) => screen.root.findByProps({ accessibilityRole: 'tab', accessibilityLabel });
const panel = (id: string) => screen.root.findByProps({ testID: `sheet-panel-${id}` });
const titles = (id: string) => panel(id).findAllByType(Section).map(node => node.props.title);

afterEach(async () => {
  if (screen) await act(async () => { screen.unmount(); });
  mockLayout = narrow;
  jest.clearAllMocks();
});

test('short screens scroll the portrait with the sheet, keep tabs handy and allow renaming', async () => {
  const character = defaultDnd5eCharacter('Elara');
  await act(async () => {
    screen = create(<LocaleProvider><Dnd5eSheet {...props} character={character} /></LocaleProvider>);
  });
  const scroll = screen.root.findAllByType(ScrollView).find(node => node.props.stickyHeaderIndices);
  expect(scroll?.findByType(CharacterPortrait).props.portraitUri).toBe(props.portraitUri);
  expect(screen.root.findAllByType(ArmourBodyMap)).toHaveLength(0);
  await act(async () => { screen.root.findByProps({ accessibilityLabel: 'Character Name: Elara' }).props.onPress(); });
  const editor = screen.root.findAllByType(TextEditModal).find(node => node.props.visible);
  expect(editor?.props.value).toBe('Elara');
  await act(async () => { editor!.props.onSave('Elara Stone'); });
  expect(props.onChange).toHaveBeenCalledWith({ name: 'Elara Stone' });
});

test('D&D tabs switch active editors, with side-by-side abilities and saves on wide screens', async () => {
  mockLayout = { width: 1100, height: 740, wide: true };
  await act(async () => {
    screen = create(<LocaleProvider><Dnd5eSheet {...props} character={sampleDnd5eCharacter} /></LocaleProvider>);
  });
  expect(tab('Abilities').props.accessibilityState.selected).toBe(true);
  expect(StyleSheet.flatten(panel('abilities').props.style).flexDirection).toBe('row');
  expect(titles('abilities')).toEqual(['Ability Scores', 'Saving Throws']);
  expect(titles('skills')).toEqual(['Skills']);
  expect(titles('overview')).toContain('Backstory');
  expect(titles('gear')).toContain('Equipment & Inventory');
  expect(titles('spells')).toContain('Spellcasting');
  await act(async () => { tab('Combat').props.onPress(); });
  expect(tab('Combat').props.accessibilityState.selected).toBe(true);
  expect(StyleSheet.flatten(panel('abilities').props.style).display).toBe('none');
  expect(titles('combat')).toEqual(['Combat', 'Attacks & Spellcasting']);
});

test('D&D summary uses current HP without temporary HP, AC and signed Dexterity plus initiative bonus', async () => {
  const character = defaultDnd5eCharacter('Elara');
  character.hp = { current: 32, max: 38, temp: 4 };
  character.ac = 16;
  character.abilities.dex = 15;
  character.initiativeBonus = 2;
  const render = () => <LocaleProvider><Dnd5eSheet {...props} character={character} /></LocaleProvider>;
  await act(async () => { screen = create(render()); });
  for (const accessibilityLabel of ['HP: 32 / 38', 'AC: 16', 'Initiative: +4']) {
    expect(screen.root.findByProps({ accessibilityLabel })).toBeTruthy();
  }
  character.abilities.dex = 4;
  await act(async () => { screen.update(render()); });
  expect(screen.root.findByProps({ accessibilityLabel: 'Initiative: -1' })).toBeTruthy();
});

test('WFRP keeps its portrait and editors mounted when switching groups', async () => {
  await act(async () => {
    screen = create(<LocaleProvider><Wfrp4eSheet {...props} character={defaultWfrp4eCharacter('Marta')} /></LocaleProvider>);
  });
  expect(tab('Combat').props.accessibilityState.selected).toBe(true);
  const portrait = screen.root.findByType(CharacterPortrait);
  const map = panel('combat').findByType(ArmourBodyMap);
  expect(titles('combat')).toEqual(['Weapons', 'Armour', 'Resources', 'Critical Wounds']);
  expect(titles('overview')).toEqual(expect.arrayContaining(['Experience', 'Characteristics', 'Buffs & Debuffs']));
  expect(titles('skills')).toEqual(['Skills', 'Talents']);
  expect(titles('gear')).toContain('Trappings & Wealth');
  expect(titles('magic')).toEqual(['Spells', 'Prayers', 'Corruption & Sin']);
  await act(async () => { tab('Notes').props.onPress(); });
  expect(tab('Notes').props.accessibilityState.selected).toBe(true);
  expect(panel('notes').findByType(CharacterDetails)).toBeTruthy();
  expect(StyleSheet.flatten(panel('combat').props.style).display).toBe('none');
  expect(screen.root.findByType(CharacterPortrait)).toBe(portrait);
  await act(async () => { tab('Combat').props.onPress(); });
  expect(panel('combat').findByType(ArmourBodyMap)).toBe(map);
});

test('compact Spanish WFRP header reflects wound coefficients and current fate and resolve', async () => {
  const character = defaultWfrp4eCharacter('Marta');
  character.characteristics.t.roll = 40;
  character.woundsCoeffs = { sb: 1, tb: 3, wpb: 1 };
  character.wounds = { current: 9, modifier: 1 };
  character.fate = { current: 2, max: 4 };
  character.resolve = { current: 3, max: 5 };
  const render = () => (
    <ThemeProvider initialStyle="compact">
      <LocaleProvider initialLocale="es"><Wfrp4eSheet {...props} character={character} /></LocaleProvider>
    </ThemeProvider>
  );
  await act(async () => { screen = create(render()); });
  for (const accessibilityLabel of ['Heridas: 9 / 13', 'Destino: 2', 'Resolución: 3']) {
    expect(screen.root.findByProps({ accessibilityLabel })).toBeTruthy();
  }
  character.characteristics.t.roll = 50;
  await act(async () => { screen.update(render()); });
  expect(screen.root.findByProps({ accessibilityLabel: 'Heridas: 9 / 16' })).toBeTruthy();
  expect(tab('Combate').props.accessibilityState.selected).toBe(true);
  expect(StyleSheet.flatten(panel('combat').props.style).flexDirection).toBe('column');
});

test.each(['compact', 'illuminated'] as const)('section headings use the %s typeface', async style => {
  await act(async () => {
    screen = create(<ThemeProvider initialStyle={style}><Section title="Equipment">{null}</Section></ThemeProvider>);
  });
  const heading = screen.root.findByProps({ accessibilityRole: 'header' });
  expect(StyleSheet.flatten(heading.props.style).fontFamily).toBe(style === 'compact' ? fontFamily.sans : fontFamily.serif);
});

test('Compact uses the readable foreground and 44px targets for rollable modifiers', async () => {
  await act(async () => {
    screen = create(
      <ThemeProvider initialStyle="compact" initialMode="dark">
        <LocaleProvider><Dnd5eSheet {...props} character={defaultDnd5eCharacter('Elara')} /></LocaleProvider>
      </ThemeProvider>,
    );
  });
  for (const label of ['Roll: Strength Check', 'Roll: Strength Save', 'Roll: Athletics']) {
    const button = screen.root.findByProps({ accessibilityRole: 'button', accessibilityLabel: label });
    expect(StyleSheet.flatten(button.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(StyleSheet.flatten(button.findByType(Text).props.style).color).toBe(compactDark.accentFg);
    button.props.onPress();
    expect(mockRollCheck).toHaveBeenLastCalledWith(0, label.slice(6), 'normal');
  }
});

test('a new character with zero maximum wounds does not show a full health bar', async () => {
  await act(async () => {
    screen = create(<Stepper value={0} max={0} onStep={jest.fn()} />);
  });
  expect(StyleSheet.flatten(screen.root.findByProps({ testID: 'resource-fill' }).props.style).width).toBe('0%');
});
