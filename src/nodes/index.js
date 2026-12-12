// Every node a .bht file can use, by its TREENODE name.
// A tree runs as soon as every node it uses is listed here.

import { C_Selector, C_Sequencer, C_RandomSelector } from './ControlFlow.js';
import {
  D_CheckHealth, D_CheckEnemyHealth, D_Delay,
  D_CheckMatchOver, D_CheckWinner, D_CheckLoser, D_RepeatTwoTimes,
} from './Decorators.js';
import {
  L_LeftPunch, L_RightPunch, L_Block, L_MoveForward, L_MoveBack, L_Die, L_Dance,
  L_Cheer, L_Idle, L_Wave,
  L_CircleRing, L_LightUpDown, L_WinnerLights,
  L_WedgeFormation,
} from './Leaves.js';

export const nodeTypes = {
  // control flow
  C_Selector,
  C_Sequencer,
  C_RandomSelector,

  // decorators
  D_CheckHealth,
  D_CheckEnemyHealth,
  D_Delay,
  D_CheckMatchOver,
  D_CheckWinner,
  D_CheckLoser,
  D_RepeatTwoTimes,

  // leaves: boxers
  L_LeftPunch,
  L_RightPunch,
  L_Block,
  L_MoveForward,
  L_MoveBack,
  L_Die,
  L_Dance,

  // leaves: crowd
  L_Cheer,
  L_Idle,
  L_Wave,

  // leaves: ring lights
  L_CircleRing,
  L_LightUpDown,
  L_WinnerLights,

  // leaves: KO birds
  L_WedgeFormation,
};
