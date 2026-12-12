// A toy-style boxer built from basic shapes. Reads agent.position / yaw / pitch / pose
// and smooths between poses, instead of the C++ version's instant model swaps.

import * as THREE from 'three';

const TEAM = {
  red: { main: 0xd8332a, glove: 0xe8261c, dark: 0x7a1712 },
  blue: { main: 0x2a5bd8, glove: 0x1f56f0, dark: 0x13286e },
};
const SKIN = 0xe0b48a;

const geo = {
  leg: new THREE.BoxGeometry(0.8, 2.8, 0.9),
  shoe: new THREE.BoxGeometry(0.9, 0.5, 1.3),
  trunks: new THREE.BoxGeometry(2.4, 1.4, 1.5),
  band: new THREE.BoxGeometry(2.5, 0.3, 1.6),
  torso: new THREE.BoxGeometry(2.6, 2.6, 1.5),
  neck: new THREE.CylinderGeometry(0.4, 0.45, 0.6, 10),
  head: new THREE.SphereGeometry(0.95, 20, 14),
  headgear: new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
  eye: new THREE.SphereGeometry(0.12, 8, 6),
  shoulder: new THREE.SphereGeometry(0.55, 14, 10),
  arm: new THREE.CylinderGeometry(0.3, 0.3, 1, 10),
  glove: new THREE.SphereGeometry(0.72, 16, 12),
};

const SHOULDER_Y = 5.9;
const SHOULDER_X = 1.55;

// Glove targets in the boxer's local space (+z is forward, +x is the boxer's left).
const POSES = {
  idle: { left: [0.8, 6.5, 1.4], right: [-0.8, 6.5, 1.4], lean: 0, twist: 0 },
  punchLeft: { left: [0.3, 6.9, 2.7], right: [-0.8, 6.6, 1.2], lean: 0.12, twist: -0.3 },
  punchRight: { left: [0.8, 6.6, 1.2], right: [-0.3, 6.9, 2.7], lean: 0.12, twist: 0.3 },
  block: { left: [0.5, 7.2, 1.5], right: [-0.5, 7.2, 1.5], lean: -0.05, twist: 0 },
};

function part(geometry, color, x, y, z) {
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export class BoxerView {
  constructor(agent) {
    this.agent = agent;
    const c = TEAM[agent.team];

    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    this.body = new THREE.Group(); // leans and bobs inside root
    this.root.add(this.body);

    const b = this.body;
    for (const sx of [-1, 1]) {
      b.add(part(geo.leg, SKIN, sx * 0.65, 1.6, 0));
      b.add(part(geo.shoe, 0xf2f2f2, sx * 0.65, 0.25, 0.15));
      b.add(part(geo.shoulder, SKIN, sx * SHOULDER_X, SHOULDER_Y, 0));
    }
    b.add(part(geo.trunks, c.main, 0, 3.4, 0));
    b.add(part(geo.band, 0xf2f2f2, 0, 4.05, 0));
    b.add(part(geo.torso, SKIN, 0, 5.3, 0));
    b.add(part(geo.neck, SKIN, 0, 6.8, 0));

    this.head = part(geo.head, SKIN, 0, 7.5, 0);
    this.head.add(part(geo.headgear, c.dark, 0, 0.08, 0));
    this.head.add(part(geo.eye, 0x111111, 0.32, 0.12, 0.85));
    this.head.add(part(geo.eye, 0x111111, -0.32, 0.12, 0.85));
    b.add(this.head);

    this.arms = {};
    for (const side of ['left', 'right']) {
      const sx = side === 'left' ? 1 : -1;
      const glove = part(geo.glove, c.glove, ...POSES.idle[side]);
      glove.scale.set(1, 1, 1.15);
      const arm = part(geo.arm, SKIN, 0, 0, 0);
      b.add(glove, arm);
      this.arms[side] = { glove, arm, shoulder: new THREE.Vector3(sx * SHOULDER_X, SHOULDER_Y, 0) };
    }

    this.lean = 0;
    this.twist = 0;
    this.fall = 0;
    this.flinch = 0;
    this.time = Math.random() * 10;
    this.syncTransform();
  }

  /** Called when this boxer gets hit. */
  onHit(blocked) {
    this.flinch = blocked ? 0.4 : 1;
    if (!blocked) {
      this.head.material.emissive.setHex(0xff2200);
      this.head.material.emissiveIntensity = 0.6;
    }
  }

  syncTransform() {
    const a = this.agent;
    this.root.position.copy(a.position);
    this.root.rotation.y = a.yaw;
  }

  update(dt) {
    const a = this.agent;
    const pose = POSES[a.pose] ?? POSES.idle;
    const k = 1 - Math.exp(-dt * 28); // fast smoothing: punches only last 0.1 to 0.3 s
    this.time += dt;

    this.syncTransform();

    // fall over backward on KO, and lift a little so the body lies on the canvas
    this.fall += (a.pitch - this.fall) * (1 - Math.exp(-dt * 6));
    this.root.rotation.x = -this.fall;
    this.root.position.y += Math.sin(this.fall) * 0.75;

    // guard bob while standing
    const standing = a.pitch === 0;
    const bob = standing ? Math.sin(this.time * 7) * 0.12 : 0;
    this.body.position.y = bob;

    this.flinch = Math.max(0, this.flinch - dt * 5);
    this.lean += (pose.lean - this.lean) * k;
    this.twist += (pose.twist - this.twist) * k;
    this.body.rotation.x = this.lean - this.flinch * 0.25;
    this.body.rotation.y = this.twist;
    this.head.material.emissiveIntensity = Math.max(0, this.head.material.emissiveIntensity - dt * 4);

    for (const side of ['left', 'right']) {
      const { glove, arm, shoulder } = this.arms[side];
      const [x, y, z] = standing ? pose[side] : [shoulder.x * 1.6, shoulder.y - 1.5, 0.5];
      glove.position.x += (x - glove.position.x) * k;
      glove.position.y += (y + bob * 0.5 - glove.position.y) * k;
      glove.position.z += (z - glove.position.z) * k;

      // stretch the arm cylinder from shoulder to glove
      const dir = glove.position.clone().sub(shoulder);
      const len = dir.length();
      arm.position.copy(shoulder).addScaledVector(dir, 0.5);
      arm.scale.set(1, len, 1);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
  }
}
