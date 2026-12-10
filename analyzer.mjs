import { parse } from '@babel/parser';

const identifier = /^[A-Za-z_][A-Za-z0-9_]*$/;
const members = new Set(['MemberExpression', 'OptionalMemberExpression']);

function key(node, computed) {
  if (!computed && node?.type === 'Identifier') return node.name;
  if (node?.type === 'StringLiteral') return node.value;
}

function isEnv(node) {
  if (!members.has(node?.type) || key(node.property, node.computed) !== 'env') return false;
  const object = node.object;
  return (object.type === 'Identifier' && object.name === 'process')
    || (object.type === 'MetaProperty' && object.meta.name === 'import' && object.property.name === 'meta');
}

export function sourceNames(source, filename = 'input.tsx') {
  const plugins = [];
  if (/\.(?:ts|tsx|mts|cts)$/i.test(filename)) plugins.push('typescript');
  if (/\.(?:js|jsx|tsx|mjs|cjs)$/i.test(filename)) plugins.push('jsx');
  const ast = parse(source, { sourceType: 'unambiguous', plugins, attachComment: false });
  const names = new Set();
  const add = name => { if (identifier.test(name ?? '')) names.add(name); };
  const stack = [ast.program];
  while (stack.length) {
    const node = stack.pop();
    if (members.has(node.type) && isEnv(node.object)) add(key(node.property, node.computed));
    const pattern = node.type === 'VariableDeclarator' && isEnv(node.init) ? node.id
      : node.type === 'AssignmentExpression' && isEnv(node.right) ? node.left : null;
    if (pattern?.type === 'ObjectPattern') {
      for (const property of pattern.properties) add(key(property.key, property.computed));
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) stack.push(child);
      } else if (value?.type) stack.push(value);
    }
  }
  return names;
}

export function compare(used, template) {
  const assignments = /^[\uFEFF \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*(?:"(?:\\[\s\S]|[^"\\])*"|'[^']*'|`[^`]*`|[^\r\n]*)/gm;
  const documented = new Set(Array.from(template.matchAll(assignments), match => match[1]));
  return {
    missing: [...used].filter(name => !documented.has(name)).sort(),
    unused: [...documented].filter(name => !used.has(name)).sort(),
  };
}
