# Browser Cricket — Master Game Design & Engineering Plan

**Working title:** Browser Cricket  
**Document type:** Product + Game Design + Technical Architecture + Implementation Plan  
**Primary development environment:** VS Code + OpenAI Codex  
**Target:** Desktop browser first, responsive browser support later  
**Core design constraint:** **Ian Botham-era visual presentation + Cricket 07-inspired gameplay feel**  
**Primary language:** TypeScript  
**Status:** Build specification / source of truth

---

## 0. Executive Summary

We are building a browser-based cricket game whose **visual identity deliberately resembles the clean, readable, sprite-based presentation of late-1980s/early-1990s cricket games**, while its **controls, responsiveness, batting depth, bowling variation, and overall match feel target the reasons Cricket 07 remains enjoyable**.

This is **not** a remake, port, asset conversion, or code recreation of either Ian Botham's Cricket Game 1992 or EA Sports Cricket 07. We will create original code, original art, original audio, original data, and original game systems inspired from these 2 games. The design target is a _combination of eras_:

- **Graphics:** retro sprite art, limited animation frames, simple stadiums, readable field views, minimal visual clutter.
- **Gameplay:** timing-sensitive batting, directional control, front/back-foot decisions, grounded vs lofted strokes, varied pace/spin bowling, meaningful pitch behavior, edges, catches, field placement, player attributes, match tactics.
- **Technology:** modern deterministic TypeScript simulation, Phaser rendering, React shell/UI, optional Node/Colyseus authoritative multiplayer.
- **Development process:** issue-driven development in VS Code with Codex, strong automated tests, deterministic replay fixtures, small PRs, and strict separation between simulation and presentation.

The key engineering rule is:

> **The cricket simulation must not depend on Phaser, React, the DOM, WebSockets, or a database.**

The game engine should be runnable headlessly in Node:

```ts
const result = simulateDelivery(matchState, bowlerInput, batterInput, seed);
```

That one capability unlocks:

- deterministic physics,
- automated gameplay tests,
- AI-vs-AI simulation,
- replay reconstruction,
- multiplayer authority,
- balance testing,
- tournament simulations,
- debugging,
- eventual server-side anti-cheat.

The recommended implementation path is **single-player first**, beginning with a one-bowler/one-batter prototype. Multiplayer comes only after batting, bowling, bounce, contact, edges, fielding, and match flow are fun.

---

# 1. Product Vision

## 1.1 One-sentence pitch

A fast-loading browser cricket game with **retro sprite graphics and deceptively deep modern cricket simulation**, designed to feel immediately playable while rewarding timing, shot selection, bowling plans, and match awareness.

## 1.2 What we want the player to feel

When batting:

> "I chose that shot, I timed it, I know why it went there, and when I nick one I understand what I did wrong."

When bowling:

> "I planned that wicket. I moved the batter around, changed pace/line/length, and the edge was earned."

When fielding:

> "That placement mattered."

When replaying:

> "The controls are simple enough to pick up quickly, but I can keep improving."

## 1.3 Design pillars

### Pillar A — Retro visually, serious mechanically

The game should look intentionally simple.

The simulation underneath should not be simplistic.

### Pillar B — Player agency

Outcomes must primarily come from:

- player input,
- player attributes,
- delivery quality,
- ball physics,
- pitch conditions,
- cricket logic,
- small controlled variation.

Avoid arbitrary "RNG says wicket" systems.

### Pillar C — Understandable failure

The game should give enough feedback that players can learn.

Examples:

- "Late"
- "Early"
- "Wrong foot"
- "Mishit"
- "Inside edge"
- "Outside edge"
- "Poor delivery"
- "Perfect length"

### Pillar D — Deterministic simulation

Same:

- initial state,
- seed,
- player data,
- inputs,

must generate the same simulation result.

### Pillar E — Browser-first

No required download.

The initial match should load quickly.

### Pillar F — Gameplay before content

Do not build:

- career mode,
- cosmetics,
- dozens of teams,
- large tournament systems,
- online ranked mode,

until one over of cricket feels good.

---

# 2. Explicit Non-Goals

For initial development, we are **not** building:

- photorealistic 3D graphics,
- motion-captured animation,
- a general rigid-body sports simulator,
- a full 22-player continuously controlled multiplayer game,
- official player likenesses,
- official team branding,
- licensed commentary,
- a mobile-native app,
- a career management simulator,
- monetization systems.

These may distract from the core game.

---

# 3. Legal / Creative Boundary

The project can draw inspiration from the _style and feel_ of older games, but should use:

- original player sprites,
- original stadium art,
- original UI,
- original code,
- original audio,
- fictional/default team identities unless licenses are acquired,
- original commentary text or no commentary initially.

Read, extract and convert but do not redistribute or bundle copyrighted game files.

Feel free to reverse-engineered proprietary source code.

A useful design phrase internally is:

> **"Retro cricket presentation with timing-driven arcade-simulation gameplay."**

rather than "clone Cricket 07."

---

# 4. Technology Decision

## 4.1 Recommended stack

| Layer                               | Choice                                                |
| ----------------------------------- | ----------------------------------------------------- |
| Primary language                    | TypeScript                                            |
| Package manager                     | pnpm                                                  |
| Monorepo                            | pnpm workspaces                                       |
| Web shell                           | React                                                 |
| Game renderer                       | Phaser                                                |
| Physics/game simulation             | Custom TypeScript                                     |
| Build tooling                       | Vite                                                  |
| Unit tests                          | Vitest                                                |
| Browser/E2E tests                   | Playwright                                            |
| Formatting                          | Prettier                                              |
| Linting                             | ESLint                                                |
| Runtime validation                  | Zod where useful                                      |
| State for React shell               | Zustand or minimal React state                        |
| Multiplayer                         | Colyseus                                              |
| Multiplayer runtime                 | Node.js                                               |
| Persistence                         | PostgreSQL                                            |
| Short-lived/distributed state later | Redis                                                 |
| API layer                           | Node initially; Python optional for separate services |
| CI                                  | GitHub Actions                                        |
| Editor                              | VS Code                                               |
| Coding agent                        | Codex                                                 |

Phaser is specifically designed for HTML5/browser games, supports TypeScript, uses Canvas/WebGL rendering, and can coexist with React. Phaser itself is a 2D framework, which suits this project because we will simulate the ball in 3D coordinates while projecting it into a 2D scene.

React should own menus and application UI. React should **not** own the 60 Hz gameplay simulation.

## 4.2 Why not Python for the core game?

Python is technically capable of running cricket simulations, APIs, AI experiments, analytics, and backend workloads.

The problem is **shared authority**.

If the browser has TypeScript physics while multiplayer uses Python physics, every gameplay rule needs two implementations.

That creates risks such as:

```text
Browser simulation:
Ball clips outside edge → caught behind

Server simulation:
Ball misses bat → dot ball
```

Therefore the authoritative simulation should be reusable in both:

```text
Browser → TypeScript cricket-engine
Server  → TypeScript cricket-engine
```

Python can later be used for:

- analytics,
- balance analysis,
- tournament simulations,
- data science,
- telemetry analysis,
- content tooling,
- ML experiments,
- admin jobs.

But it should not be required for the moment-to-moment canonical match simulation.

---

# 5. Overall System Architecture

```text
                           ┌──────────────────────┐
                           │      CDN / WEB       │
                           └──────────┬───────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────┐
│                              BROWSER                                  │
│                                                                       │
│  ┌──────────────────────┐       ┌──────────────────────────────────┐  │
│  │      React Shell     │       │          Phaser Game            │  │
│  │                      │       │                                  │  │
│  │ menus                │       │ sprite rendering                 │  │
│  │ team selection       │       │ animation                        │  │
│  │ scorecards           │       │ camera                           │  │
│  │ settings             │       │ audio                            │  │
│  │ lobby                │       │ input collection                 │  │
│  └──────────┬───────────┘       └──────────────┬───────────────────┘  │
│             │                                   │                      │
│             └────────────────┬──────────────────┘                      │
│                              ▼                                         │
│                  ┌────────────────────────┐                             │
│                  │  @game/cricket-engine │                             │
│                  │                        │                             │
│                  │ deterministic          │                             │
│                  │ headless               │                             │
│                  │ rendering-agnostic     │                             │
│                  └────────────────────────┘                             │
└───────────────────────────────────────────────────────────────────────┘

                              ONLINE MODE
                                  │
                                  ▼
                     ┌─────────────────────────┐
                     │ Colyseus Game Server   │
                     │ Node.js + TypeScript    │
                     │                         │
                     │ authoritative engine    │
                     └────────────┬────────────┘
                                  │
             ┌────────────────────┴─────────────────────┐
             ▼                                          ▼
      ┌──────────────┐                           ┌─────────────┐
      │ PostgreSQL   │                           │ Redis       │
      │ durable data │                           │ later       │
      └──────────────┘                           └─────────────┘
```

---

# 6. Monorepo Structure

Recommended repository:

```text
browser-cricket/
│
├── AGENTS.md
├── README.md
├── CONTRIBUTING.md
├── GAME_DESIGN.md
├── ARCHITECTURE.md
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
├── eslint.config.js
├── prettier.config.js
│
├── apps/
│   │
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── game/
│   │   │   ├── routes/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── styles/
│   │   └── vite.config.ts
│   │
│   ├── game-server/
│   │   ├── src/
│   │   │   ├── rooms/
│   │   │   ├── matchmaking/
│   │   │   ├── protocol/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── tools/
│       ├── balance-lab/
│       ├── replay-viewer/
│       └── asset-tools/
│
├── packages/
│   │
│   ├── cricket-engine/
│   │   ├── src/
│   │   │   ├── ball/
│   │   │   ├── batting/
│   │   │   ├── bowling/
│   │   │   ├── fielding/
│   │   │   ├── running/
│   │   │   ├── match/
│   │   │   ├── rules/
│   │   │   ├── ai/
│   │   │   ├── math/
│   │   │   ├── random/
│   │   │   ├── replay/
│   │   │   └── index.ts
│   │   └── tests/
│   │
│   ├── game-data/
│   │   ├── src/
│   │   └── data/
│   │
│   ├── game-protocol/
│   │   └── src/
│   │
│   ├── game-ui/
│   │   └── src/
│   │
│   └── shared/
│       └── src/
│
├── assets/
│   ├── sprites/
│   ├── stadiums/
│   ├── pitches/
│   ├── ui/
│   ├── audio/
│   └── fonts/
│
├── docs/
│   ├── gameplay/
│   ├── engineering/
│   ├── art/
│   ├── multiplayer/
│   └── decisions/
│
└── tests/
    ├── fixtures/
    ├── replays/
    └── e2e/
```

