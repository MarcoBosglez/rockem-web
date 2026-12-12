import { Color, Vector3 } from 'three';

/** Key/value store, like the engine's Blackboard. */
export class Blackboard {
  constructor(values = {}) {
    this.values = new Map(Object.entries(values));
  }

  get(key) {
    if (!this.values.has(key)) console.warn(`Blackboard has no "${key}"`);
    return this.values.get(key);
  }

  set(key, value) {
    this.values.set(key, value);
  }

  has(key) {
    return this.values.has(key);
  }
}

/**
 * A thing in the world with an optional behavior tree.
 * Logic only: the 3D view for each agent lives in src/view/ and just reads these fields.
 */
export class Agent {
  constructor(world, opts) {
    this.world = world;
    this.type = opts.type;               // 'Boxer', 'RedFan', 'Lights', ...
    this.team = opts.team ?? null;       // 'red' | 'blue' | null
    this.model = opts.model ?? 'ball';   // which view draws it: 'boxer' | 'fan' | 'ball'
    this.position = new Vector3().copy(opts.position ?? { x: 0, y: 0, z: 0 });
    this.yaw = opts.yaw ?? 0;
    this.pitch = opts.pitch ?? 0;
    this.scale = opts.scale ?? 1;
    this.speed = opts.speed ?? 10;
    this.color = new Color(...(opts.color ?? [1, 1, 1]));
    this.pose = 'idle';                  // replaces the C++ model swapping
    this.bb = new Blackboard(opts.bb);
    this.tree = null;
  }

  /** Unit vector the agent faces. yaw 0 faces +z. */
  forward() {
    return new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  right() {
    return new Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
  }

  /** Moves toward `target` at this.speed and turns to face the direction of travel. */
  moveToward(target, dt) {
    const delta = new Vector3().subVectors(target, this.position);
    const dist = delta.length();
    if (dist < 1e-4) return;

    this.position.addScaledVector(delta, Math.min(dist, this.speed * dt) / dist);
    if (delta.x * delta.x + delta.z * delta.z > 1e-6) {
      this.yaw = Math.atan2(delta.x, delta.z);
    }
  }

  update(dt) {
    this.tree?.update(dt);
  }
}
