import { LOCALES, localeIds, resolveLocale } from '..';
import { translate } from '../translate';
import type { DeepPartial, Messages } from '../types';

describe('UI locales', () => {
  test('each language offered in Settings can be restored from storage', () => {
    expect(localeIds).toEqual(expect.arrayContaining(['en', 'es']));
    for (const id of localeIds) {
      expect(LOCALES[id].label.trim()).not.toBe('');
      expect(resolveLocale(id)).toBe(id);
    }
  });

  test.each([null, '', 'unsupported', 'constructor', '__proto__'])(
    'defaults to English for saved value %p',
    value => expect(resolveLocale(value)).toBe('en'),
  );

  test('ships the existing English and Spanish settings messages', () => {
    expect(LOCALES.en.label).toBe('English');
    expect(LOCALES.es.label).toBe('Español');
    expect(LOCALES.en.messages.settings.title).toBe('Settings');
    expect(LOCALES.es.messages.settings?.title).toBe('Ajustes');
  });

  test('a partial dictionary only overrides the messages supplied', () => {
    const partial: DeepPartial<Messages> = { settings: { title: 'Réglages' } };
    const english = LOCALES.en.messages;
    expect(translate(partial, english, 'settings.title')).toBe('Réglages');
    expect(translate(partial, english, 'settings.account.signedInAs', { name: 'Ada' }))
      .toBe('Signed in as Ada');
  });
});
