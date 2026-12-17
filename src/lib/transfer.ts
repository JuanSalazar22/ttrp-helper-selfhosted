import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { CharacterData, GameSystem } from '@/types';
import { MAX_PACK_LENGTH, parsePack, type RulesPack } from '@/systems/packs';
import { readCharacter } from '@/systems/registry';

function fileName(data: CharacterData): string {
  return `${(data.name || 'character').replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.ttrp.json`;
}

export async function exportCharacter(data: CharacterData): Promise<void> {
  const json = JSON.stringify(data, null, 2);

  // Web: trigger a browser download (expo-sharing has no web implementation).
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(data);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }

  const uri = `${FileSystem.cacheDirectory}${fileName(data)}`;
  await FileSystem.writeAsStringAsync(uri, json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export character' });
  }
}

export type ImportedCharacter = { system: GameSystem; data: CharacterData };

export async function pickAndParseCharacter(): Promise<ImportedCharacter | null> {
  const text = await pickJsonText();
  if (text === null) return null;
  const data = readCharacter(JSON.parse(text));
  return { system: data.system, data };
}

export async function pickRulesPack(): Promise<RulesPack | null> {
  const text = await pickJsonText(MAX_PACK_LENGTH);
  return text === null ? null : parsePack(JSON.parse(text));
}

export async function pickHammergenFile(): Promise<unknown | null> {
  const text = await pickJsonText();
  return text === null ? null : JSON.parse(text);
}

async function pickJsonText(limit = Infinity): Promise<string | null> {
  // Web: use a file input + FileReader (DocumentPicker's web uri isn't readable via FS).
  if (Platform.OS === 'web') {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.oncancel = () => resolve(null);
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) { resolve(null); return; }
        if (file.size > limit) { reject(new Error('File too large')); return; }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsText(file);
      };
      input.click();
    });
  }

  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled) return null;
  if ((res.assets[0].size ?? 0) > limit) throw new Error('File too large');
  const text = await FileSystem.readAsStringAsync(res.assets[0].uri);
  if (text.length > limit) throw new Error('File too large');
  return text;
}
