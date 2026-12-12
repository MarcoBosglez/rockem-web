// Ports of Source/Student/Project_1/ControlFlow/*.cpp

import { Node, Status } from '../bt/Node.js';
import { rangeInt } from '../bt/rng.js';

/** Tries children in order. Succeeds on the first success, fails if all fail. */
export class C_Selector extends Node {
  onEnter() {
    this.currentIndex = 0;
    super.onEnter();
  }

  onUpdate(dt) {
    const s = this.children[this.currentIndex].tick(dt);

    if (s === Status.SUCCESS) {
      this.succeed();
    } else if (s === Status.FAILURE) {
      this.currentIndex++;
      if (this.currentIndex === this.children.length) this.fail();
    }
  }
}

/** Runs children in order. Fails on the first failure, succeeds if all succeed. */
export class C_Sequencer extends Node {
  onEnter() {
    this.currentIndex = 0;
    super.onEnter();
  }

  onUpdate(dt) {
    const s = this.children[this.currentIndex].tick(dt);

    if (s === Status.FAILURE) {
      this.fail();
    } else if (s === Status.SUCCESS) {
      this.currentIndex++;
      if (this.currentIndex === this.children.length) this.succeed();
    }
  }
}

/** Like a selector, but tries untried children in random order. */
export class C_RandomSelector extends Node {
  onEnter() {
    super.onEnter();
    this.chooseRandomNode();
  }

  onUpdate(dt) {
    const s = this.children[this.randomIndex].tick(dt);

    if (s === Status.SUCCESS) {
      this.succeed();
    } else if (s === Status.FAILURE) {
      if (this.children.every((c) => c.status === Status.FAILURE)) this.fail();
      else this.chooseRandomNode();
    }
  }

  chooseRandomNode() {
    // pick a random child that hasn't run yet
    do {
      this.randomIndex = rangeInt(0, this.children.length - 1);
    } while (!this.children[this.randomIndex].isReady);
  }
}
