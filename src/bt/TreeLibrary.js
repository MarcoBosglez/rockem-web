// Loads the original .bht files from the C++ project and builds trees from them.
//
// A .bht file is a flat, depth-first list of nodes:
//   TREENAME(RedBoxer)
//   TREENODE(C_Selector, 0)
//   TREENODE(D_CheckHealth, 1)
//   TREENODE(L_Die, 2)
//   ...
// The number is the depth, so a node's parent is the last node seen one level up.

import { BehaviorTree } from './Node.js';

export function parseBht(text, fileName = '?') {
  let name = null;
  const nodes = [];

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;

    let m = line.match(/^TREENAME\(\s*(\w+)\s*\)$/);
    if (m) { name = m[1]; return; }

    m = line.match(/^TREENODE\(\s*(\w+)\s*,\s*(\d+)\s*\)$/);
    if (m) { nodes.push({ type: m[1], depth: Number(m[2]) }); return; }

    throw new Error(`${fileName}:${i + 1}: can't read "${line}"`);
  });

  if (!name) throw new Error(`${fileName}: missing TREENAME(...)`);
  if (nodes.length === 0 || nodes[0].depth !== 0) throw new Error(`${fileName}: first node must be at depth 0`);
  return { name, nodes };
}

export class TreeLibrary {
  /**
   * @param {Record<string, string>} files  file name -> .bht text
   * @param {Record<string, new () => import('./Node.js').Node>} nodeTypes  node name -> class
   */
  constructor(files, nodeTypes) {
    this.nodeTypes = nodeTypes;
    this.specs = new Map();
    for (const [fileName, text] of Object.entries(files)) {
      const spec = parseBht(text, fileName);
      this.specs.set(spec.name, spec);
    }
  }

  /** Node names a tree uses that haven't been ported yet. */
  missingNodes(treeName) {
    const spec = this.specs.get(treeName);
    if (!spec) return [`(no tree named ${treeName})`];
    return [...new Set(spec.nodes.map((n) => n.type).filter((t) => !this.nodeTypes[t]))];
  }

  canBuild(treeName) {
    return this.missingNodes(treeName).length === 0;
  }

  /** Builds a fresh tree instance for one agent. */
  build(treeName, agent) {
    const missing = this.missingNodes(treeName);
    if (missing.length) throw new Error(`Tree ${treeName} needs unported nodes: ${missing.join(', ')}`);

    const spec = this.specs.get(treeName);
    const stack = [];
    let root = null;

    for (const { type, depth } of spec.nodes) {
      const node = new this.nodeTypes[type]();
      node.name = type;
      node.agent = agent;

      if (depth === 0) {
        root = node;
      } else {
        const parent = stack[depth - 1];
        if (!parent) throw new Error(`${treeName}: ${type} at depth ${depth} has no parent`);
        parent.addChild(node);
      }
      stack[depth] = node;
      stack.length = depth + 1;
    }

    return new BehaviorTree(treeName, root);
  }
}
