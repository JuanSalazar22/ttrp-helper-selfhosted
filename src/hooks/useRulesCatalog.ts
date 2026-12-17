import { useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { getSetting, setSetting } from '@/db/queries';
import { parsePack, updateCatalog, type RulesPack } from '@/systems/packs';
import { systemOptions } from '@/systems/registry';

const KEY = 'rules_packs_v1';

export function useRulesCatalog() {
  const db = useSQLiteContext();
  const [packs, setPacks] = useState<RulesPack[] | null>(null);
  const [failed, setFailed] = useState(false);
  const systems = useMemo(() => systemOptions(packs ?? []), [packs]);

  useEffect(() => {
    getSetting(db, KEY).then(text => {
      const list: unknown = JSON.parse(text ?? '[]');
      if (!Array.isArray(list)) throw new Error('Invalid catalog');
      setPacks(list.map(parsePack));
    }).catch(() => setFailed(true));
  }, [db]);

  async function install(pack: RulesPack) {
    if (!packs) throw new Error('Catalog unavailable');
    const next = updateCatalog(packs, pack);
    await setSetting(db, KEY, JSON.stringify(next));
    setPacks(next);
  }

  async function uninstall(id: string) {
    if (!packs) return;
    const next = packs.filter(p => p.id !== id);
    await setSetting(db, KEY, JSON.stringify(next));
    setPacks(next);
  }

  return { packs, systems, install, uninstall, failed };
}
