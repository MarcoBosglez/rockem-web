import './style.css';
import { TreeLibrary } from './bt/TreeLibrary.js';
import { nodeTypes } from './nodes/index.js';
import { World } from './world/World.js';
import { setupArena } from './world/setup.js';
import { AudioManager } from './audio.js';
import { createStage } from './view/stage.js';
import { BoxerView } from './view/BoxerView.js';
import { FanView } from './view/FanView.js';
import { BallView } from './view/BallView.js';
import { BirdView } from './view/BirdView.js';
import { TreePanel } from './ui/TreePanel.js';

// The original .bht files, unchanged from the C++ project.
const bhtFiles = import.meta.glob('./trees/*.bht', { query: '?raw', import: 'default', eager: true });
const trees = new TreeLibrary(bhtFiles, nodeTypes);
const audio = new AudioManager(import.meta.env.BASE_URL);

const VIEW_FOR_MODEL = { boxer: BoxerView, fan: FanView, ball: BallView, bird: BirdView };

const $ = (id) => document.getElementById(id);
const stage = createStage($('stage'));

let world = null;
let views = [];
let boxers = {};
let panels = [];
let started = false;
let koAt = null;

function newMatch() {
  for (const v of views) stage.scene.remove(v.root);
  views = [];

  world = new World({ trees, audio });
  world.on('spawn', (agent) => {
    const View = VIEW_FOR_MODEL[agent.model] ?? BallView;
    const view = new View(agent);
    agent.view = view;
    views.push(view);
    stage.scene.add(view.root);
  });
  world.on('hit', ({ target, blocked }) => target.view?.onHit?.(blocked));

  setupArena(world);
  if (startHp) for (const b of world.byType('Boxer')) b.bb.set('Health', startHp);

  const [red, blue] = ['red', 'blue'].map((t) => world.byType('Boxer').find((b) => b.team === t));
  boxers = { red, blue };
  panels = [new TreePanel($('tree-red'), red), new TreePanel($('tree-blue'), blue)];

  koAt = null;
  $('banner').hidden = true;
  $('rematch').hidden = true;
}

function updateHud() {
  for (const [team, b] of Object.entries(boxers)) {
    $(`hp-${team}`).style.width = `${(b.bb.get('Health') / 20) * 100}%`;
    $(`st-${team}`).style.width = `${(b.bb.get('Stamina') / 10) * 100}%`;
  }
  for (const p of panels) p.update();

  const redDown = boxers.red.bb.get('Health') <= 0;
  const blueDown = boxers.blue.bb.get('Health') <= 0;
  if (koAt === null && (redDown || blueDown)) {
    koAt = world.time;
    $('banner').hidden = false;
  }
  if (koAt !== null) {
    // a boxer at 0 HP can still finish its combo, so a double KO is possible
    const winner = redDown && blueDown ? null : redDown ? 'blue' : 'red';
    $('banner-winner').textContent = winner ? `${winner.toUpperCase()} WINS` : 'DOUBLE K.O.';
    $('banner').className = `banner ${winner ?? ''}`;
    if (world.time - koAt > 2.5) $('rematch').hidden = false;
  }
}

// ---------------------------------------------------------------- controls

// Sound needs a click first (browser autoplay rules), so it starts off.
let crowdLoop = null;
async function enableSound() {
  await audio.init();
  audio.setMuted(false);
  if (!crowdLoop) crowdLoop = audio.play('crowd', 0.35, { loop: true });
  $('mute').textContent = 'Sound: on';
}

function startFight() {
  $('title').hidden = true;
  started = true;
  stage.controls.autoRotate = false;
}

$('start').addEventListener('click', async () => {
  $('start').disabled = true;
  $('start').textContent = 'Loading…';
  await enableSound();
  startFight();
});

$('rematch').addEventListener('click', newMatch);

$('mute').addEventListener('click', async () => {
  if (audio.muted) {
    await enableSound();
  } else {
    audio.setMuted(true);
    $('mute').textContent = 'Sound: off';
  }
});

$('toggle-ai').addEventListener('click', () => {
  const show = document.body.classList.toggle('show-ai');
  $('toggle-ai').textContent = show ? 'Hide AI' : 'Show AI';
});
// URL options (handy for a portfolio iframe):
//   ?autoplay   skip the title screen; sound stays off until clicked
//   ?ai=0|1     force the behavior tree panels off or on
//   ?speed=4    run the simulation faster (for testing)
//   ?hp=3       start both boxers with less health, to reach the KO quickly (for testing)
const params = new URLSearchParams(location.search);
const timeScale = Math.min(Math.max(Number(params.get('speed')) || 1, 0.1), 10);
const startHp = Math.min(Math.max(Number(params.get('hp')) || 0, 0), 20);
const showAi = params.has('ai') ? params.get('ai') !== '0' : window.innerWidth >= 900;
document.body.classList.toggle('show-ai', showAi);
$('toggle-ai').textContent = showAi ? 'Hide AI' : 'Show AI';

// ---------------------------------------------------------------- loop

newMatch();
stage.controls.autoRotate = true;
stage.controls.autoRotateSpeed = 0.6;
if (params.has('autoplay')) startFight();

let last = performance.now();
function frame(now) {
  // clamp so a background tab doesn't come back with a huge step. The rAF timestamp
  // can also be slightly earlier than the performance.now() `last` started from,
  // and a negative dt would make all the smoothing run backwards.
  const dt = Math.min(Math.max((now - last) / 1000, 0), 1 / 20);
  last = now;

  // big time scales take several steps so movement and punches stay accurate
  const steps = Math.ceil(timeScale);
  if (started) for (let i = 0; i < steps; i++) world.update((dt * timeScale) / steps);
  for (const v of views) v.update(dt * timeScale);
  updateHud();

  stage.controls.update();
  stage.renderer.render(stage.scene, stage.camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
