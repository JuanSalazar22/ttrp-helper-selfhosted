import careers from '../../data/wfrp-content/career.json';
import { careerStatus } from '../wfrp4e';

const fallback = { tier: 'Brass', standing: 0 } as const;

function levels(name: string) {
  return careers.find(c => c.name === name)!.levels;
}

test('reads the book status of each career rank', () => {
  expect(levels('Lawyer').map(l => careerStatus(l, fallback))).toEqual([
    { tier: 'Brass', standing: 4 },
    { tier: 'Silver', standing: 3 },
    { tier: 'Gold', standing: 1 },
    { tier: 'Gold', standing: 2 },
  ]);
});

test('keeps the current status when a rank has none', () => {
  const current = { tier: 'Silver', standing: 2 } as const;
  expect(careerStatus(undefined, current)).toBe(current);
  expect(careerStatus({}, current)).toBe(current);
});
