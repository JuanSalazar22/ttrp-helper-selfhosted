import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { ImportModal } from '@/components/ui/ImportModal';
import { useRulesCatalog } from '@/hooks/useRulesCatalog';
import { LocaleProvider } from '@/i18n';
import { pickRulesPack } from '@/lib/transfer';
import example from '../../../examples/wayfarers.rules.json';
import { parsePack } from '../packs';
import { readCharacter } from '../registry';

const mockDb = { getFirstAsync: jest.fn(), runAsync: jest.fn() };
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/lib/transfer', () => ({ pickRulesPack: jest.fn() }));

test('pack import previews before saving, survives a restart and can be removed without changing sheets', async () => {
  const onInstalled = jest.fn();
  const pack = parsePack(example);
  jest.mocked(pickRulesPack).mockResolvedValue(pack);
  let catalog: ReturnType<typeof useRulesCatalog>;
  let screen: ReactTestRenderer;
  function Library() {
    catalog = useRulesCatalog();
    return (
      <LocaleProvider>
        <ImportModal catalog={catalog} onClose={jest.fn()} onInstalled={onInstalled} onCharacter={jest.fn()} />
      </LocaleProvider>
    );
  }

  await act(async () => { screen = create(<Library />); });
  async function press(label: string) {
    const button = screen.root.findByProps({ accessibilityRole: 'button', accessibilityLabel: label });
    await act(async () => { await button.props.onPress(); });
  }
  await press('Ruleset');
  expect(mockDb.runAsync).not.toHaveBeenCalled();
  await press('Install and create');
  expect(onInstalled).toHaveBeenCalledWith('custom:wayfarers');
  const [key, value] = mockDb.runAsync.mock.calls[0][1];
  expect(JSON.parse(value)).toEqual([pack]);
  await act(async () => { screen.unmount(); });

  mockDb.getFirstAsync.mockResolvedValue({ value });
  await act(async () => { screen = create(<Library />); });
  expect(mockDb.getFirstAsync).toHaveBeenLastCalledWith(expect.any(String), [key]);
  const sheet = catalog!.systems.find(s => s.id === 'custom:wayfarers')!.create('Rin');
  await press('Remove Wayfarers from this device');
  expect(catalog!.packs).toEqual([]);
  expect(readCharacter(sheet)).toEqual(sheet);
  await act(async () => { screen.unmount(); });
});
