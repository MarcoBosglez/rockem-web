// Port of Source/Student/Project_1/HelperFunctions/Helper.cpp

export const BoxerTypeName = 'Boxer';
export const RedFanTypeName = 'RedFan';
export const BlueFanTypeName = 'BlueFan';

/** The boxer on the same team as `self` (the C++ version matched by color). */
export function findBoxerByTeam(self) {
  return self.world.byType(BoxerTypeName).find((b) => b.team === self.team) ?? null;
}

/** The other boxer. */
export function findOpponent(self) {
  return self.world.byType(self.type).find((a) => a !== self) ?? null;
}

/** The member of `self`'s group in formation slot 0. */
export function findFormationLeader(self) {
  return self.world.byType(self.type).find((a) => a.bb.get('FormationSlot') === 0) ?? null;
}

/** Where `slot` should stand in a wedge (V shape) behind `leader`. */
export function wedgeOffsetTarget(leader, slot, spacing) {
  const row = Math.floor((slot + 1) / 2);
  const side = slot % 2 === 1 ? 1 : -1;

  return leader.position.clone()
    .addScaledVector(leader.right(), side * row * spacing)
    .addScaledVector(leader.forward(), -row * spacing);
}

/**
 * Shared punch logic for L_LeftPunch / L_RightPunch.
 * `state` holds the node's timer and hasHit (C++ passed them by reference).
 * Returns true when the punch is finished.
 */
export function updatePunch(boxer, dt, state, punchPose, staminaCost) {
  const attackRange = 5.0;
  const attackDamage = 1.0;

  state.timer -= dt;

  const bb = boxer.bb;
  const stamina = bb.get('Stamina');

  if (stamina > 0) {
    // find the closest other boxer
    let enemy = null;
    let closestDistance = Infinity;
    for (const a of boxer.world.byType(boxer.type)) {
      if (a === boxer) continue;
      const d = boxer.position.distanceTo(a.position);
      if (d < closestDistance) {
        closestDistance = d;
        enemy = a;
      }
    }

    boxer.pose = punchPose;

    // land a hit; a blocked hit does a third of the damage
    if (!state.hasHit && enemy && closestDistance <= attackRange) {
      const enemyBlocking = enemy.bb.get('isBlocking');
      const damage = enemyBlocking ? attackDamage / 3 : attackDamage;

      boxer.world.audio.play(enemyBlocking ? 'block' : 'punch');
      enemy.bb.set('Health', Math.max(0, enemy.bb.get('Health') - damage));
      boxer.world.emit('hit', { attacker: boxer, target: enemy, blocked: enemyBlocking });

      state.hasHit = true;
    }
  }

  if (state.timer <= 0) {
    bb.set('Stamina', Math.max(0, stamina - staminaCost));
    boxer.pose = 'idle';
    return true;
  }

  return false;
}
