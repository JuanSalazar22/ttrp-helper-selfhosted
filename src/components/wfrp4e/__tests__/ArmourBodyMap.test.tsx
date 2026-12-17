import { act } from 'react';
import { StyleSheet, Text } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { SHIELD } from '@/data/wfrp-content/armourBodyPaths';
import { ThemeProvider, type ThemeStyle } from '@/hooks/useTheme';
import { LocaleProvider } from '@/i18n';
import { light } from '@/tokens/colors';
import { ArmourBodyMap } from '../ArmourBodyMap';

const points = { head: 5, body: 4, rightArm: 3, leftArm: 6, rightLeg: 0, leftLeg: 1 };

describe('ArmourBodyMap', () => {
  let screen: ReactTestRenderer;

  async function render(shield: number, style: ThemeStyle = 'illuminated') {
    await act(async () => {
      screen = create(
        <ThemeProvider initialMode="light" initialStyle={style}>
          <LocaleProvider initialLocale="es">
            <ArmourBodyMap armourPoints={{ ...points, shield }} />
          </LocaleProvider>
        </ThemeProvider>,
      );
    });
    return screen.root.findByType(Svg);
  }

  afterEach(async () => {
    await act(async () => { screen.unmount(); });
  });

  test.each([0, 1, 2, 12])('only draws a numbered shield above 1 AP (shield: %i)', async shield => {
    const svg = await render(shield);
    const rims = svg.findAllByType(Path).filter(path => path.props.d === SHIELD.rim);
    expect(rims).toHaveLength(shield > 1 ? 1 : 0);
    const labels = svg.findAllByType(SvgText);
    expect(labels).toHaveLength(shield > 1 ? 13 : 12);
    if (shield > 1) {
      const medallion = rims[0].parent!.findByType(Circle);
      const count = labels.find(text => text.props.x === medallion.props.cx);
      expect(String(count?.props.children)).toBe(String(shield));
    }
    const image = screen.root.findByProps({ accessibilityRole: 'image' });
    expect(image.props.accessibilityLabel.includes('Escudo:')).toBe(shield > 1);
    expect(screen.root.findAllByType(Text)).toHaveLength(0);
  });

  test('labels all six counts in Spanish on the character’s own sides', async () => {
    const svg = await render(2);
    const labels = svg.findAllByType(SvgText);
    expect(labels).toHaveLength(13);
    for (const [name, count] of Object.entries({
      Cabeza: 5, Torso: 4, 'Brazo der.': 3, 'Brazo izq.': 6, 'Pierna der.': 0, 'Pierna izq.': 1,
    })) {
      const label = labels.find(text => text.props.children === name);
      const number = labels.find(text => String(text.props.children) === String(count));
      expect(label).toBeDefined();
      expect(number?.parent).toBe(label?.parent);
      expect(number?.props.x > 205).toBe(name.endsWith('izq.'));
    }
  });

  test('shades multiple articulated plates at each protection level', async () => {
    const svg = await render(0);
    const fills = svg.findAllByType(Path).map(path => path.props.fill);
    for (const alpha of ['33', '66', '99', 'ff']) {
      expect(fills.filter(fill => fill === light.accent + alpha).length).toBeGreaterThan(1);
    }
    expect(fills).toContain(light.border);
  });

  test.each(['illuminated', 'compact'] as const)('scales the diagram and reserves the frame for Illuminated (%s)', async style => {
    const svg = await render(0, style);
    const image = screen.root.findByProps({ accessibilityRole: 'image' });
    const layout = StyleSheet.flatten(image.props.style);
    expect(layout.width).toBe('100%');
    expect(layout.maxWidth / layout.aspectRatio).toBeCloseTo(style === 'compact' ? 255 : 365);
    const rings = svg.findAllByType(Circle).filter(circle => circle.props.strokeDasharray);
    expect(rings).toHaveLength(style === 'compact' ? 0 : 1);
    expect(svg.findAllByType(SvgText)).toHaveLength(12);
  });
});
