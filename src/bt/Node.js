// Behavior tree core.
//
// Same life cycle as the C++ engine's nodes, so ported code reads almost 1:1:
//   READY -> onEnter() -> RUNNING -> onUpdate(dt) ... -> succeed() / fail()
//
// C++                      JS
//   on_enter()               onEnter()
//   on_update(dt)            onUpdate(dt)
//   on_success()             this.succeed()
//   on_failure()             this.fail()
//   is_ready()               this.isReady
//   child->tick(dt)          child.tick(dt)   (returns the child's status)
//   agent->get_blackboard()  this.bb

export const Status = Object.freeze({
  READY: 'ready',
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILURE: 'failure',
});

export class Node {
  constructor() {
    /** Set by the tree builder to the TREENODE name, e.g. "L_LeftPunch". */
    this.name = '';
    /** @type {Node[]} */
    this.children = [];
    /** @type {import('../world/Agent.js').Agent | null} */
    this.agent = null;
    this.status = Status.READY;
  }

  get bb() { return this.agent.bb; }
  get world() { return this.agent.world; }

  get isReady() { return this.status === Status.READY; }
  get isRunning() { return this.status === Status.RUNNING; }
  get isDone() { return this.status === Status.SUCCESS || this.status === Status.FAILURE; }

  addChild(child) {
    this.children.push(child);
    return child;
  }

  /** Runs this node for one frame and returns its status. */
  tick(dt) {
    if (this.status === Status.READY) {
      this.status = Status.RUNNING;
      this.onEnter();
    }
    // onEnter may already have finished the node, so check again.
    if (this.status === Status.RUNNING) {
      this.onUpdate(dt);
    }
    return this.status;
  }

  /** Default for composites/decorators: children start fresh each time this node starts. */
  onEnter() {
    for (const child of this.children) child.reset();
  }

  onUpdate(_dt) {}

  succeed() { this.status = Status.SUCCESS; }
  fail() { this.status = Status.FAILURE; }
  reset() { this.status = Status.READY; }
}

/** A leaf does the actual work. Its onEnter has no children to reset. */
export class Leaf extends Node {
  onEnter() {}
}

/**
 * A decorator wraps exactly one child.
 * `passThrough(dt)` ticks the child and copies its result, like the C++
 *   child->tick(dt); set_status(child->get_status()); set_result(child->get_result());
 */
export class Decorator extends Node {
  get child() { return this.children[0]; }

  passThrough(dt) {
    const s = this.child.tick(dt);
    if (s === Status.SUCCESS) this.succeed();
    else if (s === Status.FAILURE) this.fail();
  }
}

/** Owns the root node and restarts it whenever it finishes. */
export class BehaviorTree {
  constructor(name, root) {
    this.name = name;
    this.root = root;
  }

  update(dt) {
    this.root.tick(dt);
    if (!this.root.isRunning) this.root.reset();
  }
}
