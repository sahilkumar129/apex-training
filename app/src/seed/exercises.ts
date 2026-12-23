import type { Exercise, LogKind } from '../core/types'
import { FOOT, KNEE, L_SHOULDER, R_SHOULDER, WRISTS } from './body'

const BOTH = [L_SHOULDER, R_SHOULDER]
type Extra = Partial<Omit<Exercise, 'id' | 'name' | 'log' | 'cues'>>
const ex = (id: string, name: string, log: LogKind, cues: string[], extra: Extra = {}): Exercise => ({
  id, name, log, cues, stress: [], sites: [], ...extra,
})

export const exercises: Exercise[] = [
  // ---- Preparation ----
  ex('prep-mobility', 'Daily prep: mobility', 'tick', [
    '2 rounds, 6–8 reps each unless noted', 'Side-lying thoracic windmills', 'Hip 90/90', 'Bench thoracic extension',
    'Knee-to-wall ankle rocks', 'All-fours wrist rockers', 'Doorway pec stretch, 30 s',
  ]),
  ex('prep-holds', 'Daily prep: activation holds', 'tick', [
    '2 rounds, slow and pain-free', 'Wrist holds with a band, 30 s', 'Dumbbell grip hold, 20 s', 'Pinch grip hold, 20 s',
    'Forearm wall slides with a loop band, 8 reps', 'Lying face down, W and T hold, 30 s',
    'Glute bridge with a ball squeeze, 30 s', 'Side-lying hip abduction hold, 30 s',
  ]),
  ex('strength-warm-up', 'Strength warm-up', 'tick', [
    'Foam rolling, 5–6 min', 'Foam-roller thoracic extension, 2 × 8', 'Banded pec and lat stretch, 2 × 30 s',
    'Banded screwdrivers, 2 × 8, 3 s hold at the end', 'Banded external and internal rotation holds, 2 × 30 s',
  ]),

  // ---- Mobility ----
  ex('open-book', 'Thoracic open book', 'reps', ['Side-lying, knees stacked at 90°', 'Rotate the top arm open with the breath; knees stay together'], { perSide: true }),
  ex('plank-down-dog', 'Plank to downward dog', 'reps', ['6–8 reps, slow', 'Use fists or handles if a wrist passes 2/10'], { stress: ['hands'], sites: [WRISTS] }),
  ex('band-pass-through', 'Banded shoulder pass-through', 'reps', ['6–8 reps with a light band and a wide grip', 'Ribs down; stop before any pinch'], { sites: BOTH }),
  ex('hip-switches', '90/90 hip switches', 'reps', ['Switch sides slowly, hands behind for support', 'Tall spine']),
  ex('windmill', 'Side-lying thoracic windmill', 'reps', ['Knees stacked; draw a slow, wide circle with the top arm', 'Follow the hand with the eyes'], { perSide: true }),
  ex('couch-stretch', 'Banded couch stretch', 'reps', ['Squeeze the back-leg glute and tuck the pelvis', 'No low-back arch'], { perSide: true }),
  ex('hip-ir', 'Banded all-fours hip internal rotation', 'reps', ['Thigh still; swing the foot out slowly', 'Pelvis level'], { perSide: true }),
  ex('inchworm', 'Inchworm', 'reps', ['Walk the hands out to a plank and back', 'Bend the knees as needed; ribs down'], { stress: ['hands'], sites: [WRISTS] }),
  ex('bench-t-ext', 'Bench thoracic extension', 'reps', ['Elbows on the bench, hands together, sit back', 'Ribs down; hold 3 s at the end']),
  ex('hamstring-3way', 'Banded 3-way hamstring stretch', 'reps', ['Straight up, across and out to the side', '3 s hold each; easy effort'], { perSide: true }),
  ex('childs-pose', "Child's pose lateral reach", 'reps', ['Walk both hands to one side, then the other', '15 s hold; breathe into the open side']),
  ex('greatest-stretch', "World's greatest stretch", 'reps', ['Long lunge, elbow towards the floor, then rotate and reach up', 'Move slowly between positions'], { perSide: true }),
  ex('easy-mobility', 'Gentle full-body mobility', 'tick', ['Unforced holds: deep squat, shoulder flexion, hip flexor, thoracic rotation', '3–5 × 45–60 s each with easy breathing', 'No loaded or end-range work']),

  // ---- Activation and holds ----
  ex('serratus-slide', 'Serratus wall slide', 'reps', ['Reach long at the top', 'Ribs down'], { sites: BOTH }),
  ex('side-er', 'Side-lying external rotation', 'reps', ['Elbow on the side, slow lowering', 'Light load; stop before any pinch'], { stress: ['shoulder'], sites: BOTH, perSide: true, loadable: true }),
  ex('prone-yt', 'Prone Y-T hold', 'hold', ['20–30 s; thumbs up', 'Lift from the shoulder blades, neck long'], { stress: ['shoulder'], sites: BOTH, loadable: true }),
  ex('prone-w', 'Prone W hold', 'hold', ['20–30 s; squeeze the shoulder blades back and down', 'Neck long'], { stress: ['shoulder'], sites: BOTH }),
  ex('glute-bridge', 'Glute bridge hold', 'hold', ['Band above the knees; press out lightly', 'Ribs down, no low-back arch']),
  ex('scap-push-up', 'All-fours scapular push-up', 'hold', ['Slow reps with straight elbows', 'Only the shoulder blades move'], { stress: ['hands'], sites: [WRISTS] }),
  ex('band-row-er', 'Banded row to external rotation', 'reps', ['Row first, then rotate', 'Light band; stop before any pinch'], { stress: ['shoulder'], sites: BOTH }),
  ex('copenhagen', 'Copenhagen plank', 'hold', ['Short lever: knee supported, not the foot', 'Hips level'], { sites: [KNEE], perSide: true }),
  ex('clamshell', 'Side-lying clamshell', 'reps', ['Pelvis still; heels together'], { perSide: true }),
  ex('wall-slide-lift', 'Wall slide with lift-off', 'reps', ['Hold each lift-off for 3 s', 'Ribs down'], { sites: BOTH }),
  ex('band-walk', 'Lateral band walk', 'reps', ['Soft knees, toes forward', 'Constant band tension'], { perSide: true }),
  ex('ham-bridge', 'Hamstring bridge hold', 'hold', ['30–45 s with the band', 'Heels further away than a glute bridge; hips level'], { stress: ['hamstring'] }),

  // ---- Strength ----
  ex('row', 'Chest-supported row', 'reps', ['Pull the elbows to the hips', 'Chest stays on the pad'], { stress: ['shoulder'], sites: BOTH, loadable: true, home: 'Lie face down on a bench or firm bed edge' }),
  ex('goblet-squat', 'Goblet squat', 'reps', ['Slow lowering, pain-free depth', 'Knees follow the toes'], { sites: [KNEE], loadable: true, home: 'Loaded backpack, slower lowering' }),
  ex('db-bench', 'Dumbbell bench press', 'reps', ['Neutral grip if it feels better', 'Stop short of any shoulder pinch'], { stress: ['shoulder'], sites: [...BOTH, WRISTS], loadable: true }),
  ex('rdl', 'Romanian deadlift', 'reps', ['Hinge from the hips, back long', 'Stop where the hamstrings stop you'], { stress: ['hamstring'], loadable: true, home: 'Loaded backpack, slower lowering' }),
  ex('pallof', 'Pallof press', 'reps', ['Ribs down; do not let the band turn you'], { perSide: true, loadable: true, home: 'Band version' }),
  ex('serratus-punch', 'Serratus punch', 'reps', ['Straight elbow; reach to the ceiling'], { sites: BOTH, loadable: true }),
  ex('calf-raise', 'Standing calf raise', 'reps', ['Full height, slow lowering'], { loadable: true, pathId: 'athletic' }),
  ex('pulldown', 'Neutral lat pulldown', 'reps', ['Neutral grip', 'Ribs down; no leaning back'], { stress: ['shoulder'], sites: BOTH, loadable: true, home: 'Band pulldown' }),
  ex('split-squat-hold', 'Split squat hold', 'hold', ['Knee over the second toe; pain-free depth'], { sites: [KNEE], perSide: true, loadable: true }),
  ex('half-kneel-press', 'Half-kneeling shoulder press', 'reps', ['Glute tight, ribs down', 'Light; stop before a pinch'], { stress: ['shoulder'], sites: [...BOTH, WRISTS], perSide: true, loadable: true }),
  ex('hip-thrust-hold', 'Hip thrust hold', 'hold', ['Shins vertical, ribs down', 'Hold level at the top'], { loadable: true, home: 'Loaded backpack on the hips' }),
  ex('leg-curl', 'Seated leg curl', 'reps', ['Slow lowering'], { stress: ['hamstring'], loadable: true, home: 'Heel slides on a smooth floor, or a band curl' }),
  ex('dead-bug', 'Dead bug', 'reps', ['Low back stays down', 'Breathe out as the leg goes away']),
  ex('low-high-press', 'Low-to-high cable press', 'reps', ['Finish with a reach', 'Ribs down'], { stress: ['shoulder'], sites: BOTH, perSide: true, loadable: true, home: 'Band version' }),
  ex('lateral-squat-hold', 'Lateral squat hold', 'hold', ['Sit back into the bent hip; the other leg stays straight'], { sites: [KNEE], perSide: true, loadable: true }),
  ex('rear-delt', 'Rear delt fly', 'reps', ['Light; lead with the elbows'], { stress: ['shoulder'], sites: BOTH, loadable: true, home: 'Lie face down on a bench or firm bed edge' }),
  ex('good-morning', 'Good morning', 'reps', ['Soft knees, long back'], { stress: ['hamstring'], loadable: true, home: 'Loaded backpack, slower lowering' }),
  ex('side-plank', 'Side plank', 'hold', ['30–45 s', 'Straight line from shoulder to knee or foot'], { perSide: true }),
  ex('hip-adduction', 'Standing cable hip adduction', 'reps', ['Stand tall; slow return'], { perSide: true, loadable: true, home: 'Band version' }),
  ex('face-pull', 'Face pull', 'reps', ['Pull to the eyebrows, elbows high', 'Light; includes external rotation'], { stress: ['shoulder'], sites: BOTH, loadable: true, home: 'Band version' }),
  ex('seated-calf', 'Seated calf raise', 'reps', ['Full height, slow lowering'], { loadable: true, pathId: 'athletic' }),
  ex('tib-raise', 'Shin raise', 'reps', ['Back on a wall; toes to shins'], { pathId: 'athletic' }),

  // ---- Neck and foot ----
  ex('chin-nod', 'Chin nod', 'reps', ['Small nod, hold 5 s', 'Neck long']),
  ex('neck-4way', 'Neck holds, four directions', 'hold', ['Gentle push into the hand; no movement']),
  ex('short-foot', 'Short-foot hold', 'reps', ['Shorten the arch without curling the toes'], { perSide: true }),
  ex('balance', 'Single-leg balance', 'hold', ['Barefoot, knee soft'], { perSide: true }),

  // ---- Pike and pancake ----
  ex('quad-lock', 'Quad-lock heel lift', 'reps', ['Sit with legs straight and tighten the thighs', 'Lift the heels without bending the knees'], { pathId: 'pike', clearanceId: 'pike' }),
  ex('strap-stretch', 'Strap hamstring stretch', 'hold', ['Knee straight, other leg flat', 'Push the heel into the strap for 5 s, relax, go a little further; repeat', '6–7/10 stretch; stop for tingling or numbness'], { stress: ['hamstring'], perSide: true, pathId: 'pike', clearanceId: 'pike' }),
  ex('raised-pike', 'Raised seated pike', 'hold', ['Tip from the pelvis, not the back; knees locked', 'Stop for a pinch at the front of the hip'], { stress: ['hamstring'], pathId: 'pike', clearanceId: 'pike' }),
  ex('leg-lift-off', 'Active leg-raise lift-off', 'reps', ['Raise the leg with the strap, then lift it off the strap', 'Knee straight; 2 s hold'], { perSide: true, pathId: 'pike', clearanceId: 'pike' }),
  ex('compression', 'Compression lift', 'reps', ['Hands beside the thighs, lift the feet', 'Start with bent knees or hands on blocks'], { pathId: 'pike', clearanceId: 'pike' }),
  ex('bent-pancake', 'Bent-to-straight pancake', 'reps', ['Slow and light', 'Tip the pelvis forward with bent knees, then straighten towards your limit'], { pathId: 'pike', clearanceId: 'pike' }),
  ex('pancake', 'Seated pancake', 'hold', ['Tip from the pelvis; knees up'], { stress: ['hamstring'], pathId: 'pike', clearanceId: 'pike' }),
  ex('straddle', 'Straddle width work', 'hold', ['Slow; widen a little at a time'], { pathId: 'pike', clearanceId: 'pike' }),

  // ---- Rope ----
  ex('rope-basics', 'Rope: basics', 'time', ['Boxer step, relaxed high knees, straddles, swing open, swing cross', 'Quiet, low contacts'], { stress: ['impact'], sites: [KNEE, FOOT], clearanceId: 'rope' }),
  ex('rope-footwork', 'Rope: footwork', 'time', ['One new step at a time; learn it without the rope first', 'Stop for the day if anything hurts'], { stress: ['impact'], sites: [KNEE, FOOT], pathId: 'rope', clearanceId: 'rope' }),
  ex('rope-flow', 'Rope: free flow', 'time', ['Mix only steps you already own', 'Finish while it still looks good'], { stress: ['impact'], sites: [KNEE, FOOT], clearanceId: 'rope' }),
  ex('rope-handling', 'Rope handling, no jumping', 'time', ['Side swings, arm crosses, open and cross transitions']),
  ex('double-unders', 'Double-unders', 'time', ['Short sets; stop when landings get loud'], { stress: ['impact'], sites: [KNEE, FOOT], pathId: 'athletic', clearanceId: 'reactive' }),

  // ---- Locomotion ----
  ex('ostrich', 'Ostrich walk', 'distance', ['Soft knees, hands near the ankles; breathe out as you fold', 'Easy stretch, 5/10 at most', 'Straight knees with fingertips, then palms, then elbows down is a later version and counts as hamstring work'], { pathId: 'locomotion', clearanceId: 'hands-free-walks' }),
  ex('duck', 'High duck walk', 'distance', ['Staggered squat, chest tall, pain-free depth', 'Opposite arm and leg move together', 'Stop if a knee passes 2/10'], { sites: [KNEE], pathId: 'locomotion', clearanceId: 'hands-free-walks' }),
  ex('horse-walk', 'Horse walk', 'distance', ['Wide horse stance, hands free', 'Shift the weight from side to side as you move forward', 'Work towards thighs parallel to the floor, as far as the knee allows'], { sites: [KNEE], pathId: 'locomotion', clearanceId: 'horse-walk' }),
  ...['Bear', 'Ape', 'Monkey'].map((n) =>
    ex(`${n.toLowerCase()}-walk`, `${n} walk`, 'distance', ['Short lengths', 'Raised surface or fists if that is more comfortable'], { stress: ['hands'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'hand-walks' }),
  ),
  ex('crab-walk', 'Crab walk', 'distance', ['Short lengths; chest open'], { stress: ['hands'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'crab-bridge' }),
  ex('bridge', 'Bridge', 'hold', ['Push the chest over the hands', 'Glutes partly on; short, easy breaths'], { stress: ['hands'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'crab-bridge' }),
  ex('lizard-walk', 'Lizard walk', 'distance', ['Opposite hand and foot forward, then one push-up', 'The back knee may touch down, the front one may not'], { stress: ['hands', 'shoulder'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'lizard-walk' }),
  ex('low-lizard', 'Low lizard walk', 'distance', ['Stay close to the floor with bent elbows', 'Hips low the whole way'], { stress: ['hands', 'shoulder'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'lizard-walk' }),
  ex('bridge-walk', 'Bridge walk', 'distance', ['Only with a solid 30 s bridge', 'Lead with the chest; medium, controlled steps; rest when needed'], { stress: ['hands', 'shoulder'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'crab-bridge' }),
  ex('handstand-walk', 'Handstand walk', 'distance', ['Kick up with split legs and step forward', 'Later: circle the opposite leg, then elbow to knee'], { stress: ['hands', 'shoulder'], sites: [WRISTS, ...BOTH], pathId: 'locomotion', clearanceId: 'handstand' }),
  ex('frog-hop', 'Frog hops', 'reps', ['Only after three comfortable weeks of hand walks', 'Hands down first; land softly'], { stress: ['hands', 'impact'], sites: [WRISTS, ...BOTH, KNEE, FOOT], pathId: 'athletic', clearanceId: 'reactive' }),

  // ---- Coordination ----
  ex('juggling', 'Juggling', 'time', ['Move on at about 20 clean catches in a row', 'Light balls, underhand'], { pathId: 'coordination', clearanceId: 'balls' }),
  ex('wall-ball', 'Wall ball rebound', 'time', ['Light ball, underhand or chest height', 'Move on at about 20 clean catches in a row'], { pathId: 'coordination', clearanceId: 'balls' }),
  ex('stick-balance', 'Stick balance on a fingertip', 'time', ['Look at the top of the stick and move the feet under it', 'Start with 10 s; hand below shoulder height'], { pathId: 'coordination' }),

  // ---- Athletic ----
  ex('landing-drop', 'Landing drop, feet on the floor', 'reps', ['Drop quickly into the landing shape', 'Two legs, then split stance, then one leg'], { sites: [KNEE], pathId: 'athletic', clearanceId: 'landing' }),
  ex('low-box-jump', 'Low box jump, step down', 'reps', ['20–30 cm box; land quietly', 'Always step down'], { stress: ['impact'], sites: [KNEE, FOOT], pathId: 'athletic', clearanceId: 'low-box' }),
  ex('lateral-jump', 'Lateral and forward jumps', 'reps', ['Small jumps; hold each landing for 2 s'], { stress: ['impact'], sites: [KNEE, FOOT], pathId: 'athletic', clearanceId: 'lateral-jumps' }),
  ex('pogo', 'Pogo jumps', 'reps', ['Stiff ankles, quiet contacts'], { stress: ['impact'], sites: [KNEE, FOOT], pathId: 'athletic', clearanceId: 'reactive' }),
  ex('sprint', 'Sprint build-up', 'distance', ['Flat ground; 70% effort first', 'Stop when speed drops'], { stress: ['impact', 'hamstring'], sites: [KNEE, FOOT], askEffort: true, pathId: 'athletic', clearanceId: 'sprints' }),

  // ---- Engine ----
  ex('easy-aerobic', 'Easy aerobic', 'time', ['Walk, easy treadmill, or gym bike with legs only', 'You can speak in full sentences', 'No running'], { askEffort: true, clearanceId: 'easy-aerobic' }),
  ex('walk', 'Walk', 'time', ['Easy pace'], {}),
  ex('steep-walk', 'Steep treadmill intervals', 'time', [
    '10–12% incline at 5–6 km/h, hands off the rails', 'Too easy: raise the incline first (up to 15%), then the speed',
    'Stop for chest pain, fainting or unusual breathlessness and get medical advice',
  ], { stress: ['hard'], sites: [KNEE], askEffort: true, clearanceId: 'treadmill', home: 'Walk up a steep hill and come down gently, or do an easy walk instead' }),

  // ---- Calisthenics and acrobatics, for later ----
  ex('body-row', 'Body row', 'reps', ['Body straight'], { stress: ['shoulder'], sites: BOTH, pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('supported-hang', 'Supported hang', 'hold', ['Feet help as much as needed'], { stress: ['shoulder'], sites: BOTH, pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('incline-push-up', 'Incline push-up', 'reps', ['Ribs down; handles if the wrists prefer them'], { stress: ['hands', 'shoulder'], sites: [...BOTH, WRISTS], pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('pull-up', 'Pull-up', 'reps', ['Full range'], { stress: ['shoulder'], sites: BOTH, loadable: true, pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('push-up', 'Push-up', 'reps', ['Full range, body straight'], { stress: ['hands', 'shoulder'], sites: [...BOTH, WRISTS], pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('support-hold', 'Support hold', 'hold', ['Elbows straight, shoulders down'], { stress: ['hands', 'shoulder'], sites: [...BOTH, WRISTS], pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('l-sit', 'L-sit', 'hold', ['Knees straight or tucked'], { stress: ['hands'], sites: [WRISTS], pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('wall-handstand', 'Wall handstand', 'hold', ['Chest to wall; long line'], { stress: ['hands', 'shoulder'], sites: [...BOTH, WRISTS], pathId: 'calisthenics', clearanceId: 'handstand' }),
  ex('dip', 'Dip', 'reps', ['Pain-free depth'], { stress: ['hands', 'shoulder'], sites: [...BOTH, WRISTS], loadable: true, pathId: 'calisthenics', clearanceId: 'calisthenics' }),
  ex('forward-roll', 'Forward roll', 'reps', ['On mats, ideally with a coach'], { stress: ['hands'], sites: [...BOTH, WRISTS], pathId: 'acrobatics', clearanceId: 'acrobatics' }),
  ex('cartwheel', 'Cartwheel', 'reps', ['On mats, ideally with a coach'], { stress: ['hands'], sites: [...BOTH, WRISTS], pathId: 'acrobatics', clearanceId: 'acrobatics' }),
  ex('round-off', 'Round-off', 'reps', ['On mats, ideally with a coach'], { stress: ['hands', 'impact'], sites: [...BOTH, WRISTS, KNEE], pathId: 'acrobatics', clearanceId: 'acrobatics' }),
]
