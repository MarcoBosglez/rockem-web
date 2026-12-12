import { Agent } from './Agent.js';

/** Holds every agent and steps their trees. Stands in for the engine's AgentOrganizer. */
export class World {
  /**
   * @param {{ trees: import('../bt/TreeLibrary.js').TreeLibrary, audio: import('../audio.js').AudioManager }} deps
   */
  constructor({ trees, audio }) {
    this.trees = trees;
    this.audio = audio;
    /** @type {Agent[]} */
    this.agents = [];
    this.byTypeIndex = new Map();
    this.listeners = new Map();
    this.time = 0;
  }

  /**
   * Creates an agent. If `opts.tree` names a tree whose nodes are all ported, the
   * agent gets that tree; otherwise it stands still (and a warning lists what's missing).
   */
  spawn(opts) {
    const agent = new Agent(this, opts);

    if (opts.tree) {
      if (this.trees.canBuild(opts.tree)) {
        agent.tree = this.trees.build(opts.tree, agent);
      } else {
        warnOnce(`"${opts.tree}" tree isn't running yet. Port these nodes: ${this.trees.missingNodes(opts.tree).join(', ')}`);
      }
    }

    this.agents.push(agent);
    if (!this.byTypeIndex.has(agent.type)) this.byTypeIndex.set(agent.type, []);
    this.byTypeIndex.get(agent.type).push(agent);

    this.emit('spawn', agent);
    return agent;
  }

  /** Like agents->get_all_agents_by_type(type). */
  byType(type) {
    return this.byTypeIndex.get(type) ?? [];
  }

  update(dt) {
    this.time += dt;
    // agents spawned this frame (e.g. KO birds) start next frame
    const count = this.agents.length;
    for (let i = 0; i < count; i++) this.agents[i].update(dt);
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emit(event, data) {
    for (const fn of this.listeners.get(event) ?? []) fn(data);
  }
}

const warned = new Set();
function warnOnce(msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.info(`[rockem] ${msg}`);
}