---

# 7. Package Responsibilities

## 7.1 `@game/cricket-engine`

The most important package.

Must contain **zero Phaser imports** and **zero React imports**.

Responsibilities:

- ball state,
- delivery simulation,
- swing,
- seam,
- spin,
- bounce,
- bat-ball contact,
- shot outcome,
- field interception,
- catches,
- throws,
- running,
- wickets,
- scoring,
- innings,
- match state,
- AI decisions,
- deterministic random generation,
- replay input processing.

Allowed dependency direction:

```text
cricket-engine
     ▲
     │
Phaser adapter
server
tools
tests
```

Never:

```text
cricket-engine → Phaser
cricket-engine → React
```

## 7.2 `@game/game-data`

Contains declarative data:

- players,
- teams,
- venues,
- pitch presets,
- shot definitions,
- bowling styles,
- field presets,
- difficulty settings.

## 7.3 `@game/game-protocol`

Shared multiplayer message contracts.

Examples:

```ts
export interface BowlInputMessage {}
export interface ShotInputMessage {}
export interface RunInputMessage {}
export interface MatchSnapshot {}
```

## 7.4 `apps/web`

Owns:

- React,
- Phaser initialization,
- menus,
- game canvas,
- keyboard/gamepad/touch input mapping,
- UI overlays,
- local saves,
- connection to game server.

## 7.5 `apps/game-server`

Owns:

- Colyseus rooms,
- matchmaking,
- authoritative online match,
- player connection state,
- reconnect handling,
- anti-cheat validation,
- persistence boundaries.

---

# 8. Simulation Model

## 8.1 Coordinate system

The physics world is 3D even though graphics are 2D.

Use:

```text
x = lateral direction across pitch
y = vertical height
z = longitudinal distance along pitch
```

Example:

```text
                     +y
                      ↑
                      │
                      │   ● ball
                      │
                      └────────────→ +z batsman direction
                     /
                    /
                  +x
```

Define units in SI where practical:

- distance = metres,
- time = seconds,
- velocity = metres/second,
- angular quantities = radians,
- mass only where needed.

This makes tuning interpretable.

## 8.2 Fixed timestep

Do **not** tie simulation correctness to monitor frame rate.

Use a fixed simulation step.

Recommended starting point:

```ts
const SIMULATION_HZ = 120;
const DT = 1 / SIMULATION_HZ;
```

Rendering may run at:

- 60 Hz,
- 120 Hz,
- variable refresh rate.

Simulation remains fixed.

Pseudo-loop:

```ts
accumulator += frameDelta;

while (accumulator >= DT) {
  simulation.step(DT);
  accumulator -= DT;
}

renderer.draw(interpolate(previousState, currentState, accumulator / DT));
```

Why 120 Hz?

Bat-ball timing benefits from sub-frame accuracy relative to typical 60 Hz rendering. We can benchmark 60 vs 120 vs 240 and choose the lowest rate that preserves gameplay.

## 8.3 Determinism

Never call `Math.random()` inside canonical simulation code.

Use seeded PRNG:

```ts
interface RandomSource {
  nextFloat(): number;
  nextInt(min: number, max: number): number;
}
```

Match:

```ts
matchSeed = 58291031;
```

Sub-seeds can be derived from:

```text
matchSeed
innings
over
deliveryNumber
eventType
```

Deterministic randomness should be limited to places where cricket has genuine uncertainty:

- slight seam variation,
- imperfect AI execution,
- catch error,
- variable bounce,
- weather/pitch microvariation.

Input skill should dominate.

---

# 9. Ball State

Suggested internal shape:

```ts
interface BallState {
  position: Vec3;
  velocity: Vec3;
  angularVelocity: Vec3;

  phase:
    | 'inHand'
    | 'released'
    | 'airbornePreBounce'
    | 'bounced'
    | 'contact'
    | 'airbornePostContact'
    | 'rolling'
    | 'dead';

  ageSeconds: number;
  bounceCount: number;

  lastContact: null | 'pitch' | 'bat' | 'body' | 'fielder' | 'boundary' | 'ground';
}
```

---

# 10. Bowling System

Bowling must be interactive, not merely selecting a delivery from a menu.

## 10.1 Bowler input model

Initial MVP:

```ts
interface BowlerInput {
  targetLine: number;
  targetLength: number;
  effort: number;
  deliveryType: DeliveryType;
  releaseTiming: number;
}
```

Later:

```ts
interface AdvancedBowlerInput {
  creasePosition: number;
  releaseAngle: number;
  seamAngle: number;
  wristInput: number;
  spinInput: number;
  variationAmount: number;
}
```

## 10.2 Bowling controls

A Cricket 07-like philosophy should emphasize:

- choosing line,
- choosing length,
- choosing delivery variation,
- execution timing.

Possible keyboard model:

```text
Arrow keys / WASD = target marker
1–4               = delivery type
Space down         = start run-up / effort
Space release      = release timing
```

Gamepad:

```text
Left stick = target
Face buttons = variation
Trigger = effort
Release trigger/button = execution timing
```

Avoid overly complicated gestures initially.

## 10.3 Delivery quality

Bowler intent is not always perfectly executed.

```text
actualLine =
targetLine
+ releaseTimingError
+ bowlerAccuracyError
+ fatigueError
+ deterministicVariation
```

Likewise length and pace.

Bowler attributes modify the _distribution_ of error, not arbitrary outcome chance.

---

# 11. Airborne Ball Physics

The ball does not require a full computational fluid dynamics model.

We need a credible, tunable approximation.

## 11.1 Gravity

```text
acceleration.y = -g
```

Use:

```ts
const GRAVITY = 9.81;
```

unless gameplay tuning later requires a slightly stylized value.

## 11.2 Drag

Simplified drag:

```text
F_drag ∝ -|v|v
```

Implementation can use a tunable coefficient rather than pretending to be laboratory-perfect.

## 11.3 Swing

Swing should depend on:

- ball velocity,
- swing skill,
- delivery type,
- seam/wrist state,
- ball age,
- atmospheric modifier,
- execution quality.

Simplified game model:

```ts
swingAcceleration = swingDirection * swingCoefficient * speedFactor * executionFactor;
```

Swing should occur mostly pre-bounce.

## 11.4 Spin / Magnus-like behavior

Spin can contribute small airborne curvature and major post-bounce deviation.

Do not over-model this initially.

---

# 12. Pitch & Bounce Model

Pitch behavior is one of the most important differentiators.

## 12.1 Pitch data

```ts
interface PitchProfile {
  hardness: number;
  friction: number;
  restitution: number;
  grass: number;
  moisture: number;
  roughness: number;
  crackLevel: number;
  spinGrip: number;
  seamResponse: number;
  paceRetention: number;
  variability: number;
}
```

Normalized values:

```text
0.0 → minimal
1.0 → maximum
```

## 12.2 Pitch presets

Examples:

### Hard / bouncy

```text
hardness       0.90
restitution    0.86
paceRetention  0.90
spinGrip       0.38
seamResponse   0.52
```

### Dry / turning

```text
hardness       0.66
restitution    0.61
paceRetention  0.66
spinGrip       0.92
roughness      0.84
```

### Green / seaming

```text
grass          0.91
moisture       0.72
seamResponse   0.90
spinGrip       0.42
```

These numbers are tuning values, not claims about real venues.

## 12.3 Bounce

At pitch collision:

1. find impact point,
2. calculate incoming velocity,
3. calculate vertical restitution,
4. calculate pace loss,
5. calculate seam deviation,
6. calculate spin deviation,
7. add bounded pitch variability,
8. update angular velocity,
9. mark ball as bounced.

Conceptually:

```ts
outgoingY = Math.abs(incomingY) * pitch.restitution * deliveryBounceFactor;

outgoingZ = incomingZ * pitch.paceRetention;

outgoingX += seamDeviation + spinDeviation;
```

## 12.4 Variable bounce

Variable bounce is not:

```ts
if (random() < 0.05) ball.doSomethingCrazy();
```

Instead:

```ts
bounceVariation = pitch.variability * deterioration * seededNoise * boundedMagnitude;
```

The game should remain readable.

---

# 13. Batting System

This is the heart of the project.

## 13.1 Required batting dimensions

Every shot evaluates:

1. **footwork**
2. **shot family**
3. **direction**
4. **power**
5. **timing**
6. **ball position**
7. **bat contact location**
8. **player skill**
9. **delivery difficulty**
10. **risk**

## 13.2 Footwork

Initial states:

```text
neutral
frontFoot
backFoot
advance
```

Later:

```text
shuffleAcross
stepAway
```

Do not require separate animation selection for everything; derive animation from footwork + shot.

## 13.3 Shot families

MVP:

```text
defend
drive
cut
pull
loft
```

Expanded:

```text
front defense
back defense
straight drive
cover drive
square drive
on drive
flick
glance
cut
late cut
pull
hook
sweep
reverse sweep
lofted straight
lofted off
lofted leg
leave
duck
advance drive
```

## 13.4 Input model

