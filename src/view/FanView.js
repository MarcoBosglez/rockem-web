// A spectator. Poses: 'idle' (seated, hands down) and 'cheer' (standing, arms up).

import * as THREE from 'three';

const SHIRT = { red: 0xc8392f, blue: 0x2f5cc8 };
const SKINS = [0xf1c9a5, 0xe0ac7e, 0xc68642, 0x8d5524, 0xf6d7b8];

const geo = {
  body: new THREE.CylinderGeometry(0.9, 1.1, 2.6, 10),
  head: new THREE.SphereGeometry(0.75, 12, 10),
  arm: new THREE.CylinderGeometry(0.22, 0.22, 1.8, 8),
};
geo.arm.translate(0, -0.9, 0); // pivot at the shoulder

const materials = new Map();
function mat(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  return materials.get(color);
}

export class FanView {
  constructor(agent) {
    this.agent = agent;
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];

    this.root = new THREE.Group();
    this.figure = new THREE.Group();
    this.root.add(this.figure);

    const body = new THREE.Mesh(geo.body, mat(SHIRT[agent.team]));
    body.position.y = 1.3;
    const head = new THREE.Mesh(geo.head, mat(skin));
    head.position.y = 3.2;
    this.figure.add(body, head);

    this.arms = [-1, 1].map((sx) => {
      const arm = new THREE.Mesh(geo.arm, mat(skin));
      arm.position.set(sx * 1.05, 2.4, 0);
      this.figure.add(arm);
      return { arm, sx };
    });

    this.raise = 0;
    this.time = Math.random() * 10;
  }

  update(dt) {
    const a = this.agent;
    this.time += dt;
    this.root.position.copy(a.position);
    this.root.rotation.y = a.yaw;

    const cheering = a.pose === 'cheer';
    this.raise += ((cheering ? 1 : 0) - this.raise) * (1 - Math.exp(-dt * 12));

    // seated sits a bit lower; cheering stands, bounces and waves
    // (the wave's big jump comes from L_Wave moving agent.position)
    const bounce = cheering ? Math.abs(Math.sin(this.time * 9)) * 0.5 : 0;
    this.figure.position.y = -0.6 + this.raise * 0.6 + bounce;
    for (const { arm, sx } of this.arms) {
      const wave = cheering ? Math.sin(this.time * 12 + sx) * 0.25 : 0;
      arm.rotation.z = sx * (0.15 + this.raise * (2.6 + wave));
    }
  }
}
