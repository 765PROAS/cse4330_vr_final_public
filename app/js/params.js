// Catch latency experiment - adjustable parameters (implementation plan §3.7).
// Format from the CSE4330 HW4 params.js (via reuse/web/js/params.js); the values are new.
// Shared by the headset page (index.html) and the control page (control.html).
// serve.py relays numbers only, so every choice is stored as a number.
//
// Values marked (pilot) are starting values; they are fixed after the pilot (plan §9.3).

const DEFAULTS = {
  participant: 0,     // 0 = pilot, 1-9 = P1-P9
  task: 0,            // 0 = A multi drop sticks, 1 = B three-color catch
  hand: 0,            // headset controller used as the hand: 0 = right, 1 = left (M3)
  delayMs: 0,         // added hand latency; experiment levels 0 / 25 / 50 / 100 (decided 2026-11-23)
  predict: 0,         // constant-velocity prediction (extension, M7)
  blockNo: 0,         // planned block being run, 1-8 of CatchTrials.blockOrder (0 = a free block, no plan)
  running: 0,         // 1 while a block runs; the headset page does not reload meanwhile
  booth: 0,           // booth mode: no records, show scores (js/booth.js, 12-03)
  boothCycle: 0,      // booth mode: +1 on the control page starts the next visitor cycle
  practiceN: 2,       // practice trials per block. 3 -> 2 (12-03 headset rehearsal: blocks too long)
  trialsA: 6,         // task A sequences per block (6 sticks each). 8 -> 6 (12-03, same reason)
  trialsB: 8,         // task B throws per block. 12 -> 8 (12-03 headset rehearsal: blocks too long)
  rating: 0,          // 1-5 "did the hand feel late?", typed in after each block
  stickLen: 0.80,     // m (pilot). 0.80 with gScale 0.7: about 474 ms to catch (2026-11-30)
  stickGap: 0.15,     // m (pilot). 0.12 -> 0.15 (12-02): wider with the thicker sticks
  stickTolZ: 0.10,    // m, front-back catch reach from the stick axis (pilot). 0.07 (12-02) -> 0.10 (12-03): grabs judged short in depth; left-right stays radius + 2 cm
  stickR: 0.02,       // m, stick radius (pilot). 0.015 -> 0.02 (12-02): grabs that looked right missed
  stickInterval: 1.2, // s, lower bound of the gap between drops. 0.8 (pilot) -> 1.2 (12-06): 0 ms success was 50%
  gScale: 0.7,        // gravity scale, same for both tasks (pilot). 0.9 (11-20) -> 0.7 (11-30): moving sticks were uncatchable
  throwDist: 2.5,     // m, thrower distance (pilot)
  flightT: 1.1,       // s, flight time of a throw. 0.9 (pilot) -> 1.1 (12-06): time to catch after a late call
  spinRps: 0.5,       // rev/s. 2.0 -> 1.0 (12-03): task B was too hard; 1.0 -> 0.5 (12-06 re-pilot): the tips turn less around the press
  bScoring: 1,        // task B scoring: 0 = called tip within tipTol (old, strict), 1 = object + color (12-03)
  colorTie: 0.06,     // m, scoring 1: the called tip counts if at most this much farther than the nearest tip (12-06 re-pilot: 8 of 19 color errors within 6 cm)
  objTol: 0.25,       // m, scoring 1: the hand within this of the object center counts as caught. 0.15 -> 0.25 (12-03 rehearsal: near misses at 16-26 cm)
  bWindowMs: 100,     // ms, task B grab window (judgment b). 40 = old setting
  callDelay: 0.15,    // s from release to the color call (pilot); the shortest call delay since 12-06
  callJitter: 0.25,   // s, call = release + callDelay + U(0, callJitter) (12-06): the pilot started with the release
  tipTol: 0.06,       // m, arm-tip catch radius (pilot)
};

// [key, label, min, max, step, keys (+, -) or null]
const SLIDERS = [
  ['delayMs',       'Delay Δ (ms)',          0,    200,  25,    [']', '[']],
  ['participant',   'Participant (0=pilot)', 0,    9,    1,     null],
  ['rating',        'Block rating (1-5)',    0,    5,    1,     ['.', ',']],
  ['practiceN',     'Practice / block',      0,    5,    1,     null],
  ['trialsA',       'A sequences / block',   1,    20,   1,     null],
  ['trialsB',       'B throws / block',      1,    30,   1,     null],
  ['stickLen',      'Stick length (m)',      0.3,  1.0,  0.05,  null],
  ['stickGap',      'Stick gap (m)',         0.08, 0.22, 0.01,  null],
  ['stickR',        'Stick radius (m)',      0.01, 0.03, 0.0025, null],
  ['stickTolZ',     'Depth tolerance (m)',   0.04, 0.20, 0.005, null],
  ['stickInterval', 'Drop interval (s)',     0.4,  1.5,  0.1,   null],
  ['gScale',        'Gravity scale',         0.5,  1.0,  0.05,  null],
  ['throwDist',     'Throw distance (m)',    1.5,  3.0,  0.1,   null],
  ['flightT',       'Flight time (s)',       0.6,  1.4,  0.05,  null],
  ['spinRps',       'Spin (rev/s)',          0,    4,    0.25,  null],
  ['callDelay',     'Call delay (s)',        0,    0.5,  0.05,  null],
  ['callJitter',    'Call jitter (s)',       0,    0.5,  0.05,  null],
  ['tipTol',        'Tip radius (m)',        0.03, 0.10, 0.005, null],
  ['colorTie',      'Color tie (m)',         0,    0.15, 0.01,  null],
  ['objTol',        'Object radius (m)',     0.08, 0.40, 0.01,  null],
  ['bWindowMs',     'B grab window (ms)',    20,   200,  10,    null],
];

// Sliders that belong to one task (P.task: 0 = A, 1 = B). control.html shows only the chosen
// task's ones; sliders not listed (delay, participant, gravity scale, ...) are shared and always shown.
const TASK_OF = {
  trialsA: 0, stickLen: 0, stickGap: 0, stickR: 0, stickTolZ: 0, stickInterval: 0,
  trialsB: 1, throwDist: 1, flightT: 1, spinRps: 1, callDelay: 1, callJitter: 1, tipTol: 1, colorTie: 1, objTol: 1, bWindowMs: 1, bScoring: 1,
};

// [key, label, key]
const TOGGLES = [
  ['running', 'Block running', 'b'],
  ['predict', 'Prediction (ext.)', 'e'],
  ['booth',   'Booth mode', 'o'],
];

// [key, label, option labels, keys]
const CHOICES = [
  ['task', 'Task', ['A drop sticks', 'B 3-color catch'], ['1', '2']],
  ['hand', 'Hand', ['Right', 'Left'], ['r', 'l']],
  ['bScoring', 'B scoring', ['Tip only (old)', 'Object + color'], ['j', 'k']],
];

// M4 (2026-12-03): while a block runs every other parameter is locked (plan §3.7: the delay and the
// task change only between blocks). control.html greys them out; the headset ignores such a change
// and writes its own values back to serve.py.
const UNLOCKED_IN_BLOCK = ['running', 'rating'];
const lockedNow = (P, key) => !!P.running && !UNLOCKED_IN_BLOCK.includes(key);

// Keys used by the pages themselves (main.js): v self-test, p panel.
const RESERVED_KEYS = ['v', 'p'];

const keyLabel = k => ({ ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ' ': 'Space' }[k] || k);
