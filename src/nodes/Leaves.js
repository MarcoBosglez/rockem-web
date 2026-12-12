// Ports of Source/Student/Project_1/Leaf/*.cpp
//
// Agent API cheat sheet (C++ -> JS):
//   agent->get_position() / set_position(p)   agent.position  (a THREE.Vector3; mutate it or .copy())
//   agent->get_yaw() / set_yaw(y)             agent.yaw
//   agent->set_pitch(p)                       agent.pitch
//   agent->get_forward_vector()               agent.forward()
//   agent->get_right_vector()                 agent.right()
//   agent->get_movement_speed()               agent.speed
//   agent->move_toward_point(p, dt)           agent.moveToward(p, dt)
//   agent->set_color(c)                       agent.color.set(r, g, b)
//   agent->setAgentModel(RedBoxerLeft)        agent.pose = 'punchLeft'   (fans: 'idle' | 'cheer')
//   agents->get_all_agents_by_type("Boxer")   this.world.byType('Boxer')
//   audioManager->PlaySoundEffect(L"...")     this.world.audio.play('punch')

import { Vector3 } from 'three';
import { Leaf } from '../bt/Node.js';
import { range } from '../bt/rng.js';
import {
  BlueFanTypeName, BoxerTypeName, findFormationLeader, updatePunch, wedgeOffsetTarget,
} from './Helper.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// ---------------------------------------------------------------- boxers

class PunchLeaf extends Leaf {
  pose = 'punchLeft';
  staminaCost = 0;

  onEnter() {
    this.timer = range(0.1, 0.3);
    this.hasHit = false;

    const isBlocking = this.bb.get('isBlocking');
    const stamina = this.bb.get('Stamina');
    if (!isBlocking || stamina > 0) this.world.audio.play('woosh', 0.6);
  }

  onUpdate(dt) {
    if (updatePunch(this.agent, dt, this, this.pose, this.staminaCost)) this.succeed();
  }
}

export class L_LeftPunch extends PunchLeaf {
  pose = 'punchLeft';
  staminaCost = 0;
}

export class L_RightPunch extends PunchLeaf {
  pose = 'punchRight';
  staminaCost = 1;
}

/** Guards for 2 s. Only puts the gloves up when stamina is low; refills stamina if empty. */
export class L_Block extends Leaf {
  onEnter() {
    this.timer = 2.0;
  }

  onUpdate(dt) {
    this.timer -= dt;
    const stamina = this.bb.get('Stamina');

    if (stamina <= 5) {
      this.bb.set('isBlocking', true);
      this.agent.pose = 'block';
    }

    if (this.timer <= 0) {
      this.bb.set('isBlocking', false);
      if (stamina <= 0) this.bb.set('Stamina', 10);
      this.agent.pose = 'idle';
      this.succeed();
    }
  }
}

const moveDuration = 0.2;

/** Steps toward the opponent along the fight line, staying inside RingMin..RingMax. */
export class L_MoveForward extends Leaf {
  onEnter() {
    this.timer = moveDuration;
  }

  onUpdate(dt) {
    const p = this.agent.position;
    p.z += this.agent.forward().z * this.agent.speed * dt;
    p.z = clamp(p.z, this.bb.get('RingMin'), this.bb.get('RingMax'));

    this.timer -= dt;
    if (this.timer <= 0) this.succeed();
  }
}

/** Steps away from the opponent along the fight line. */
export class L_MoveBack extends Leaf {
  onEnter() {
    this.timer = moveDuration;
  }

  onUpdate(dt) {
    const p = this.agent.position;
    p.z -= this.agent.forward().z * this.agent.speed * dt;
    p.z = clamp(p.z, this.bb.get('RingMin'), this.bb.get('RingMax'));

    this.timer -= dt;
    if (this.timer <= 0) this.succeed();
  }
}

