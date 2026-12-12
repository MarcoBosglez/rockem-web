// Port of Source/Student/Project_1/Setup.cpp: places everyone in the arena.
// World units match the C++ project: the ring is centered at (50, 0, 50) and
// the boxers fight along the z axis.

import { Vector3 } from 'three';

export const RING_CENTER = { x: 50, y: 0, z: 50 };
export const CANVAS_HEIGHT = 7;

/** @param {import('./World.js').World} world */
export function setupArena(world) {
  // BOXERS (red faces +z, blue faces -z)
  const boxer = (team, z, ringMin, ringMax, lightColor) =>
    world.spawn({
      type: 'Boxer',
      team,
      model: 'boxer',
      tree: team === 'red' ? 'RedBoxer' : 'BlueBoxer',
      position: { x: 50, y: CANVAS_HEIGHT, z },
      yaw: team === 'red' ? 0 : Math.PI,
      speed: 50,
      bb: {
        Health: 20,
        Stamina: 10,
        isBlocking: false,
        RingMin: ringMin,
        RingMax: ringMax,
        LightColor: lightColor, // winner lights
      },
    });

  boxer('red', 48, 45, 48, [1.0, 0.15, 0.1]);
  boxer('blue', 54, 52, 55, [0.1, 0.3, 1.0]);

  // CROWD: 6 rows of 8 per side, each row 5 units further back and up.
  // Each fan runs BoxingCrowd: the wave during the fight, then cheer or sit after the KO.
  const rows = 6;
  const perRow = 8;
  const x = 30;
  for (const team of ['red', 'blue']) {
    let z = team === 'red' ? 20 : 80;
    let y = 5;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < perRow; j++) {
        const position = { x: j * 6 + x, y, z };
        world.spawn({
          type: team === 'red' ? 'RedFan' : 'BlueFan',
          team,
          model: 'fan',
          tree: 'BoxingCrowd',
          position,
          yaw: team === 'red' ? 0 : Math.PI,
          speed: 20,
          bb: { FormationSlot: j, Row: i, SeatPos: new Vector3().copy(position) },
        });
      }
      z += team === 'red' ? -5 : 5;
      y += 5;
    }
  }

  // RING LIGHT FORMATION: a leader plus followers spaced along a square path.
  // (Spawned only if the Lights tree can run; otherwise they'd just pile up in the middle.)
  if (world.trees.canBuild('Lights')) {
    const lightCount = 115;
    const template = [{ x: 0, y: 0 }]; // leader
    for (let i = 2; i <= lightCount; i += 2) {
      template.push({ x: i, y: 0 }, { x: -i, y: 0 });
    }

    for (let i = 0; i < lightCount; i++) {
      world.spawn({
        type: 'Lights',
        tree: 'Lights',
        model: 'ball',
        position: RING_CENTER,
        scale: 0.1,
        speed: 40, // faster than PathSpeed so followers keep up
        color: [0.35, 0.35, 0.3],
        bb: {
          FormationSlot: i,
          TemplateSpot: template[i],
          RingCenter: new Vector3(RING_CENTER.x, 1, RING_CENTER.z), // y 1 keeps the lights above the floor
          RingHalfSize: 28,
          PathSpeed: 30,
          LitColor: [1.0, 0.75, 0.4],
          PathDistance: 0,
          Glow: 0,
        },
      });
    }
  }
}