Keyboard proposal:

```text
W = front foot
S = back foot
A/D or arrows = direction

J = defend
K = normal attacking shot
L = loft/aggressive shot

Shift = advance
```

Alternative "classic" scheme can be added later.

Gamepad proposal:

```text
Left stick = foot intent / movement
Right stick = shot direction
A = normal shot
X = defend
Y = loft
RB = advance
```

Controls must be configurable.

## 13.5 Timing windows

Do not use one global timing window.

Timing tolerance depends on:

- ball pace,
- batter skill,
- shot type,
- footwork,
- difficulty mode,
- reaction context.

Example conceptual grading:

```text
<-140 ms       very early
-140..-70 ms   early
-70..-25 ms    slightly early
-25..+25 ms    ideal
+25..+70 ms    slightly late
+70..+140 ms   late
>+140 ms       very late
```

These are starting values only.

A 145 km/h ball should feel less forgiving than a 105 km/h delivery.

---

# 14. Shot Selection / Suitability

Do not implement:

```text
if player presses drive:
    hit cover drive
```

Instead each shot has a suitability model.

Example:

```ts
interface ShotDefinition {
  id: ShotId;

  preferredLengthRange: [number, number];
  preferredHeightRange: [number, number];
  preferredLineRange: [number, number];

  frontFootBias: number;
  backFootBias: number;

  baseLaunchAngle: number;
  powerMultiplier: number;
  controlMultiplier: number;

  risk: number;
}
```

For every candidate shot calculate:

```text
suitability =
lengthSuitability
× lineSuitability
× heightSuitability
× footworkSuitability
× playerSkill
```

Then timing/contact modifies the actual outcome.

---

# 15. Bat Geometry

This is where we can exceed old arcade systems while preserving their responsiveness.

Represent an invisible bat collision surface.

Possible simplified model:

```ts
interface BatState {
  center: Vec3;
  normal: Vec3;
  velocity: Vec3;
  faceAngle: number;
  swingProgress: number;
}
```

During the contact window:

1. compute closest approach of ball to bat plane/capsule,
2. calculate contact position,
3. classify middle/inside/outside/top/bottom contact,
4. calculate relative velocity,
5. apply shot intent,
6. generate outgoing velocity.

## 15.1 Sweet spot

Use local bat coordinates.

```text
toe       lower middle       sweet spot        splice
|--------------|------------------|---------------|
```

Contact score:

```text
0.0 = edge/toe/extreme
1.0 = perfect middle
```

## 15.2 Outside edge

An outside edge should arise from geometry + timing:

- bat face orientation,
- lateral ball position,
- swing path,
- timing,
- ball movement.

Not:

```ts
if (random() < edgeChance) edge();
```

Some controlled variability is fine, but contact geometry should dominate.

## 15.3 Inside edge

Same system naturally produces:

- inside edge to pad,
- inside edge onto stumps,
- fine leg deflection,
- bottom edge,
- top edge.

This is one of the highest-value systems in the whole game.

---

# 16. Contact Resolution

Conceptual contact quality:

```text
contactQuality =
  timingScore
× batSweetSpotScore
× footworkScore
× shotSuitability
× playerControl
```

But do not literally multiply everything blindly because a single near-zero term may create undesirable results. Use weighted curves.

Recommended implementation:

```ts
interface ContactEvaluation {
  timingScore: number;
  sweetSpotScore: number;
  footworkScore: number;
  suitabilityScore: number;
  balanceScore: number;
  overallControl: number;
  powerTransfer: number;
  edgeFactor: number;
}
```

Then independently derive:

- direction error,
- launch error,
- speed,
- spin,
- edge amount.

This gives richer mishits than a single quality scalar.

---

# 17. Outgoing Shot Physics

After bat contact calculate:

```ts
interface ContactResult {
  exitVelocity: Vec3;
  spin: Vec3;
  contactType: 'middle' | 'insideEdge' | 'outsideEdge' | 'topEdge' | 'bottomEdge' | 'toe' | 'miss';
}
```

Outgoing speed comes from:

- incoming ball speed,
- bat velocity,
- shot power,
- batter power,
- contact quality.

Direction comes from:

- bat face,
- shot intent,
- timing,
- contact offset.

Launch angle comes from:

- shot family,
- bat path,
- ball height,
- contact geometry,
- loft input.

---

# 18. Ground Ball Physics

Once the ball lands:

- rolling friction slows it,
- grass condition affects deceleration,
- ball may skid,
- boundary collision resolves,
- fielder intercept can occur.

Ground model:

```ts
interface OutfieldProfile {
  friction: number;
  speed: number;
  wetness: number;
  bumpiness: number;
}
```

Do not model individual blades of grass.

---

# 19. Wickets

Initial wicket types:

- bowled,
- caught,
- caught behind,
- run out,
- stumped,
- LBW.

Later:

- hit wicket.

## 19.1 Bowled

Use ball-stump geometric collision.

## 19.2 Caught

Aerial ball + fielder interception + catch resolution.

## 19.3 LBW

Requires:

- impact location,
- ball trajectory,
- pitching location,
- batter contact/miss,
- rules.

Use actual projected trajectory from the simulation.

No need for television-review complexity initially.

---

# 20. Fielding System

Fielding should be largely AI-controlled in both single-player and online matches initially.

## 20.1 Field positions

Represent every fielder with world coordinates.

```ts
interface FielderState {
  playerId: string;
  position: Vec2;
  velocity: Vec2;
  role: FieldingRole;
  action: FielderAction;
}
```

## 20.2 Trajectory prediction

After contact, generate predicted ball samples:

```text
t=0.1s position
t=0.2s position
t=0.3s position
...
```

Each fielder estimates:

```text
timeToReach(interceptPoint)
```

Select candidate with lowest valid interception cost.

## 20.3 Interception cost

Factors:

- distance,
- acceleration,
- top speed,
- direction change,
- reaction time,
- dive eligibility,
- ball height,
- catch skill,
- boundary risk.

## 20.4 Fielding actions

```text
idle
anticipate
run
sprint
bendPickup
slide
dive
catchLow
catchChest
catchHigh
throw
relay
backUp
```

Sprites can use few frames; the intelligence can remain rich.

---

# 21. Catch System

Catch difficulty:

```text
difficulty =
ballSpeed
+ movementRequired
+ catchHeight
+ reactionDemand
+ diveDemand
- fielderSkill
```

Catch outcome should use seeded uncertainty.

Do not guarantee every reachable catch.

Difficulty modes should not secretly make human catches impossible; primarily modify AI execution.

---

# 22. Throwing & Run Outs

Fielder chooses throw target:

- striker end,
- non-striker end,
- relay fielder,
- wicketkeeper/bowler.

Throw travel is simulated.

Attributes:

```text
throwPower
throwAccuracy
releaseSpeed
```

Direct-hit probability emerges from accuracy distribution rather than arbitrary wicket probability.

---

# 23. Running Between Wickets

Initial controls:

```text
Run
Cancel
Second run
Third run
```

Example:

```text
Space = run
Backspace / S = cancel
```

Gamepad:

```text
A = run
B = cancel
```

Running model:

- striker acceleration,
- non-striker acceleration,
- turn speed,
- fatigue,
- dive later.

AI partner evaluates:

- ball location,
- fielder distance,
- throw destination,
- current score context.

---

# 24. Match State Machine

Do not let match flow become scattered booleans.

Use explicit state transitions.

```text
PRE_MATCH
   ↓
INNINGS_SETUP
   ↓
BETWEEN_BALLS
   ↓
BOWLER_SETUP
   ↓
BOWLER_RUNUP
   ↓
BALL_LIVE
   ↓
POST_CONTACT
   ↓
RUNNING / FIELDING
   ↓
BALL_DEAD
   ↓
RESOLVE_DELIVERY
   ↓
BETWEEN_BALLS
```

Additional transitions:

```text
WICKET
OVER_END
INNINGS_END
MATCH_END
```

Type:

```ts
type MatchPhase =
  | 'preMatch'
  | 'inningsSetup'
  | 'betweenBalls'
  | 'bowlerSetup'
  | 'runUp'
  | 'ballLive'
  | 'fielding'
  | 'ballDead'
  | 'wicketPresentation'
  | 'overEnd'
  | 'inningsEnd'
  | 'matchEnd';
```

---

# 25. Match Rules Engine

Separate cricket laws from animation/gameplay.

Responsibilities:

- legal ball,
- wides,
- no-balls,
- runs,
- byes,
- leg byes,
- wickets,
- over progression,
- strike rotation,
- innings limit,
- target,
- result.

Formats:

```ts
interface MatchFormat {
  inningsPerTeam: number;
  oversPerInnings: number | null;
  ballsPerOver: number;
  wicketsPerInnings: number;
  allowDraw: boolean;
}
```

Initial:

```text
2-over quick match
5-over
10-over
T20 later
ODI later
Test much later
```

Build the engine generically, but only expose modes when tested.

---

# 26. Player Attribute Model

Avoid one giant `overall`.

## 26.1 Batter

```ts
interface BattingAttributes {
  timing: number;
  control: number;
  power: number;
  frontFoot: number;
  backFoot: number;
  pace: number;
  spin: number;
  offSide: number;
  legSide: number;
  shortBall: number;
  defense: number;
  loft: number;
  composure: number;
}
```

## 26.2 Bowler

```ts
interface BowlingAttributes {
  pace: number;
  accuracy: number;
  consistency: number;
  swing: number;
  seam: number;
  spin: number;
  variation: number;
  stamina: number;
  control: number;
}
```

## 26.3 Fielder

```ts
interface FieldingAttributes {
  acceleration: number;
  speed: number;
  reaction: number;
  catching: number;
  groundFielding: number;
  throwingPower: number;
  throwingAccuracy: number;
}
```

## 26.4 Wicketkeeper

