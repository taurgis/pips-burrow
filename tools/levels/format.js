/** @file A level as the code of a part file. */

/** @typedef {import('../../src/contracts.js').Level} Level */

const ORDER = ['id', 'place', 'rows', 'out', 'ends', 'shafts', 'bends', 'signs', 'mixed', 'photos', 'nests', 'rooms', 'bed', 'queue', 'moment', 'plan', 'role', 'dots', 'lesson', 'excuse'];

function literal(/** @type {unknown} */ value) {
  if (Array.isArray(value)) return `[${value.map(literal).join(', ')}]`;
  if (value && typeof value === 'object') return `{ ${Object.entries(value).map(([k, v]) => `${k}: ${literal(v)}`).join(', ')} }`;
  return typeof value === 'string' ? `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'` : String(value);
}

/** One level, its fields in the order of the contract. `comment`: a line above it. */
export function formatLevel(/** @type {Level} */ level, comment = '') {
  const data = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (level));
  const fields = ORDER.filter((key) => data[key] !== undefined).map((key) => `${key}: ${literal(data[key])}`);
  return `${comment ? `  // ${comment}\n` : ''}  { ${fields.join(', ')} },`;
}

/** A whole list as a module. */
export function formatFile(/** @type {Level[]} */ levels, /** @type {string[]} */ comments = []) {
  return `/** @type {import('../contracts.js').Level[]} */\nexport const LEVELS = [\n${levels.map((level, i) => formatLevel(level, comments[i])).join('\n')}\n];\n`;
}
