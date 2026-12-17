class TrieNode {
  children = new Map<string, TrieNode>();
  failure: TrieNode = this;
  matched = false;
}

function buildTrie(filters: string[]) {
  const root = new TrieNode();
  for (const filter of filters) {
    let node = root;
    for (let i = 0; i < filter.length; i++) {
      const character = filter.charAt(i);
      let child = node.children.get(character);
      if (!child) {
        child = new TrieNode();
        node.children.set(character, child);
      }
      node = child;
    }
    node.matched = true;
  }
  return root;
}

export function createAhoCorasickMatcher(filters: string[]) {
  const root = buildTrie(filters);

  function advance(node: TrieNode, character: string) {
    while (node !== root && !node.children.has(character)) {
      node = node.failure;
    }
    return node.children.get(character) ?? root;
  }

  const queue = [...root.children.values()];
  for (const child of queue) child.failure = root;

  for (const node of queue) {
    for (const [character, child] of node.children) {
      child.failure = advance(node.failure, character);
      if (child.failure.matched) child.matched = true;
      queue.push(child);
    }
  }

  return (review: string) => {
    if (root.matched) return true;
    let node = root;
    for (let i = 0; i < review.length; i++) {
      node = advance(node, review.charAt(i));
      if (node.matched) return true;
    }
    return false;
  };
}