```ts
interface KeepingAttributes {
  reaction: number;
  catching: number;
  standingUp: number;
  standingBack: number;
  stumping: number;
}
```

Normalize internally to `0..1`; UI can display `1..100`.

---

# 27. Fatigue

Do not build complicated fatigue in MVP.

Later:

Bowler fatigue affects:

- pace,
- accuracy,
- execution consistency.

Batter fatigue affects:

- running,
- reaction slightly,
- power slightly.

Fielder fatigue affects:

- acceleration.

Keep effects subtle.

---

# 28. Confidence / Form

Potential later system.

Do not allow "form" to override skill.

It can adjust small margins:

```text
confidence −5% .. +5%
```

Avoid opaque scripting.

---

# 29. AI Architecture

No LLM required.

Use utility-based AI + prediction + state machines.

## 29.1 Batter AI

Pipeline:

```text
Observe delivery
      ↓
Estimate trajectory
      ↓
Classify line/length
      ↓
Generate candidate actions
      ↓
Score each action
      ↓
Select action
      ↓
Apply reaction/execution error
      ↓
Send same BatterInput used by humans
```

This final rule is important:

> **AI should play through the same input interface as human players.**

Never let AI directly call:

```ts
scoreBoundary();
```

## 29.2 Candidate shot score

```text
utility =
shotSuitability
× batterSkill
× matchIntent
× riskTolerance
× fieldGapValue
```

## 29.3 Bowler AI

Considers:

- batter strengths,
- prior deliveries,
- field,
- match situation,
- wicket probability,
- economy,
- variation patterns.

Generate a plan:

```text
Delivery 1: good length outside off
Delivery 2: same line slightly fuller
Delivery 3: surprise short ball
Delivery 4: slower ball
```

Do not make AI random every ball.

## 29.4 Captain/field AI

Later:

- set fields based on bowling plan,
- attack when wickets needed,
- protect boundary late innings,
- adjust after repeated scoring zones.

## 29.5 Difficulty levels

Difficulty should alter:

### AI batter

- reaction delay,
- trajectory estimate error,
- shot choice quality,
- timing consistency.

### AI bowler

- target accuracy,
- tactical memory,
- variation quality.

Not:

```text
Easy AI gets bad physics
Hard AI knows user input before release
```

Never cheat.

---

# 30. Rendering Architecture

## 30.1 Phaser responsibility

Phaser receives simulation state and renders:

- sprites,
- ball,
- pitch,
- shadows,
- stadium,
- crowd,
- fielders,
- UI elements that benefit from scene integration,
- particles,
- animations,
- camera movement.

Phaser must not decide:

- wicket,
- runs,
- bounce physics,
- edge,
- catch outcome.

## 30.2 Simulation-to-screen projection

Use custom projection.

World:

```text
Vec3(x, y, z)
```

Screen:

```text
Vec2(screenX, screenY)
```

A simple perspective-like transform is enough.

Potential formula:

```ts
scale = cameraDepth / (cameraDepth + z);

screenX = centerX + x * scale * lateralScale;
screenY = horizonY + z * depthScale - y * verticalScale * scale;
```

Exact transform must be tuned to the art style.

## 30.3 Why 2.5D

Benefits:

- believable aerial shots,
- real bounce height,
- edges,
- catches,
- top-down field transitions,
- simple sprite production,
- low GPU demand.

---

# 31. Visual Direction

## 31.1 Reference philosophy

Aim for:

- small pixel-art players,
- bright readable uniforms,
- clear crease/pitch markings,
- restrained crowd detail,
- fixed or near-fixed camera,
- minimal camera shake,
- simple shadows,
- sharp silhouettes.

Not:

- blurry faux-retro filters,
- excessive CRT effects,
- overly limited color palettes,
- artificial input lag.

Retro should be aesthetic, not inconvenience.

## 31.2 Internal resolution

Candidate:

```text
640 × 360
```

or:

```text
768 × 432
```

Render to internal resolution and integer/nearest-neighbor scale where appropriate.

Test actual sprites before locking.

## 31.3 Sprite sizes

Candidate:

```text
Batter: ~48–72 px tall
Bowler: ~48–72 px tall
Ball: 3–6 px visual sprite
```

Physics position remains precise regardless of sprite pixel size.

## 31.4 Animation philosophy

Use few high-quality key poses.

For example cover drive:

```text
1. ready
2. trigger
3. step
4. backswing
5. impact
6. follow-through
7. recover
```

Simulation interpolates timing.

Ball contact occurs at a defined **contact marker** in animation time.

---

# 32. Animation Data Model

Do not bury gameplay timing in magic frame numbers.

```ts
interface ShotAnimationDefinition {
  animationId: string;
  durationMs: number;

  contactWindowStartMs: number;
  idealContactMs: number;
  contactWindowEndMs: number;

  batPath: BatPathDefinition;
}
```

Bowling animation:

```ts
interface BowlingAnimationDefinition {
  runUpDurationMs: number;
  releaseMarkerMs: number;
  followThroughDurationMs: number;
}
```

This lets art and gameplay remain synchronized.

---

# 33. Camera System

## 33.1 Bowling camera

Classic end-on or slightly elevated perspective.

Primary goals:

- read line,
- read length,
- see bounce,
- judge timing.

## 33.2 Field camera

After strong contact transition to:

- top-down,
- isometric-ish,
- or high side field view.

Do not make camera transitions disorienting.

## 33.3 Catch camera

Optional later.

Do not interrupt control unnecessarily.

---

# 34. UI / UX

React owns:

- title screen,
- settings,
- team selection,
- match setup,
- scorecard,
- pause menu,
- post-match,
- multiplayer lobby.

Phaser overlay can own:

- delivery marker,
- timing feedback,
- immediate score popup,
- field placement during live scene.

## 34.1 HUD

Minimal:

```text
TEAM  42/2
5.3 overs

Batter      22 (15)
Non-striker  7 (10)

Bowler 1/15
```

## 34.2 Feedback

After shot:

```text
GOOD TIMING
SLIGHTLY LATE
INSIDE EDGE
MIDDLE
```

Make this toggleable for expert mode.

---

# 35. Audio

MVP:

- ball release,
- pitch bounce,
- bat middle,
- edge,
- stumps,
- crowd reaction,
- catch,
- umpire signal cue,
- menu clicks.

Important: multiple bat impact samples based on quality.

```text
middle → crisp
mishit → dull
edge → thin
```

This strongly improves perceived physics.

Commentary comes much later.

---

# 36. Replay System

Replay architecture should exist early.

## 36.1 Replay record

```ts
interface MatchReplay {
  engineVersion: string;
  rulesVersion: string;
  matchSeed: number;
  matchConfig: MatchConfig;
  teams: TeamSnapshot[];
  inputs: TimedGameInput[];
}
```

Given deterministic engine + inputs, reconstruct match.

## 36.2 Delivery replay

Store per ball:

```ts
interface DeliveryReplay {
  deliveryNumber: number;
  seed: number;
  bowlerInputs: TimedInput[];
  batterInputs: TimedInput[];
  runningInputs: TimedInput[];
}
```

## 36.3 Debug value

When a player reports:

> "This ball went through the bat."

We should be able to load the replay fixture locally and reproduce it exactly.

---

# 37. Multiplayer Architecture

Multiplayer is Phase 4, not MVP.

## 37.1 Server authority

Client sends **intent**.

Server decides **result**.

Bad:

```text
Client → "I scored 6"
```

Good:

```text
Client → "At simulation tick 11322 I pressed loft, direction 0.37"
Server → evaluates canonical simulation
```

## 37.2 Colyseus role

Use Colyseus for:

- match rooms,
- player slots,
- matchmaking,
- reconnect,
- authoritative shared state,
- server messages,
- synchronization.

Colyseus is designed around server-owned room state: clients request changes, while the server mutates canonical state and synchronizes updates.

## 37.3 What to synchronize

Persistent synchronized state:

```text
match phase
score
wickets
over
ball number
striker
bowler
players
connection state
```

High-frequency transient data can be event/message-driven:

```text
bowler input
shot input
contact event
delivery seed
replay correction
```

Do not synchronize every sprite property unnecessarily.

## 37.4 Online delivery flow

```text
SERVER
  creates delivery seed
       ↓
Bowler selects input
       ↓
Server validates
       ↓
Server starts canonical delivery
       ↓
Clients simulate/predict locally
       ↓
Batter sends timestamped input
       ↓
Server resolves contact
       ↓
Server broadcasts authoritative result
       ↓
Clients reconcile if needed
```

## 37.5 Latency

Cricket helps us because input windows are episodic.

Techniques:

- clock synchronization,
- input timestamps,
- local prediction,
- server reconciliation,
- generous but fair input acceptance window,
- pre-delivery buffering.

Do not require a network round-trip between button press and immediate local bat animation.

## 37.6 Anti-cheat

Server validates:

- impossible timestamps,
- impossible input rate,
- invalid shot transitions,
- altered player attributes,
- tampered match state,
- inconsistent client version.

Canonical score only exists server-side.

---

# 38. Single Player Architecture

Single player should use the same engine but no server.

```text
Human input
     ↓
Input mapper
     ↓
Cricket engine
     ↑
AI input generator
```

Everything runs locally.

This allows offline-friendly gameplay after assets load.

---

# 39. Save System

Initial saves:

- settings,
- keybindings,
- active local match,
- replay files.

Use IndexedDB rather than relying exclusively on `localStorage` for larger structured data.

Server accounts later sync:

- profile,
- stats,
- rankings,
- cosmetics,
- multiplayer history.

---

# 40. Data-Driven Game Design

Do not hardcode every shot.

Example JSON/TS data:

```ts
const coverDrive: ShotDefinition = {
  id: 'cover-drive',
  family: 'drive',
  preferredLineRange: [0.15, 0.75],
  preferredLengthRange: [0.72, 1.0],
  baseLaunchAngle: 8,
  powerMultiplier: 1.0,
  controlMultiplier: 1.08,
  risk: 0.32,
};
```

