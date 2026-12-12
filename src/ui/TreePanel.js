// Live view of one agent's behavior tree: every node of the .bht, colored by its status.

import { Status } from '../bt/Node.js';

export class TreePanel {
  /**
   * @param {HTMLElement} el
   * @param {import('../world/Agent.js').Agent} agent
   */
  constructor(el, agent) {
    this.el = el;
    this.rows = [];
    el.replaceChildren();

    const title = document.createElement('div');
    title.className = 'tree-title';
    title.textContent = `${agent.tree.name}.bht`;
    el.appendChild(title);

    const walk = (node, depth) => {
      const row = document.createElement('div');
      row.className = `tree-row kind-${node.name[0]}`;
      row.style.paddingLeft = `${depth * 12 + 6}px`;
      row.textContent = node.name;
      el.appendChild(row);
      this.rows.push({ row, node, last: null });
      node.children.forEach((c) => walk(c, depth + 1));
    };
    walk(agent.tree.root, 0);
  }

  update() {
    for (const r of this.rows) {
      const s = r.node.status;
      if (s !== r.last) {
        r.row.dataset.status = s === Status.READY ? '' : s;
        r.last = s;
      }
    }
  }
}
