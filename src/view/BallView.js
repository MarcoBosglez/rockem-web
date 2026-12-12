// Glowing sphere, the stand-in for the engine's ball.sdkmesh (used by the ring lights).
// Tinted by agent.color every frame, so nodes can light it up with agent.color.setRGB(...).

import * as THREE from 'three';

// agent.scale 0.1 gives radius 0.6
const geometry = new THREE.SphereGeometry(6, 12, 8);

export class BallView {
  constructor(agent) {
    this.agent = agent;
    this.material = new THREE.MeshBasicMaterial();
    this.root = new THREE.Mesh(geometry, this.material);
  }

  update() {
    const a = this.agent;
    this.root.position.copy(a.position);

    // The C++ engine used colors as plain sRGB, so read agent.color that way
    // (otherwise the "dim" 0.35 gray would come out almost white).
    const { r, g, b } = a.color;
    this.material.color.setRGB(r, g, b, THREE.SRGBColorSpace);

    // lit lights swell a little
    const brightness = Math.max(r, g, b);
    this.root.scale.setScalar(a.scale * (brightness > 0.5 ? 1.35 : 1));
  }
}