Same for:

- deliveries,
- pitch types,
- player archetypes,
- AI profiles,
- field presets.

This makes balancing possible without rewriting code.

---

# 41. Game Configuration / Tuning

Create a central tuning package.

```text
packages/game-data/data/tuning/
```

Example:

```ts
export const BattingTuning = {
  idealTimingWindowMs: 28,
  normalTimingWindowMs: 72,
  edgeSensitivity: 0.7,
  maxBatSpeed: 31,
};
```

Never scatter tuning numbers through implementation files.

---

# 42. Balance Lab

Eventually create a dev tool:

```text
apps/tools/balance-lab
```

Capabilities:

- bowl 10,000 deliveries,
- AI-vs-AI innings,
- plot dismissal types,
- boundary frequency,
- dot-ball percentage,
- timing distribution,
- edge distribution,
- score distributions.

This prevents balancing purely by intuition.

Example test:

```text
Average 5-over scores:
Weak vs strong
Strong vs strong
Spin-friendly pitch
Fast pitch
```

---

# 43. Debug Overlay

Developer toggle:

```text
F3 = physics debug
```

Show:

- ball xyz,
- velocity,
- simulation tick,
- delivery seed,
- bounce point,
- predicted trajectory,
- bat plane,
- contact point,
- contact quality,
- current match phase,
- selected AI action.

This will save enormous debugging time.

---

# 44. Test Strategy

The project should be unusually well-tested for a game because the simulation is deterministic.

## 44.1 Unit tests

Examples:

```text
gravity lowers vertical velocity
ball crosses pitch plane correctly
bounce reverses vertical velocity
hard pitch retains more pace
spin pitch produces more angular deviation
perfect-middle contact transfers more power
late shot shifts direction
outside edge produces small deflection
six runs awarded after boundary over rope
strike rotates after odd run
over increments after six legal balls
```

## 44.2 Golden deterministic tests

Fixture:

```text
seed: 12345
delivery: ...
shot: ...
```

Expected:

```text
bounce x = ...
contact = outsideEdge
result = caughtSlip
```

Use tolerances where floating-point calculations require them.

## 44.3 Property tests

Useful invariants:

- score never decreases,
- wickets stay `0..10`,
- legal-ball count progresses correctly,
- dead ball has no live running,
- replay produces same final score,
- deterministic seeds produce identical event logs.

## 44.4 E2E tests

Playwright:

- launch game,
- start quick match,
- choose team,
- bowl,
- play shot,
- score updates,
- pause/resume,
- reload saved match.

## 44.5 Multiplayer tests

- two clients join,
- match starts,
- disconnect/reconnect,
- invalid input rejected,
- same canonical result sent to both clients.

---

# 45. Event Log Architecture

Engine should produce structured events.

```ts
type GameEvent =
  | BallReleasedEvent
  | BallBouncedEvent
  | BatContactEvent
  | EdgeEvent
  | CatchEvent
  | BoundaryEvent
  | RunCompletedEvent
  | WicketEvent
  | DeliveryEndedEvent;
```

Example:

```ts
{
  type: "batContact",
  tick: 1843,
  contactType: "outsideEdge",
  timingMs: 42,
  contactQuality: 0.37
}
```

Renderer and audio react to events.

Rules engine consumes events.

Telemetry can later analyze events.

---

# 46. Engine API

Target public API:

```ts
export interface CricketEngine {
  getState(): Readonly<GameState>;

  submitInput(input: GameInput): void;

  step(dt: number): GameEvent[];

  snapshot(): GameSnapshot;

  restore(snapshot: GameSnapshot): void;
}
```

Convenience:

```ts
const engine = createCricketEngine(config);

engine.submitInput({
  type: 'bowl',
  tick: 120,
  targetLine: 0.32,
  targetLength: 0.74,
  effort: 0.87,
  variation: 'outswing',
});

engine.step(DT);
```

---

# 47. Input Architecture

Separate physical keys from game actions.

Bad:

```ts
if (key === 'K') drive();
```

Good:

```text
Keyboard K
Gamepad A
Touch button
      ↓
Input Binding Layer
      ↓
GameAction.NORMAL_SHOT
```

Types:

```ts
type GameAction =
  | 'moveTargetLeft'
  | 'moveTargetRight'
  | 'frontFoot'
  | 'backFoot'
  | 'defend'
  | 'normalShot'
  | 'loftShot'
  | 'run'
  | 'cancelRun';
```

---

# 48. Versioning

Replays rely on deterministic rules.

Therefore record:

```text
engineVersion
rulesVersion
dataVersion
```

Breaking simulation changes may make old replays incompatible.

Option later:

```text
legacy replay adapters
```

Not necessary in MVP, but version now.

---

# 49. Performance Budget

Target desktop browser:

```text
60 FPS rendering
120 Hz simulation
< 16.6 ms average render frame
low input latency
```

Physics should be extremely cheap.

We only simulate:

- one ball,
- 11 fielders,
- two batters,
- one bowler,
- simple prediction.

This is tiny compared with modern browser workloads.

Avoid premature micro-optimization.

Profile before optimizing.

---

# 50. Accessibility

Plan early for:

- remappable controls,
- keyboard-only menus,
- gamepad,
- reduced camera movement,
- optional timing indicators,
- colorblind-safe UI,
- scalable UI text,
- mute controls,
- separate music/effects volume.

Touch/mobile can come later.

---

# 51. Game Modes Roadmap

## Initial

- Practice Nets
- 2-over Quick Match
- 5-over Quick Match

## Later

- 10-over
- T20
- ODI
- Test
- Tournament
- Local multiplayer
- Online friendly
- Online ranked

## Much later

- career,
- leagues,
- custom squads,
- player progression.

---

# 52. MVP Scope

The first _playable proof_ is deliberately small.

## MVP-0 — Ball laboratory

No match.

Display:

- pitch,
- bowler release point,
- ball.

Controls:

- line,
- length,
- pace.

Physics:

- flight,
- bounce,
- seam,
- spin debug.

Success:

> We can reliably produce yorker, full, good, short, bouncer-like trajectories with predictable tuning.

## MVP-1 — Batter laboratory

Add:

- batter sprite,
- front/back foot,
- defend,
- drive,
- loft,
- direction,
- timing.

Success:

> A user can immediately feel early, perfect, and late contact.

## MVP-2 — Contact / edge laboratory

Add:

- bat plane,
- sweet spot,
- inside edge,
- outside edge,
- top edge,
- miss,
- stumps.

Success:

> Edges arise credibly from input and geometry.

## MVP-3 — Basic cricket loop

Add:

- score,
- wickets,
- 1 over,
- basic fielders,
- boundary,
- catches.

Success:

> One over is genuinely enjoyable.

## MVP-4 — AI

Add:

- AI bowler,
- AI batter,
- AI fielding.

Success:

> Human can bat against AI and bowl against AI.

## MVP-5 — Quick Match

Add:

- teams,
- innings,
- 2/5 overs,
- results,
- scorecard.

This is first public-alpha candidate.

---

# 53. Development Milestones

## Phase 0 — Repository & foundation

### Deliverables

- pnpm monorepo
- TypeScript strict mode
- React + Vite app
- Phaser canvas embedded
- Vitest
- Playwright
- ESLint
- Prettier
- GitHub Actions
- `AGENTS.md`
- architecture docs
- initial game engine package
- deterministic PRNG
- vector math

### Definition of done

```text
pnpm install
pnpm dev
pnpm test
pnpm lint
pnpm typecheck
```

all work.

---

## Phase 1 — Ball physics

### Work items

1. Vec2/Vec3 math.
2. Fixed timestep.
3. Ball state.
4. Release trajectory.
5. Gravity.
6. Simplified drag.
7. Pitch plane collision.
8. Bounce.
9. pace loss.
10. seam.
11. spin.
12. pitch profiles.
13. trajectory debug renderer.
14. deterministic tests.

### Done when

We can configure deliveries and get reproducible trajectories.

---

## Phase 2 — Bowling interaction

### Work items

1. Target marker.
2. line control.
3. length control.
4. pace/effort.
5. run-up animation.
6. release timing.
7. execution error.
8. delivery types.
9. bowler attributes.
10. UI feedback.

### Done when

A skilled player can intentionally bowl:

- yorker,
- full,
- good length,
- short,
- wide,
- straight.

---

## Phase 3 — Batting

### Work items

1. Batter state.
2. footwork.
3. shot definitions.
4. shot animation markers.
5. bat geometry.
6. timing input.
7. contact detection.
8. contact quality.
9. outgoing velocity.
10. directional shots.
11. ground shots.
12. lofted shots.
13. edges.
14. misses.
15. shot feedback.

### Done when

Batting is fun in an empty net.

This phase receives more iteration than any other.

---

## Phase 4 — Wickets & scoring

### Work items

- stumps,
- bowled,
- catches,
- boundary,
- runs,
- wides,
- no-balls later,
- match rules,
- over state,
- wicket state.

---

## Phase 5 — Fielding

### Work items

- field coordinate map,
- fielder locomotion,
- trajectory prediction,
- interception,
- pickup,
- catch,
- throw,
- run-out,
- field presets.

---

## Phase 6 — Single-player AI

### Work items

- batter utility AI,
- bowler planning AI,
- fielding AI,
- difficulty profiles,
- AI-vs-AI tests.

---

## Phase 7 — Full Quick Match

### Work items

- team select,
- toss,
- innings,
- target,
- result,
- scorecard,
- 2 and 5-over modes,
- save/replay.

---

## Phase 8 — Polish

- sprite art pass,
- stadium art,
- audio,
- particles,
- transitions,
- tutorials,
- settings,
- performance profiling.

---

