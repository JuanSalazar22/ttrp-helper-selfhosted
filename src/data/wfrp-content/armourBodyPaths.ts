import type { ArmourLocation } from '@/types/wfrp4e';

export const ARMOUR_BODY_VIEWBOX = '0 0 410 362';
export const ARMOUR_BODY_ASPECT = 410 / 362;

type Layer = [material: 'plate' | 'joint' | 'etch' | 'glove' | 'buckle', path: string];
type Region = {
  layers: Layer[];
  transform?: string;
  pin: [x: number, y: number];
  leader: string;
  label: [x: number, y: number];
  anchor: 'start' | 'end';
};

// Draw from back to front. Only plates take the location's AP tint.
const arm: Layer[] = [
  ['joint', 'M180 84L145 91L132 150L123 191L140 194L158 158L175 123Z'],
  ['plate', 'M181 78Q153 69 142 91L139 109L169 112L179 99Z'],
  ['etch', 'M142 101L169 104L179 90M158 83L151 96M164 81L156 98'],
  ['plate', 'M145 111L166 115L154 143L136 138Z'],
  ['joint', 'M136 136L155 140L157 151L146 158L130 152Z'],
  ['plate', 'M130 153L149 160L137 190L119 185Z'],
  ['etch', 'M134 159L126 181M120 180L139 185'],
  ['glove', 'M119 185L136 190L138 201L133 214L121 212L115 201Z'],
  ['etch', 'M122 211L120 199M127 212L125 201M132 212L130 202'],
];

const leg: Layer[] = [
  ['joint', 'M173 174L205 191L193 253L182 312L163 312L162 234Z'],
  ['plate', 'M172 186L201 198L192 237L163 232Z'],
  ['plate', 'M162 230L179 226L194 237L189 251L173 259L160 246Z'],
  ['etch', 'M165 235L178 231L188 239L175 251Z'],
  ['plate', 'M161 250L174 259L189 254L181 311L159 311L157 276Z'],
  ['etch', 'M174 259L169 304M160 300L182 302M159 305L181 307'],
  ['plate', 'M159 309L181 311L183 331L174 336L137 336L138 328L155 320Z'],
  ['etch', 'M138 331L175 331L181 327M150 323L155 330M155 319L162 331'],
];

const body: Layer[] = [
  ['joint', 'M190 57H220L226 83L205 97L183 77Z'],
  ['plate', 'M181 76L191 72L205 81L219 72L229 76L237 103L246 116L233 148L205 158L177 148L164 116L173 103Z'],
  ['etch', 'M183 78L190 90L205 97L220 90L227 78M205 97V150M167 114L182 130L205 142L228 130L243 114M174 104L205 125L236 104'],
  ['plate', 'M205 104L213 112L205 121L197 112Z'],
  ['plate', 'M176 142L205 153L234 142L235 153L205 163L175 153Z'],
  ['plate', 'M175 153L205 163L235 153L238 165L205 175L172 165Z'],
  ['joint', 'M171 162L205 169L239 162L239 174L205 181L171 174Z'],
  ['buckle', 'M200 168H210Q212 168 212 170V178Q212 180 210 180H200Q198 180 198 178V170Q198 168 200 168Z'],
  ['plate', 'M171 175L200 181L193 207L158 198L165 182ZM239 175L210 181L217 207L252 198L245 182Z'],
  ['etch', 'M165 183L197 191M162 190L195 199M245 183L213 191M248 190L215 199'],
];

const head: Layer[] = [
  ['plate', 'M182 42Q183 21 205 16Q227 21 228 42L224 64L205 76L186 64Z'],
  ['etch', 'M205 16V39M188 28L196 39M222 28L214 39'],
  ['joint', 'M183 39L205 44L227 39L225 48L205 53L185 48Z'],
  ['etch', 'M205 53V75M190 53L191 61M195 54L196 64M200 56L201 67M220 53L219 61M215 54L214 64M210 56L209 67'],
];

// Front view: the character's right is screen-left. Mirror the limbs, not the lettering.
const mirror = 'translate(410 0) scale(-1 1)';
export const ARMOUR_BODY_REGIONS: Record<Exclude<ArmourLocation, 'shield'>, Region> = {
  rightLeg: {
    layers: leg, pin: [170, 273], leader: 'M170 273H120L104 290H16', label: [16, 282], anchor: 'start',
  },
  leftLeg: {
    layers: leg, transform: mirror, pin: [239, 273], leader: 'M239 273H290L306 290H394', label: [394, 282], anchor: 'end',
  },
  rightArm: {
    layers: arm, pin: [134, 162], leader: 'M134 162H118L104 178H16', label: [16, 170], anchor: 'start',
  },
  leftArm: {
    layers: arm, transform: mirror, pin: [261, 117], leader: 'M261 117H290L306 101H394', label: [394, 93], anchor: 'end',
  },
  body: {
    layers: body, pin: [177, 113], leader: 'M177 113H117L96 93H44', label: [44, 85], anchor: 'start',
  },
  head: {
    layers: head, pin: [187, 43], leader: 'M187 43H142L124 26H85', label: [78, 32], anchor: 'end',
  },
};

export const ARMOUR_FRAME = 'M205 4V355M52 177H358M205 8L352 177L205 347L58 177Z';
export const SHIELD = {
  rim: 'M256 155Q279 154 298 142Q317 154 340 155L337 192Q331 225 298 243Q265 225 259 192Z',
  inset: 'M262 161Q279 160 298 149Q317 160 334 161L331 192Q324 222 298 236Q272 222 265 192Z',
  highlight: 'M298 151V234Q271 218 266 190L263 162Z',
  star: 'M298 163L306 181L325 189L306 197L298 218L290 197L271 189L290 181Z',
};
