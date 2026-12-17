import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { LocaleProvider } from '@/i18n';
import { CreateCharacterModal } from '@/components/ui/CreateCharacterModal';
import { CustomSheet } from '@/components/custom/CustomSheet';
import example from '../../../examples/wayfarers.rules.json';
import { createCustom, parsePack } from '../packs';
import { systemOptions } from '../registry';

jest.mock('@/components/ui/CharacterPortrait', () => ({ CharacterPortrait: () => null }));
jest.mock('@/components/ui/RollModal', () => ({ RollModal: () => null }));
const mockRoll = jest.fn();
jest.mock('@/hooks/useRoll', () => ({ useRoll: () => ({ rollExpression: mockRoll }) }));

const pack = parsePack(example);
let screen: ReactTestRenderer;
afterEach(async () => {
  await act(async () => { screen.unmount(); });
});

test('install and create selects the imported pack and submits a trimmed name', async () => {
  const onCreate = jest.fn();
  await act(async () => {
    screen = create(
      <LocaleProvider>
        <CreateCharacterModal systems={systemOptions([pack])} initialId="custom:wayfarers"
          onCreate={onCreate} onClose={jest.fn()} />
      </LocaleProvider>,
    );
  });
  const input = screen.root.findByProps({ accessibilityLabel: 'Character Name' });
  await act(async () => { input.props.onChangeText('  Kai  '); });
  const submit = screen.root.findByProps({ accessibilityRole: 'button', accessibilityLabel: 'Create' });
  await act(async () => { await submit.props.onPress(); });
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ id: 'custom:wayfarers' }), 'Kai');
});

test('localized custom sheet edits one field without losing the others and rolls with its modifier', async () => {
  const data = createCustom(pack, 'Kai');
  const change = jest.fn();
  await act(async () => {
    screen = create(
      <LocaleProvider initialLocale="es">
        <CustomSheet character={data} onChange={change} portraitUri={null} onPortraitChange={jest.fn()} />
      </LocaleProvider>,
    );
  });
  screen.root.findByProps({ accessibilityLabel: 'Vocación' }).props.onChangeText('Guía');
  expect(change).toHaveBeenCalledWith({ values: { ...data.values, calling: 'Guía' } });
  screen.root.findByProps({ accessibilityLabel: 'Tirar Ingenio 2d6+1' }).props.onPress();
  expect(mockRoll).toHaveBeenCalledWith('2d6+1', 'Ingenio');
});