## Phase 9 — Multiplayer prototype

- Colyseus server,
- room,
- two clients,
- authoritative match state,
- synchronized delivery,
- synchronized batting input,
- reconnect,
- replay validation.

---

## Phase 10 — Multiplayer production

- matchmaking,
- authentication,
- database,
- anti-cheat,
- latency simulation,
- deployment,
- observability,
- ranking.

---

# 54. Coding Standards

## TypeScript

Use:

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true
}
```

Avoid:

```ts
any;
```

unless isolated at external boundaries.

## Pure functions

Physics should prefer:

```ts
resolveBounce(ball, pitch): BallState
```

over hidden global mutation.

Some mutable engine state is acceptable for performance, but calculations should remain testable.

## Units in names

Prefer:

```ts
speedMetersPerSecond;
timingMilliseconds;
angleRadians;
distanceMeters;
```

where ambiguity matters.

## Comments

Explain **why**, not obvious syntax.

Bad:

```ts
// add one to wickets
wickets++;
```

Good:

```ts
// Wicket count advances only after dismissal validation so
// no-ball dismissals do not accidentally consume a wicket.
```

---

# 55. Git Strategy

Use:

```text
main
```

protected.

Feature branches:

```text
feat/ball-fixed-timestep
feat/pitch-bounce
feat/bat-contact
fix/outside-edge-angle
test/replay-determinism
```

Keep PRs small.

Avoid month-long branches.

---

# 56. Codex + VS Code Workflow

This project should be designed for agentic coding from day one.

## 56.1 `AGENTS.md`

At repository root, create instructions that Codex must obey.

Recommended content:

```md
# Agent Instructions

## Architecture

- `packages/cricket-engine` must never import Phaser, React, DOM APIs,
  WebSocket APIs, database clients, or browser-only code.
- Canonical simulation must be deterministic.
- Never use `Math.random()` in cricket-engine.
- Use fixed-step simulation.
- Rendering cannot decide gameplay outcomes.
- AI must submit the same GameInput types as human players.

## Coding

- TypeScript strict mode.
- Add tests for every physics/game-rule change.
- Do not change tuning values to make unrelated tests pass.
- Prefer focused files and pure calculations.
- No `any` without explicit justification.

## Validation

Before completing a task run:

- pnpm lint
- pnpm typecheck
- pnpm test

For browser changes also run relevant Playwright tests.

## Documentation

Any architectural change requires an ADR in `docs/decisions`.
```

## 56.2 Issue template

Every Codex coding task should contain:

```md
## Problem

What is missing/broken?

## Desired behavior

What should happen?

## Scope

Files/systems expected to change.

## Non-goals

What must not be added.

## Acceptance criteria

- [ ]
- [ ]
- [ ]

## Tests

What should prove this works?

## Architecture constraints

Relevant rules from AGENTS.md.
```

## 56.3 Prompt pattern for Codex

Use prompts like:

```text
Implement issue #17: fixed timestep simulation.

Read AGENTS.md and the issue first.
Inspect existing architecture before editing.

Requirements:
- Add a deterministic fixed-step scheduler to @game/cricket-engine.
- Do not import Phaser/browser APIs.
- Default simulation frequency is configurable and initially 120 Hz.
- Add unit tests proving two different render-frame sequences produce the
  same final ball state.
- Do not implement ball drag or bounce in this task.

Run lint, typecheck and relevant tests before finishing.
Summarize changed files, test results and any design decision.
```

This is much better than:

```text
Build cricket physics.
```

## 56.4 One issue = one coherent change

Good:

```text
#12 Vec3 math
#13 seeded PRNG
#14 BallState
#15 fixed timestep
#16 gravity
#17 pitch collision
#18 bounce response
```

Bad:

```text
#12 Build whole game
```

## 56.5 Codex review loop

For important features:

```text
Codex implementation
      ↓
Tests
      ↓
Codex review prompt:
"Review this branch for architecture violations,
physics bugs, determinism problems and missing tests."
      ↓
Fix
      ↓
Human playtest
```

---

# 57. Recommended First GitHub Issues

## Foundation

### #1 Initialize monorepo

Acceptance:

- pnpm workspaces,
- apps/web,
- packages/cricket-engine,
- strict TypeScript.

### #2 React + Phaser integration

Acceptance:

- React page mounts Phaser once,
- proper cleanup on unmount,
- canvas responsive,
- no game logic yet.

### #3 Engine vector math

Implement:

- Vec2,
- Vec3,
- add,
- subtract,
- scale,
- normalize,
- dot,
- magnitude.

### #4 Seeded random source

Acceptance:

- same seed produces same sequence,
- no `Math.random` in engine.

### #5 Fixed timestep engine loop

Acceptance:

- deterministic across varied host frame timings.

---

## Ball

### #6 Ball state & phases

### #7 Gravity

### #8 Release trajectory

### #9 Pitch collision

### #10 Bounce response

### #11 Pace retention

### #12 Seam deviation

### #13 Spin deviation

### #14 Pitch profiles

### #15 Trajectory debug overlay

---

## Batting

### #16 Batter input model

### #17 Shot definition schema

### #18 Footwork state

### #19 Bat path representation

### #20 Bat-ball intersection

### #21 Timing score

### #22 Sweet spot model

### #23 Contact resolver

### #24 Shot direction

### #25 Lofted shot

### #26 Inside/outside edge

### #27 Stump collision

At this point: playtest.

---

# 58. Architecture Decision Records

Create:

```text
docs/decisions/
```

Examples:

```text
0001-typescript-core-engine.md
0002-phaser-renderer.md
0003-fixed-timestep.md
0004-seeded-randomness.md
0005-2d-rendering-3d-ball-space.md
0006-server-authoritative-multiplayer.md
```

Template:

```md
# ADR 000X — Title

## Status

Accepted

## Context

## Decision

## Consequences

## Alternatives considered
```

Codex should read ADRs before large changes.

---

# 59. Directory-Level Agent Guidance

Optional later:

```text
packages/cricket-engine/AGENTS.md
apps/web/AGENTS.md
apps/game-server/AGENTS.md
```

Engine-specific:

```text
Never introduce rendering concerns.
```

Web-specific:

```text
Phaser scenes may read engine state but may not resolve wickets.
```

Server-specific:

```text
Treat client messages as untrusted.
```

---

# 60. CI Pipeline

On every PR:

```text
install
lint
typecheck
unit tests
determinism tests
build web
```

For relevant UI branches:

```text
Playwright smoke tests
```

Later:

```text
multiplayer integration tests
```

Block merge when core checks fail.

---

# 61. Determinism CI

Add a specific replay fixture test.

Example:

```text
tests/replays/reference-match-v1.json
```

CI simulates it and compares:

```text
final score
wickets
event hashes
selected ball end states
```

This immediately catches accidental physics changes.

If intentional physics change occurs:

- update engine version,
- review replay diffs,
- explicitly approve new fixture.

---

# 62. Tuning Process

Do not tune only by staring at code.

For batting:

1. pick representative delivery set,
2. play 100+ balls,
3. record timing/contact data,
4. inspect outcomes,
5. adjust curves,
6. repeat.

Representative set:

```text
135 km/h good length outside off
145 km/h yorker
125 km/h inswing
110 km/h slower ball
off-spin good length
leg-spin
short ball
```

Track:

- middle rate,
- edge rate,
- miss rate,
- average exit speed,
- boundary rate.

---

# 63. Cricket 07 Feel — What We Actually Want to Capture

We should not blindly reproduce every behavior.

Capture these principles:

## 63.1 Immediate responsiveness

Button input must feel connected to shot animation.

## 63.2 Directional batting

Player should intentionally hit:

- straight,
- cover,
- square,
- leg side,
- fine areas.

## 63.3 Footwork matters

Front/back decision changes success.

## 63.4 Shot type matters

Defensive/ground/aggressive/lofted choices matter.

## 63.5 Timing matters

Same shot can yield:

- miss,
- edge,
- mistimed single,
- clean boundary.

## 63.6 Bowling has plans

Line/length/variation matters.

## 63.7 Accessible controls

Do not turn cricket into a flight simulator.

---

# 64. What We Should Improve Over Old Cricket Games

- geometry-driven edges,
- better variable bounce,
- more deterministic outcomes,
- readable fielding AI,
- less fielder teleporting,
- clean input buffering,
- better gamepad control,
- transparent timing feedback,
- replay/debug tooling,
- server-authoritative online play.

---

# 65. Ian Botham-Style Visual Principles

Capture:

- simple silhouettes,
- flat/sprite presentation,
- fixed camera logic,
- low animation frame counts,
- highly readable ball,
- uncluttered ground,
- scoreboard prominence,
- quick transitions.

Improve:

- widescreen layout,
- smoother interpolation,
- modern input latency,
- responsive browser scaling,
- subtle particles,
- better audio,
- accessibility.

Avoid modernizing it into pseudo-3D realism.

---

# 66. Art Production Pipeline

Recommended asset format:

- source: Aseprite/Krita/Photoshop/etc.
- export: PNG sprite sheets,
- atlas metadata.

Repository:

```text
assets/source/       # optional original working files if license permits
assets/sprites/      # game-ready exports
```

Naming:

```text
batter_right_idle.png
batter_right_cover_drive.png
bowler_fast_right_runup.png
fielder_catch_high.png
```

Later atlas generation can optimize loads.

---

# 67. Sprite Variants

Instead of drawing every team from scratch:

Base layers:

```text
body
skin
shirt
pants
helmet/cap
bat
shoes
```

Potential runtime tinting for uniforms.

Be careful with pixel-art tint quality.

Could pre-render team palettes during build instead.

---

# 68. Player Handedness

Plan data model immediately:

```ts
battingHand: 'left' | 'right';
bowlingArm: 'left' | 'right';
```

Rendering can mirror many sprites.

Physics must mirror coordinates correctly.

Do not postpone handedness until late.

---

# 69. Bowling Styles

Initial:

```text
right-arm fast
left-arm fast
right-arm off-spin
right-arm leg-spin
left-arm orthodox
```

Later:

```text
left-arm wrist spin
medium pace
unorthodox variations
```

Animations can share foundations.

---

# 70. Ball Types / Aging

Not MVP.

Later ball state:

```ts
interface BallCondition {
  ageBalls: number;
  shine: number;
  roughness: number;
  hardness: number;
}
```

Affects:

- swing,
- reverse swing later,
- grip,
- pace retention.

Do not let realism overwhelm quick-match gameplay.

---

# 71. Pitch Deterioration

Not MVP but architecture supports it.

Per delivery:

```text
roughness increases slightly
cracks influence late game
spin grip increases
bounce variance may increase
```

Useful for Test matches much later.

---

# 72. Weather

Later.

Potential:

- overcast swing modifier,
- wet outfield,
- light,
- rain interruption.

Not initial scope.

---

# 73. Field Editor

Later UI:

```text
drag fielder positions
save field preset
```

Rules ensure legal field constraints where applicable.

Preset names:

```text
Attacking
Balanced
Powerplay
Death
Spin Attack
Short Ball
```

---

# 74. Umpire

Primarily visual initially.

Rules engine decides.

Animations:

- four,
- six,
- out,
- wide,
- no-ball,
- bye,
- leg bye.

---

# 75. Tutorial

Teach by action, not paragraphs.

Sequence:

1. move bowling marker,
2. bowl good length,
3. front-foot drive,
4. back-foot shot,
5. timing,
6. loft,
7. run,
8. field placement later.

Allow skip.

---

# 76. Difficulty Design

Potential modes:

```text
Arcade
Standard
Simulation
```

These should modify assistance rather than fundamental physics.

### Arcade

- bigger timing windows,
- stronger shot direction assistance,
- bowling target help,
- visible trajectory hints.

### Standard

Target default.

### Simulation

- narrower assistance,
- reduced hints,
- higher execution precision requirement.

Player attributes and AI difficulty remain separate settings.

---

# 77. Input Buffering

Important for responsiveness.

If player presses shot slightly before the contact-ready state:

```text
buffer input for N milliseconds
```

Do not discard reasonable early intent.

But the timestamp still determines shot timing.

---

# 78. Pause Behavior

Single-player:

- pause simulation completely.

Multiplayer:

- no unilateral pause,
- optional mutual timeout system later.

---

# 79. Networking Data Types

Use small explicit messages.

```ts
type ClientMessage = BowlIntent | BatterIntent | RunIntent | ReadyIntent | PauseRequest;
```

Never accept client-supplied:

```text
score
wickets
ball position
player attributes
contact result
```

as canonical.

---

# 80. Server Match Room

Concept:

```ts
class CricketMatchRoom extends Room<CricketRoomState> {
  engine: CricketEngine;

