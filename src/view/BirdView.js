// A little cartoon bird for the KO birds (the C++ version used plain balls).
// Faces agent.yaw and flaps its wings.

import * as THREE from 'three';

const YELLOW = new THREE.MeshStandardMaterial({ color: 0xffd21a, roughness: 0.5, emissive: 0x664a00 });
const ORANGE = new THREE.MeshStandardMaterial({ color: 0xff8a1a, roughness: 0.5 });
const BLACK = new THREE.MeshBasicMaterial({ color: 0x111111 });

const geo = {
  body: new THREE.SphereGeometry(0.5, 14, 10),
  head: new THREE.SphereGeometry(0.32, 12, 8),
  beak: new THREE.ConeGeometry(0.12, 0.3, 8),
  eye: new THREE.SphereGeometry(0.06, 6, 4),
  wing: new THREE.BoxGeometry(0.7, 0.06, 0.4),
};
geo.wing.translate(0.35, 0, 0); // hinge at the body

export class BirdView {
  constructor(agent) {
    this.agent = agent;
    this.root = new THREE.Group();

    const body = new THREE.Mesh(geo.body, YELLOW);
    body.scale.set(1, 0.85, 1.2);
    const head = new THREE.Mesh(geo.head, YELLOW);
    head.position.set(0, 0.35, 0.5);
    const beak = new THREE.Mesh(geo.beak, ORANGE);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.32, 0.85);
    this.root.add(body, head, beak);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(geo.eye, BLACK);
      eye.position.set(sx * 0.15, 0.45, 0.76);
      this.root.add(eye);
    }

    this.wings = [-1, 1].map((sx) => {
      const wing = new THREE.Mesh(geo.wing, YELLOW);
      wing.position.set(sx * 0.35, 0.1, 0);
      wing.scale.x = sx;
      this.root.add(wing);
      return { wing, sx };
    });

    this.time = Math.random() * 10;
  }

  update(dt) {
    const a = this.agent;
    this.time += dt;
    this.root.position.copy(a.position);
    this.root.rotation.y = a.yaw;
    this.root.scale.setScalar(a.scale / 0.06); // spawned at 0.06, like the C++ ball scale

    const flap = Math.sin(this.time * 18) * 0.7;
    for (const { wing, sx } of this.wings) wing.rotation.z = sx * flap;
  }
}
