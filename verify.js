/* 算法正确性自检脚本（开发期验证用，非交付物）。
 * 用 Babel 把 ESM 转成 CommonJS 后在 Node 里直接跑每个 generator，
 * 校验：排序结果有序且是原数组的重排；寻路能找到起点→终点的合法路径。
 */
const babel = require('@babel/core');
const fs = require('fs');

function loadModule(file) {
  const code = fs.readFileSync(file, 'utf8');
  const result = babel.transformSync(code, {
    presets: [['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }]],
  });
  const mod = { exports: {} };
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', result.code)(mod, mod.exports, require);
  return mod.exports;
}

const sorting = loadModule('./src/algorithms/sorting.js');
const pathfinding = loadModule('./src/algorithms/pathfinding.js');

const MAX_STEPS = 2000000;

function drain(gen) {
  let steps = 0;
  let doneArray = null;
  let found = null;
  let path = null;
  for (;;) {
    const r = gen.next();
    steps += 1;
    if (steps > MAX_STEPS) throw new Error('steps exceeded');
    if (r.value) {
      if (r.value.type === 'path') path = r.value.path;
      if (r.value.type === 'done') {
        doneArray = r.value.array;
        found = r.value.found;
      }
    }
    if (r.done) break;
  }
  return { steps, doneArray, found, path };
}

function isSorted(a) {
  for (let i = 1; i < a.length; i += 1) if (a[i] < a[i - 1]) return false;
  return true;
}

// ---------- 排序 ----------
let ok = true;
for (const [key, alg] of Object.entries(sorting.SORTING_ALGORITHMS)) {
  for (const size of [1, 5, 20]) {
    const input = Array.from({ length: size }, () => Math.floor(Math.random() * 100));
    const { doneArray } = drain(alg.generator(input));
    const expected = input.slice().sort((a, b) => a - b);
    const pass = isSorted(doneArray)
      && doneArray.length === input.length
      && JSON.stringify(doneArray) === JSON.stringify(expected);
    if (!pass) {
      ok = false;
      console.log(`FAIL 排序 ${key} size=${size}`);
    }
  }
}
console.log(ok ? '排序：6 个算法全部通过' : '排序：存在失败');

// ---------- 寻路 ----------
const R = 10;
const C = 12;

function makeGrid(wallsArr) {
  const g = pathfinding.createGrid(R, C);
  g.walls = new Set(wallsArr.map(([r, c]) => `${r},${c}`));
  return g;
}

function validatePath(grid, found, path) {
  if (!found) return { ok: false, reason: '未找到路径' };
  if (!path || path.length === 0) return { ok: false, reason: '路径为空' };
  const s = grid.start;
  const e = grid.end;
  if (path[0][0] !== s[0] || path[0][1] !== s[1]) return { ok: false, reason: '起点不匹配' };
  if (path[path.length - 1][0] !== e[0] || path[path.length - 1][1] !== e[1]) return { ok: false, reason: '终点不匹配' };
  for (const [r, c] of path) {
    if (grid.walls.has(`${r},${c}`)) return { ok: false, reason: '路径穿墙' };
  }
  for (let i = 1; i < path.length; i += 1) {
    const d = Math.abs(path[i][0] - path[i - 1][0]) + Math.abs(path[i][1] - path[i - 1][1]);
    if (d !== 1) return { ok: false, reason: '相邻步长不为 1' };
  }
  return { ok: true, len: path.length };
}

// 无障碍：BFS / Dijkstra / A* 都应为最短（曼哈顿距离 7）
let pOk = true;
for (const [key, alg] of Object.entries(pathfinding.PATHFINDING_ALGORITHMS)) {
  const g = makeGrid([]);
  const { found, path } = drain(alg.generator(g));
  const res = validatePath(g, found, path);
  if (!res.ok) {
    pOk = false;
    console.log(`FAIL 寻路 ${key}（无障碍）：${res.reason}`);
  }
}

// 有障碍（竖墙留一个缺口）：都应能找到合法路径
for (const [key, alg] of Object.entries(pathfinding.PATHFINDING_ALGORITHMS)) {
  const walls = [];
  for (let r = 0; r < R; r += 1) {
    if (r !== 5) walls.push([r, 6]);
  }
  const g = makeGrid(walls);
  const { found, path } = drain(alg.generator(g));
  const res = validatePath(g, found, path);
  if (!res.ok) {
    pOk = false;
    console.log(`FAIL 寻路 ${key}（有障碍）：${res.reason}`);
  }
}

// 校验最短性：BFS / Dijkstra / A* 的路径长度应一致
const lengths = {};
for (const key of ['bfs', 'dijkstra', 'astar']) {
  const g = makeGrid([]);
  const { found, path } = drain(pathfinding.PATHFINDING_ALGORITHMS[key].generator(g));
  lengths[key] = found ? path.length - 1 : -1;
}
const expectedLen = Math.abs(5 - 5) + Math.abs(9 - 2); // 曼哈顿距离 = 7
if (lengths.bfs !== expectedLen || lengths.dijkstra !== expectedLen || lengths.astar !== expectedLen) {
  pOk = false;
  console.log(`FAIL 最短性：BFS=${lengths.bfs} Dijkstra=${lengths.dijkstra} A*=${lengths.astar}，期望 ${expectedLen}`);
} else {
  console.log(`最短路径校验通过：BFS/Dijkstra/A* 均为 ${expectedLen} 步`);
}

console.log(pOk ? '寻路：4 个算法全部通过' : '寻路：存在失败');
process.exit(ok && pOk ? 0 : 1);