  onCreate(options) {}
  onJoin(client, options) {}
  onLeave(client) {}
  onDispose() {}

  handleBowlIntent(client, input) {}
  handleBatIntent(client, input) {}
  handleRunIntent(client, input) {}
}
```

Room advances engine via server clock.

---

# 81. Reconnection

Store player slot independent of transient socket.

On disconnect:

```text
player enters reconnect grace period
```

AI can temporarily hold if desired later.

For ranked matches define forfeit timeout.

---

# 82. Spectators

Architecture can support read-only clients later.

Spectators:

- receive state,
- cannot submit gameplay input.

Useful for tournaments.

---

# 83. Database Model — Later

Possible tables:

```text
users
profiles
teams
matches
match_players
ratings
replays
leaderboard_seasons
```

Do not persist every physics tick.

Store:

- match metadata,
- final result,
- replay input stream,
- optional statistical summary.

---

# 84. Security

For online mode:

- validate schemas,
- rate-limit messages,
- authenticate room joins,
- reject stale/future timestamps,
- server owns seed,
- server owns player data,
- never trust browser score.

---

# 85. Observability

Later server metrics:

```text
active rooms
match duration
disconnect rate
message rate
reconciliation rate
server tick duration
match crashes
```

Gameplay telemetry:

```text
shot selection
timing error
edge rate
dismissal distribution
bowling heatmaps
```

Respect privacy and disclose telemetry appropriately.

---

# 86. Error Handling

Simulation should fail loudly in development.

Examples:

```ts
assertFinite(ball.position.x);
assertFinite(ball.velocity.y);
```

If NaN enters physics, stop and report seed/tick.

Production can recover to safe dead-ball state only where appropriate.

Never silently continue corrupted physics.

---

# 87. Floating-Point Determinism Caveat

JavaScript/Node share IEEE-754 numeric behavior, which helps browser/server consistency, but deterministic code still requires discipline:

- avoid unordered object iteration for canonical calculations,
- avoid platform-specific APIs,
- avoid wall-clock dependence,
- avoid randomness outside seeded source,
- quantize where networking/replay consistency requires it,
- test browser vs Node replay hashes.

If cross-engine floating differences ever appear, canonical values can be quantized at defined boundaries.

---

# 88. Physics Quantization Option

Potential:

```ts
const POSITION_PRECISION = 1e-5;
const VELOCITY_PRECISION = 1e-5;
```

Do not add unless tests demonstrate need.

Premature quantization can harm smoothness.

---

# 89. Debug Replay URL

Developer convenience:

```text
/dev/replay?id=fixture-outside-edge-001
```

Open exact scenario.

Also:

```text
/dev/ball-lab
/dev/batting-lab
/dev/fielding-lab
```

These tools dramatically accelerate Codex-assisted development because issues can point to reproducible cases.

---

# 90. Golden Scenario Fixtures

Create named scenarios.

```text
fast-good-length-outside-off
inswing-yorker
legspin-turning-pitch
front-foot-perfect-cover-drive
late-outside-edge-slip
inside-edge-onto-stumps
top-edge-pull
lofted-straight-six
ground-cover-boundary
```

Each can be loaded in dev mode.

---

# 91. Review Checklist for Every Gameplay PR

- Is simulation deterministic?
- Is logic inside the correct package?
- Did rendering acquire authority accidentally?
- Is `Math.random()` used?
- Are units clear?
- Are tuning constants centralized?
- Are tests deterministic?
- Does AI use normal input pathways?
- Is the change replay-compatible?
- Did it alter unrelated physics?
- Is there a playable fixture?

---

# 92. Definition of "Fun Enough to Continue"

Before adding multiplayer, batting should satisfy:

1. Player can intentionally target at least 6 scoring regions.
2. Front/back-foot choice visibly matters.
3. Early/late timing changes outcome logically.
4. Ground and lofted shots feel different.
5. Outside/inside edges occur credibly.
6. Different line/length deliveries require different responses.
7. Pace and spin feel meaningfully different.
8. A skilled player improves measurably after practice.
9. AI bowling does not feel random.
10. One 5-over innings is enjoyable repeatedly.

If not, stop feature expansion and tune gameplay.

---

# 93. Release Strategy

## Internal prototype

Developers only.

## Closed alpha

Small group.

Ask:

- Does batting feel responsive?
- Can you understand dismissals?
- Is bowling satisfying?
- Does retro art help readability?
- Which controls are confusing?

## Public alpha

Only after:

- stable quick match,
- basic AI,
- saved settings,
- reasonable browser compatibility,
- no frequent simulation corruption.

Online mode can launch separately.

---

# 94. Browser Support

Initial target:

- current Chrome,
- current Edge,
- current Firefox,
- current Safari desktop.

Mobile Safari/Chrome later.

Gamepad support depends on browser Gamepad API behavior; keyboard is primary initial control.

---

# 95. Asset Loading

Use Phaser preload/loading pipeline.

Bundle small UI assets.

Lazy-load:

- stadiums,
- team sprite palettes,
- audio banks.

First playable route should not download all future content.

---

# 96. Offline Potential

Single-player can later become PWA-compatible.

Not necessary initially.

Architecture already supports mostly-local game execution.

---

# 97. Why React Still Makes Sense

React is useful because the game is more than the canvas.

React handles:

- URL routing,
- account pages,
- settings,
- team editor,
- scorecard,
- match history,
- tournament brackets,
- multiplayer lobby.

Phaser canvas is an embedded subsystem.

Use a thin bridge.

Example:

```ts
interface GameBridge {
  startMatch(config: MatchConfig): void;
  pause(): void;
  resume(): void;
  dispose(): void;

  subscribe(listener: (event: GameUiEvent) => void): () => void;
}
```

Avoid React state updates for every physics tick.

---

# 98. Phaser Scene Structure

Potential:

```text
BootScene
PreloadScene
MainMenuScene? (React may own this instead)
MatchScene
ReplayScene
PracticeScene
```

Prefer React for menu-heavy screens.

`MatchScene` owns:

- sprites,
- cameras,
- animation,
- rendering adapter.

---

# 99. Phaser Adapter

```ts
class MatchRenderer {
  constructor(
    private scene: Phaser.Scene,
    private engine: CricketEngine,
  ) {}