/** Falls over, and calls in the KO birds. Never finishes: a KO is final. */
export class L_Die extends Leaf {
  onEnter() {
    const { world, agent } = this;

    world.audio.play('ko');
    world.audio.play('ko-birds', 0.7);
    agent.pitch = Math.PI / 2; // fall
    agent.pose = 'idle';

    // KO birds circling the loser's head. The C++ offsets (8 up, 6 back) fit the
    // .sdkmesh boxer; these fit the web boxer, whose head lands ~7.5 behind its feet.
    if (world.trees.canBuild('KOBirds')) {
      const headHeight = 3.0;
      const behind = agent.team === 'red' ? -7.0 : 7.0;
      const center = agent.position.clone().add({ x: 0, y: headHeight, z: behind });

      for (let i = 0; i < 5; i++) {
        world.spawn({
          type: 'KOBirds',
          tree: 'KOBirds',
          model: 'bird',
          position: center,
          color: [1.0, 0.9, 0.1],
          scale: 0.06,
          speed: 30,
          bb: { FormationSlot: i, Center: center.clone(), Angle: 0 },
        });
      }
    }
  }
}

/** Victory dance: hop for a second, spin, repeat. Never finishes. */
export class L_Dance extends Leaf {
  static jumpHeight = 5.0;
  static jumpSpeed = 8.0;
  static bounceDuration = 1.0;
  static spinDuration = 0.8;
  static spinSpeed = Math.PI * 2 * 2.5;

  onEnter() {
    this.elapsedTime = 0;
    this.basePosition = this.agent.position.clone();
    this.baseYaw = this.agent.yaw;
  }

  onUpdate(dt) {
    const { jumpHeight, jumpSpeed, bounceDuration, spinDuration, spinSpeed } = L_Dance;
    this.elapsedTime += dt;
    const cycleTime = this.elapsedTime % (bounceDuration + spinDuration);

    if (cycleTime < bounceDuration) {
      const hop = jumpHeight * Math.abs(Math.sin(cycleTime * jumpSpeed));
      this.agent.position.copy(this.basePosition).y += hop;
      this.agent.yaw = this.baseYaw;
    } else {
      this.agent.position.copy(this.basePosition);
      this.agent.yaw = this.baseYaw + spinSpeed * (cycleTime - bounceDuration);
    }
  }
}

// ---------------------------------------------------------------- crowd

/** Stands up and cheers for 0.5 to 1.5 s. */
export class L_Cheer extends Leaf {
  onEnter() {
    this.timer = range(0.5, 1.5);
    this.agent.pose = 'cheer';
  }

  onUpdate(dt) {
    this.timer -= dt;
    if (this.timer < 0) this.succeed();
  }
}

/** Does nothing for 0.1 to 0.3 s. */
export class L_Idle extends Leaf {
  onEnter() {
    this.timer = range(0.1, 0.3);
  }

  onUpdate(dt) {
    this.timer -= dt;
    if (this.timer < 0) this.succeed();
  }
}

/**
 * Stadium wave. Every fan runs this at the same time, and each one jumps when the
 * wave reaches its seat: along the blue side first, then back along the red side.
 */
export class L_Wave extends Leaf {
  static seatsPerSide = 15;
  static delayPerSeat = 0.12;
  static jumpDuration = 0.35;
  static jumpHeight = 6.0;
  static cycleGap = 0.6;

  onEnter() {
    this.waveTime = 0;
    this.basePosition = this.agent.position.clone();
  }

  onUpdate(dt) {
    const { seatsPerSide, delayPerSeat, jumpDuration, jumpHeight, cycleGap } = L_Wave;
    this.waveTime += dt;

    const slot = this.bb.get('FormationSlot');
    const seatOrder = this.agent.type === BlueFanTypeName ? seatsPerSide - 1 - slot : seatsPerSide + slot;
    const localTime = this.waveTime - seatOrder * delayPerSeat;

    if (localTime >= 0 && localTime <= jumpDuration) {
      this.agent.pose = 'cheer';
      const hop = jumpHeight * Math.sin(Math.PI * (localTime / jumpDuration));
      this.agent.position.copy(this.basePosition).y += hop;
    } else {
      this.agent.pose = 'idle';
      this.agent.position.copy(this.basePosition);
    }

    const cycleDuration = (2 * seatsPerSide - 1) * delayPerSeat + jumpDuration + cycleGap;
    if (this.waveTime >= cycleDuration) this.succeed();
  }
}

// ---------------------------------------------------------------- ring lights

