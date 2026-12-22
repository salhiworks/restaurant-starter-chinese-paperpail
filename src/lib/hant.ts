// The Chinese side of the menu: names and headings are the owner's words (Website page), matched to the
// engine's menu by name. A dish or group without one simply has none.
import { useMemo } from 'react';
import { useContent } from './content';

const plain = (s: string) => s.trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
export type Look = 'list' | 'table';

export function useHant() {
  const c = useContent();
  const first = c.list('hant.first'); const second = c.list('hant.second'); const groups = c.list('groups.list');
  return useMemo(() => {
    const dishes = new Map([...first, ...second].map((x) => [plain(String(x.name)), String(x.hant)]));
    const heads = new Map(groups.map((x) => [plain(String(x.name)), { hant: String(x.hant ?? ''), look: (x.look === 'table' ? 'table' : 'list') as Look }]));
    return {
      dish: (name: string) => dishes.get(plain(name)) ?? '',
      group: (name: string) => heads.get(plain(name)) ?? { hant: '', look: 'list' as Look },
    };
  }, [first, second, groups]);
}
