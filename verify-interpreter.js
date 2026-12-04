/* 代码自动演示·解释器自检脚本（开发期验证用，非交付物）。
 * 用 Babel 把 ESM 转成 CommonJS 后，对每个示例执行 词法分析 → 语法分析 → 逐步解释，
 * 校验：能完整跑完（无 error 步骤）、输出正确、数组排序结果有序。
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

const { lex } = loadModule('./src/interpreter/lexer.js');
const { parse } = loadModule('./src/interpreter/parser.js');
const interp = loadModule('./src/interpreter/interpreter.js');
const EXAMPLES = loadModule('./src/interpreter/examples.js').default;

const MAX_STEPS = 2000000;

// 把 interpret generator 跑到底，返回 { steps, prints, error, scope }
function run(code) {
  const ast = parse(lex(code));
  const scope = interp.createScope();
  const gen = interp.interpret(ast, scope, { maxSteps: 1000000 });
  const prints = [];
  let steps = 0;
  let error = null;
  for (;;) {
    const r = gen.next();
    steps += 1;
    if (steps > MAX_STEPS) throw new Error('steps exceeded');
    if (r.value) {
      if (r.value.type === 'print') prints.push(r.value.text);
      if (r.value.type === 'error') error = r.value.message;
    }
    if (r.done) break;
  }
  return { steps, prints, error, scope };
}

function isSorted(a) {
  for (let i = 1; i < a.length; i += 1) if (a[i] < a[i - 1]) return false;
  return true;
}

let ok = true;
const results = [];

for (const ex of EXAMPLES) {
  const r = run(ex.code);
  results.push({ name: ex.name, steps: r.steps, prints: r.prints, error: r.error });
  if (r.error) {
    ok = false;
    console.log(`FAIL ${ex.name}：运行时错误 ${r.error}`);
  }
}

// 具体断言
const bubble = run(EXAMPLES.find((e) => e.key === 'bubble').code);
const selection = run(EXAMPLES.find((e) => e.key === 'selection').code);
const max = run(EXAMPLES.find((e) => e.key === 'max').code);
const factorial = run(EXAMPLES.find((e) => e.key === 'factorial').code);

if (!isSorted(bubble.scope.get('a'))) { ok = false; console.log('FAIL 冒泡排序：结果无序'); }
if (!isSorted(selection.scope.get('a'))) { ok = false; console.log('FAIL 选择排序：结果无序'); }
if (max.prints.join('') !== '45') { ok = false; console.log(`FAIL 线性查找：输出 ${max.prints.join('')} 期望 45`); }
if (factorial.prints.join('') !== '120') { ok = false; console.log(`FAIL 阶乘：输出 ${factorial.prints.join('')} 期望 120`); }

for (const r of results) {
  console.log(`- ${r.name}：${r.steps} 步，输出 [${r.prints.join(', ')}]${r.error ? '（错误）' : ''}`);
}

console.log(ok ? '代码自动演示：4 个示例全部通过' : '代码自动演示：存在失败');
process.exit(ok ? 0 : 1);