const dimColor = [0.35, 0.35, 0.3];

/**
 * Point `distance` along the clockwise square path around `center`, pushed `side`
 * units out from whichever edge it lands on (negative pushes toward the ring).
 */
function pointOnPath(center, halfSize, distance, side) {
  const edgeLength = 2 * halfSize;
  const lapLength = 4 * edgeLength;

  // keep distance inside one lap so the path loops forever
  distance %= lapLength;
  if (distance < 0) distance += lapLength;

  const edge = Math.floor(distance / edgeLength) % 4;
  const along = distance - edge * edgeLength;
  const h = halfSize;
  let x;
  let z;

  if (edge === 0) { x = h + side; z = -h + along; }        // top side
  else if (edge === 1) { x = h - along; z = h + side; }    // right side
  else if (edge === 2) { x = -h - side; z = h - along; }   // bottom side
  else { x = -h + along; z = -h - side; }                  // left side

  return new Vector3(center.x + x, center.y, center.z + z);
}

/**
 * Light formation chasing around the ring for 1 s. Slot 0 leads along the path;
 * the rest hold their TemplateSpot offset behind or ahead of it.
 */
export class L_CircleRing extends Leaf {
  static burstDuration = 1.0; // then yields so L_LightUpDown gets a turn

  onEnter() {
    this.timer = L_CircleRing.burstDuration;
  }

  onUpdate(dt) {
    const bb = this.bb;
    const slot = bb.get('FormationSlot');

    // leader moves, rest follow
    let leaderDistance = 0;
    if (slot === 0) {
      leaderDistance = bb.get('PathDistance') + bb.get('PathSpeed') * dt;
      bb.set('PathDistance', leaderDistance);
    } else {
      const leader = findFormationLeader(this.agent);
      if (leader) leaderDistance = leader.bb.get('PathDistance');
    }

    const spot = bb.get('TemplateSpot');
    const target = pointOnPath(bb.get('RingCenter'), bb.get('RingHalfSize'), leaderDistance - spot.x, spot.y);
    this.agent.moveToward(target, dt);

    // lights on or off
    const glow = Math.max(0, bb.get('Glow') - dt);
    bb.set('Glow', glow);
    this.agent.color.setRGB(...(glow > 0 ? bb.get('LitColor') : dimColor));

    this.timer -= dt;
    if (this.timer <= 0) this.succeed();
  }
}

/** 30% chance to flash this light for 1 s. */
export class L_LightUpDown extends Leaf {
  onEnter() {
    if (Math.random() < 0.3) this.bb.set('Glow', 1.0);
  }

  onUpdate() {
    this.succeed();
  }
}

/** After the KO: light up in the winner's color. */
export class L_WinnerLights extends Leaf {
  onEnter() {
    for (const b of this.world.byType(BoxerTypeName)) {
      if (b.bb.get('Health') > 0) {
        this.bb.set('LitColor', b.bb.get('LightColor'));
        this.bb.set('Glow', 1.0);
      }
    }
  }

  onUpdate() {
    this.succeed();
  }
}

// ---------------------------------------------------------------- KO birds

/** Slot 0 circles the knocked-out boxer's head; the rest follow in a V behind it. */
export class L_WedgeFormation extends Leaf {
  static orbitRadius = 4.0;
  static orbitSpeed = 3.0;
  static slotSpacing = 1.5;

  onUpdate(dt) {
    const { orbitRadius, orbitSpeed, slotSpacing } = L_WedgeFormation;
    const bb = this.bb;
    const slot = bb.get('FormationSlot');

    if (slot === 0) {
      const angle = bb.get('Angle') + orbitSpeed * dt;
      bb.set('Angle', angle);

      const center = bb.get('Center');
      this.agent.position.set(
        center.x + Math.cos(angle) * orbitRadius,
        center.y,
        center.z + Math.sin(angle) * orbitRadius,
      );

      // face along the circle
      this.agent.yaw = Math.atan2(-Math.sin(angle), Math.cos(angle));
    } else {
      const leader = findFormationLeader(this.agent);
      if (leader) this.agent.moveToward(wedgeOffsetTarget(leader, slot, slotSpacing), dt);
    }
  }
}
