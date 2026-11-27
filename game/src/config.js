// Turkey Run: Great Escape — tuning constants and the three stages.
// One file, one job: every number the game balances lives here so the
// other modules never hard-code a speed, a size or a stage boundary.

// Canvas and ground.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452; // y of the ground line the turkey runs on.

// The turkey.
export const TURKEY_X = 185; // fixed screen x; the world scrolls past it.
export const TURKEY_W = 54;
export const TURKEY_H = 58;
export const GRAVITY = 2400; // px/s^2
export const JUMP_V = 950; // px/s, single jump (air ~0.79 s, apex ~188 px)
export const SLIDE_TIME = 0.55; // s a slide lasts
export const HIDE_TIME = 1.6; // s a haystack hide lasts

// The farmer who chases from behind.
export const FARMER_X = 52; // screen x of the farmer's feet when "on" the turkey
export const FARMER_START_GAP = 320; // px behind the turkey at the run's start
export const FARMER_CATCH_GAP = 96; // gap at or below this means caught
export const STUMBLE_PUSH = 74; // px the farmer gains on a stumble
export const CORN_PUSHBACK = 22; // px the farmer loses per corn eaten
export const HIDE_PUSHBACK = 55; // px the farmer loses when the turkey hides

// Speed and distance. Distance is measured in metres; 1 m = 14 px of scroll.
export const PX_PER_M = 14;
export const BASE_SPEED = 250; // px/s at the start of the farmyard
export const SPEED_PER_M = 0.055; // px/s gained per metre run
export const MAX_SPEED = 470;

// Stages: the run crosses farmyard, barn, kitchen, then the forest gate.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    fromM: 0,
    toM: 600,
    sky: ['#ffd98a', '#ffb35c'],
    ground: '#a9713d',
    grass: '#7fae4e',
    obstacles: ['fence', 'bale', 'puddle', 'pumpkin'],
    gapMin: 250,
    gapMax: 430,
  },
  {
    id: 'barn',
    name: 'THE BARN',
    fromM: 600,
    toM: 1200,
    sky: ['#e8a06a', '#c96f3f'],
    ground: '#8a5a30',
    grass: '#b08a4a',
    obstacles: ['fence', 'bale', 'line', 'pumpkin', 'crate'],
    gapMin: 230,
    gapMax: 400,
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    fromM: 1200,
    toM: 1800,
    sky: ['#f2b879', '#d97b4f'],
    ground: '#7c4a2e',
    grass: '#c98d5a',
    obstacles: ['oven', 'knife', 'line', 'crate', 'pumpkin'],
    gapMin: 210,
    gapMax: 370,
  },
];
export const ESCAPE_M = 1800; // reaching the forest gate wins the run.

// Scoring.
export const SCORE_PER_M = 10;
export const CORN_SCORE = 50;
export const FEATHER_SCORE = 150;
export const MAX_HEARTS = 3;

// Obstacle shapes: width, height and whether the turkey must jump (j),
// slide under (s) or either (b) to clear it. Heights are in px.
export const OBSTACLES = {
  fence: { w: 26, h: 62, kind: 'j', label: 'fence' },
  bale: { w: 58, h: 52, kind: 'j', label: 'hay bale' },
  puddle: { w: 84, h: 12, kind: 'b', label: 'mud puddle' },
  pumpkin: { w: 46, h: 42, kind: 'j', label: 'pumpkin' },
  line: { w: 70, h: 56, kind: 's', label: 'washing line', box: { top: 56, h: 22 } },
  crate: { w: 52, h: 50, kind: 'j', label: 'crate' },
  oven: { w: 74, h: 78, kind: 'j', label: 'hot oven' },
  knife: { w: 22, h: 66, kind: 'j', label: 'carving knife' },
};

// How far ahead the generator keeps the world built (px past the right edge).
export const GEN_AHEAD = 1400;
// Corn appears in arcs over obstacles and in flat rows; feathers are rare.
export const CORN_ARC_CHANCE = 0.55;
export const FEATHER_EVERY_M = 420;
