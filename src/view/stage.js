// Renderer, camera, lighting and the static arena (ring, floor, bleachers).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RING_CENTER, CANVAS_HEIGHT } from '../world/setup.js';

const BG = 0x0d0d1a;
const RING_HALF = 15;

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 140, 300);

  // Side-on view like the original camera, so red is on the left and blue on the right.
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 600);
  // far enough back to see the front rows of both crowds, like the original camera
  camera.position.set(-4, 38, 50);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(RING_CENTER.x, CANVAS_HEIGHT + 1, RING_CENTER.z);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 18;
  controls.maxDistance = 150;
  controls.maxPolarAngle = 1.45;
  controls.update();

  addLights(scene);
  addArena(scene);

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // pull back on narrow screens so both boxers stay in frame
    camera.fov = camera.aspect < 1 ? 70 : 42;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, controls };
}

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0x8090c0, 0x101018, 0.9));

  // big spotlight over the ring
  const spot = new THREE.SpotLight(0xfff2dd, 3800, 0, 0.55, 0.45, 1.6);
  spot.position.set(RING_CENTER.x, 75, RING_CENTER.z);
  spot.target.position.set(RING_CENTER.x, CANVAS_HEIGHT, RING_CENTER.z);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 30;
  spot.shadow.camera.far = 90;
  spot.shadow.bias = -0.0005;
  scene.add(spot, spot.target);

  // team-colored fill from each corner
  const red = new THREE.PointLight(0xff4030, 500, 90, 1.5);
  red.position.set(RING_CENTER.x - 10, 25, RING_CENTER.z - 30);
  const blue = new THREE.PointLight(0x3060ff, 500, 90, 1.5);
  blue.position.set(RING_CENTER.x - 10, 25, RING_CENTER.z + 30);
  scene.add(red, blue);
}

function mesh(geometry, color, opts = {}) {
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function addArena(scene) {
  const { x: cx, z: cz } = RING_CENTER;

  // floor
  const floor = mesh(new THREE.PlaneGeometry(400, 400), 0x161825);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  scene.add(floor);

  // ring platform: skirt + canvas
  const skirt = mesh(new THREE.BoxGeometry(RING_HALF * 2 - 0.6, CANVAS_HEIGHT - 0.3, RING_HALF * 2 - 0.6), 0x1b2140);
  skirt.position.set(cx, (CANVAS_HEIGHT - 0.3) / 2, cz);
  const canvas = mesh(new THREE.BoxGeometry(RING_HALF * 2 + 1, 0.3, RING_HALF * 2 + 1), 0xc9ccd6, { roughness: 0.95 });
  canvas.position.set(cx, CANVAS_HEIGHT - 0.15, cz);
  scene.add(skirt, canvas);

  // logo circle in the middle of the canvas
  const logo = new THREE.Mesh(
    new THREE.RingGeometry(5, 5.6, 48),
    new THREE.MeshStandardMaterial({ color: 0xf2b33d, roughness: 0.6 }),
  );
  logo.rotation.x = -Math.PI / 2;
  logo.position.set(cx, CANVAS_HEIGHT + 0.02, cz);
  logo.receiveShadow = true;
  scene.add(logo);

  // corner posts: red corner and blue corner on their boxers' sides, white neutrals
  const postGeo = new THREE.CylinderGeometry(0.45, 0.45, 8, 12);
  const padGeo = new THREE.BoxGeometry(1.3, 5.2, 1.3);
  const corners = [
    [-1, -1, 0xd8332a], [1, -1, 0xeeeeee],
    [-1, 1, 0xeeeeee], [1, 1, 0x2a5bd8],
  ];
  const posts = corners.map(([sx, sz, padColor]) => {
    const x = cx + sx * RING_HALF;
    const z = cz + sz * RING_HALF;
    const post = mesh(postGeo, 0x9aa0b0, { metalness: 0.6, roughness: 0.4 });
    post.position.set(x, CANVAS_HEIGHT + 4, z);
    const pad = mesh(padGeo, padColor);
    pad.position.set(x - sx * 0.5, CANVAS_HEIGHT + 4.2, z - sz * 0.5);
    scene.add(post, pad);
    return new THREE.Vector3(x - sx * 0.5, 0, z - sz * 0.5);
  });

  // three ropes between neighboring posts
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });
  const order = [0, 1, 3, 2, 0];
  for (const h of [2.2, 4.0, 5.8]) {
    for (let i = 0; i < 4; i++) {
      const a = posts[order[i]].clone().setY(CANVAS_HEIGHT + h);
      const b = posts[order[i + 1]].clone().setY(CANVAS_HEIGHT + h);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, a.distanceTo(b), 8), ropeMat);
      rope.position.copy(a).add(b).multiplyScalar(0.5);
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      rope.castShadow = true;
      scene.add(rope);
    }
  }

  // bleachers under each crowd: one step per row (matches the fan rows in setup.js).
  // Each step's front edge sits 1 in front of its row, which leaves room for the
  // ring lights running along z = 22 and z = 78.
  const stepColors = [0x232842, 0x1d2238];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const top = 5 + 5 * i;
      const rowZ = side < 0 ? 20 - 5 * i : 80 + 5 * i;
      const front = rowZ - side * 1.0;
      const back = rowZ + side * 4.0; // meets the next row up
      const step = mesh(new THREE.BoxGeometry(52, top, Math.abs(back - front)), stepColors[i % 2]);
      step.position.set(51, top / 2, (front + back) / 2);
      step.castShadow = false;
      scene.add(step);
    }
  }
}
