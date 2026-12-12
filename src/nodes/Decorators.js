// Ports of Source/Student/Project_1/Decorator/*.cpp

import { Decorator, Status } from '../bt/Node.js';
import { range } from '../bt/rng.js';
import { BoxerTypeName, findBoxerByTeam, findOpponent } from './Helper.js';

/** Runs the child only when this agent is out of health. */
export class D_CheckHealth extends Decorator {
  onUpdate(dt) {
    if (this.bb.get('Health') <= 0) this.passThrough(dt);
    else this.fail();
  }
}

/** Runs the child only when the other boxer is out of health. */
export class D_CheckEnemyHealth extends Decorator {
  onUpdate(dt) {
    const opp = findOpponent(this.agent);
    if (!opp) {
      this.fail();
      return;
    }

    if (opp.bb.get('Health') <= 0) this.passThrough(dt);
    else this.fail();
  }
}

/** Runs the child once someone has been knocked out. */
export class D_CheckMatchOver extends Decorator {
  onUpdate(dt) {
    const over = this.world.byType(BoxerTypeName).some((b) => b.bb.get('Health') <= 0);
    if (over) this.passThrough(dt);
    else this.fail();
  }
}

/** My guy won: runs the child if this fan's boxer is still standing. */
export class D_CheckWinner extends Decorator {
  onUpdate(dt) {
    const boxer = findBoxerByTeam(this.agent);
    if (boxer && boxer.bb.get('Health') > 0) this.passThrough(dt);
    else this.fail();
  }
}

/** My guy lost: sits the fan back down and runs the child if their boxer is down. */
export class D_CheckLoser extends Decorator {
  onUpdate(dt) {
    const boxer = findBoxerByTeam(this.agent);
    if (boxer && boxer.bb.get('Health') <= 0) {
      this.agent.pose = 'idle';
      this.passThrough(dt);
    } else {
      this.fail();
    }
  }
}

/** Runs the child twice in a row. */
export class D_RepeatTwoTimes extends Decorator {
  onEnter() {
    this.counter = 0;
    super.onEnter();
  }

  onUpdate(dt) {
    const s = this.child.tick(dt);

    if (s === Status.SUCCESS) {
      this.counter++;
      if (this.counter === 2) this.succeed();
      else this.child.reset();
    } else if (s === Status.FAILURE) {
      this.fail();
    }
  }
}

/** Waits a random 0.5 to 1 s, then runs the child. */
export class D_Delay extends Decorator {
  onEnter() {
    this.delay = range(0.5, 1.0);
    super.onEnter();
  }

  onUpdate(dt) {
    this.delay -= dt;
    if (this.delay < 0) this.passThrough(dt);
  }
}