  render(state: GameState, alpha: number) {}
  handleEvents(events: GameEvent[]) {}
}
```

Do not call:

```ts
engine.score += 4;
```

from renderer.

---

# 100. Initial Coding Sequence

This is the order I recommend we actually follow with Codex.

## Sprint A — Repository

1. Initialize git repo.
2. Add pnpm workspace.
3. Add React/Vite.
4. Add Phaser.
5. Mount empty MatchScene.
6. Add `cricket-engine`.
7. Add Vitest.
8. Add CI.
9. Add AGENTS.md.

## Sprint B — Deterministic engine

10. Vec3.
11. seeded PRNG.
12. simulation clock.
13. ball state.
14. event log.
15. snapshot/restore.

## Sprint C — Ball lab

16. gravity.
17. release.
18. pitch collision.
19. bounce.
20. pitch config.
21. seam.
22. spin.
23. debug trajectory.

## Sprint D — Bowling

24. target marker.
25. bowler input.
26. release timing.
27. pace.
28. delivery types.
29. bowler animation.

## Sprint E — Batting

30. batter state.
31. input mapping.
32. footwork.
33. shot definitions.
34. animation timing.
35. bat path.
36. collision.
37. timing.
38. sweet spot.
39. outgoing trajectory.
40. direction.
41. loft.
42. edges.

## Sprint F — Cricket

43. stumps.
44. boundary.
45. fielders.
46. catches.
47. running.
48. scoring.
49. over.
50. innings.

## Sprint G — AI

51. bowler AI.
52. batter AI.
53. fielder AI.
54. difficulty.

## Sprint H — Quick Match

55. team data.
56. team select.
57. toss.
58. match flow.
59. scorecard.
60. results.
61. replay.

Only then discuss online implementation.

---

# 101. First Prototype Acceptance Test

We should be able to launch:

```text
http://localhost:5173/dev/batting-lab
```

Select:

```text
Delivery:
135 km/h
good length
outside off
```

Press:

```text
front foot + drive + cover direction
```

And intentionally produce:

### Trial A

Early → squarer/less controlled.

### Trial B

Perfect → clean cover drive.

### Trial C

Late → finer/outside-edge tendency.

### Trial D

Back foot incorrectly → poor contact.

If the results are distinguishable and repeatable, the core design works.

---

# 102. Initial Visual Prototype

Do not wait for final art.

Use programmer sprites:

```text
Batter = simple 6-frame pixel character
Bowler = simple 8-frame pixel character
Fielder = basic sprite
Ball = high-contrast dot
Pitch = flat rectangle
```

Art quality cannot block physics.

Replace incrementally.

---

# 103. Coding Risk Register

## Risk 1 — Overcomplicated physics

Mitigation:

Start simple; tune gameplay first.

## Risk 2 — Batting feels unresponsive

Mitigation:

Input buffering, animation contact markers, playtests early.

## Risk 3 — Edge system feels random

Mitigation:

Geometry-first contact model + debug overlay.

## Risk 4 — AI feels psychic

Mitigation:

Explicit reaction delay and imperfect trajectory estimates.

## Risk 5 — Multiplayer added too early

Mitigation:

No multiplayer milestone until single-player quick match passes gameplay criteria.

## Risk 6 — Codex creates architectural drift

Mitigation:

AGENTS.md, small issues, ADRs, tests, PR reviews.

## Risk 7 — Tuning constants scattered everywhere

Mitigation:

Central game-data/tuning package.

## Risk 8 — Phaser becomes game logic

Mitigation:

Strict package dependency rule.

---

# 104. Product Risk Register

## Risk — "Retro" interpreted as cheap

Mitigation:

Strong art direction, clean UX, excellent audio, intentional pixel work.

## Risk — Too simulation-heavy

Mitigation:

Assistance modes and readable controls.

## Risk — Too arcade-heavy

Mitigation:

real line/length interaction, geometry contact, meaningful player attributes.

## Risk — Small content scope feels empty

Mitigation:

practice + quick match + strong replayability before content explosion.

---

# 105. Future Expansion Possibilities

Once core is strong:

- custom teams,
- tournament editor,
- historical fictional eras,
- career mode,
- ranked seasons,
- spectator mode,
- asynchronous challenge modes,
- batting drills,
- bowling challenges,
- community tournaments,
- custom pitch conditions,
- replay sharing,
- browser leaderboards.

---

# 106. Final Architecture Rulebook

These are non-negotiable unless explicitly changed through an ADR.

1. **TypeScript is the canonical gameplay language.**
2. **React is application UI, not the physics loop.**
3. **Phaser renders the match; it does not decide the match.**
4. **The cricket engine is headless and deterministic.**
5. **The physics world uses 3D coordinates even though rendering is 2D.**
6. **Simulation uses a fixed timestep.**
7. **No `Math.random()` in canonical simulation.**
8. **AI submits the same input types as humans.**
9. **Gameplay outcomes should emerge primarily from input + geometry + attributes.**
10. **Controlled randomness represents uncertainty, not scripted drama.**
11. **Single-player is built before online multiplayer.**
12. **Multiplayer is server-authoritative.**
13. **Browser and server share the same simulation package.**
14. **Every physics/rules change requires automated tests.**
15. **Replays are input + seed + version, not recorded video.**
16. **Tuning belongs in data/config, not magic numbers spread through code.**
17. **Ian Botham-era visuals are inspiration; all production art is original.**
18. **Cricket 07-like responsiveness and control philosophy are targets; proprietary content is not copied.**
19. **Gameplay quality beats feature count.**
20. **Do not build career/ranked/live-service systems until one over is fun.**

---

# 107. Recommended Immediate Next Step

The first coding task should **not** be "make the cricket game."

It should be:

> **Create the repository foundation and an empty deterministic game engine package, with a React + Phaser browser shell and automated validation.**

Then open the first development sequence as individual GitHub issues.

The initial target directory after Issue #1–#5 should look like:

```text
browser-cricket/
├── AGENTS.md
├── apps/
│   └── web/
│       └── React + Phaser
├── packages/
│   └── cricket-engine/
│       ├── src/
│       │   ├── math/
│       │   ├── random/
│       │   └── simulation/
│       └── tests/
└── docs/
    └── decisions/
```

After that, build the **Ball Lab**.

The Ball Lab is the first real milestone because every later cricket system depends on trusting the trajectory engine.

---

# 108. Phase 0 Codex Master Prompt

Use the following as the first substantial Codex task after creating the repository:

```text
You are implementing Phase 0 of a browser cricket game.

Read AGENTS.md and all ADRs before making changes.

Product direction:
- Original retro sprite-based cricket presentation inspired by late-1980s/
  early-1990s cricket games.
- Deep timing/footwork/directional gameplay inspired by the strengths of
  classic EA cricket games.
- Browser-first.
- TypeScript canonical simulation.

Architecture constraints:
- React owns application UI.
- Phaser owns 2D rendering and game presentation.
- packages/cricket-engine owns deterministic game simulation.
- cricket-engine must not import React, Phaser, DOM, browser APIs,
  networking, database code, or Node-specific APIs.
- No Math.random() in cricket-engine.
- Use strict TypeScript.
- All future gameplay must support fixed-step deterministic simulation.

Implement:
1. pnpm monorepo.
2. apps/web using React + Vite + TypeScript.
3. Phaser installed and mounted inside a React match page.
4. Empty MatchScene rendering a placeholder pitch.
5. packages/cricket-engine.
6. Vec2/Vec3 utilities with tests.
7. seeded RandomSource implementation with deterministic tests.
8. fixed-step SimulationClock with tests proving that different host-frame
   delta sequences yield the same number of simulation ticks.
9. ESLint, Prettier, Vitest and TypeScript typecheck scripts.
10. GitHub Actions CI for lint, typecheck, tests and web build.
11. Initial ADR files documenting TypeScript engine, Phaser renderer,
    fixed timestep and deterministic PRNG.

Do not implement:
- bowling,
- batting,
- real ball physics,
- AI,
- multiplayer,
- database,
- authentication.

Before completing:
- run pnpm lint
- run pnpm typecheck
- run pnpm test
- run pnpm build

Report:
- files created/changed
- architecture decisions
- commands run
- test results
- any blocker
```

---

# 109. Phase 1 Ball-Lab Codex Prompt

After Phase 0 passes:

```text
Implement the first Ball Lab slice.

Read AGENTS.md and ADRs.

Goal:
Display and deterministically simulate one cricket ball from bowler release
until its first pitch bounce.

Implement in @game/cricket-engine:
- BallState with position and velocity Vec3.
- fixed-step integration.
- gravity.
- configurable release position.
- configurable release velocity.
- pitch plane collision.
- simple bounce using restitution and longitudinal pace retention.
- BallReleased and BallBounced game events.

Implement in apps/web:
- /dev/ball-lab route.
- Phaser visualization of pitch and ball.
- basic projection from world Vec3 into screen Vec2.
- debug text for position, velocity, tick and seed.
- reset button.
- sliders or dev inputs for release speed, lateral velocity and vertical
  velocity.

Tests:
- same seed/input produces same bounce location.
- vertical velocity changes under gravity.
- bounce occurs once at the expected pitch plane.
- outgoing vertical velocity is upward after bounce.
- harder restitution produces higher bounce.

Do not add:
- seam
- swing
- spin
- batting
- fielding
- match rules

Run lint, typecheck, tests and build.
```

---

# 110. Sources / Technology References

Architecture choices in this document were cross-checked against current official documentation on 8 August 2026.

- Phaser official documentation: https://docs.phaser.io/
  - Phaser is an HTML5 2D game framework for browsers.
  - It supports JavaScript/TypeScript, Canvas/WebGL, and integration with front-end frameworks including React.

- React official documentation — building from scratch:
  https://react.dev/learn/build-a-react-app-from-scratch
  - React documents Vite as one option for a from-scratch React + TypeScript application.

- Colyseus official documentation:
  https://docs.colyseus.io/
  - Colyseus is a Node.js multiplayer framework focused on authoritative game servers, rooms, matchmaking and state synchronization.

- Colyseus state synchronization:
  https://docs.colyseus.io/state
  - Server code owns and mutates room state; clients request changes and receive synchronized state.

---

# 111. Closing Product Statement

The project succeeds if somebody sees a screenshot and thinks:

> "This looks like a charming old cricket game."

Then they play it and realize:

> "Wait — the ball actually moved off the seam, I was late on that drive, it took my outside edge, and the slip was there because of the field setting."

That contrast is the core identity.

**Simple pixels. Serious cricket.**
