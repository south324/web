# 算法可视化平台

一个基于 React 的算法动画演示应用，把排序、寻路算法的运行过程，以及一段 C 语言代码的逐行执行过程实时可视化。

## 功能

- **排序可视化**：冒泡、选择、插入、归并、快速、堆排序（6 种），柱子实时跳动，高亮比较 / 交换 / 已就位。
- **寻路可视化**：BFS、DFS、Dijkstra、A*（4 种），鼠标拖拽绘制障碍，格子逐格点亮并高亮最终最短路径。
- **代码自动演示**：内置手写 C 语言子集解释器，粘贴 C 代码 → 词法分析 → 语法分析（AST）→ 逐步解释执行，同步高亮代码行、显示变量表、数组柱子动画。
- **交互控制**：算法 / 示例选择、速度调节、播放 / 暂停 / 单步 / 重置。

## 技术栈

React 17 · React Router 5 · Material-UI 5 · Webpack 5 · Babel 7 · ESLint 8 · 手写词法 / 语法分析器

## 运行方法

```bash
# 方式一：本地静态服务器（推荐）
node webServer.js
# 浏览器打开 http://localhost:3000

# 方式二：构建后直接双击打开 index.html
npm run build
```

## 常用命令

```bash
npm run build                # 打包到 compiled/visualizer.bundle.js
npm run lint                 # ESLint 检查
node verify.js               # 算法正确性自检（排序 + 寻路）
node verify-interpreter.js   # 解释器自检（词法 / 语法 / 逐步执行）
```

## 目录结构

```
├── index.html              入口页面
├── webServer.js            静态服务器
├── webpack.config.js       构建配置
├── src/
│   ├── index.jsx           入口（HashRouter + 路由）
│   ├── App.jsx             布局与路由
│   ├── components/         Home / SortingVisualizer / PathfindingVisualizer / CodeVisualizer / ControlPanel
│   ├── algorithms/         sorting.js（6 排序）pathfinding.js（4 寻路）
│   ├── interpreter/        lexer.js（词法）parser.js（语法）interpreter.js（逐步执行）examples.js（C 示例）
│   └── engine/             animator.js（动画引擎）render.js（Canvas 渲染）
└── compiled/               构建产物
```

## 核心设计

算法以 `function*` generator 实现，在关键步骤处 `yield` 一个步骤对象；动画引擎用 `setTimeout` 消费循环逐步拉取步骤，实现播放 / 暂停 / 单步 / 调速；渲染层用 Canvas 把可视化状态（数组 / 网格）画出来，可视化状态保存在 `useRef` 中以避开 React 高频渲染。

代码自动演示模块手写了一个 C 语言子集解释器：词法分析器把源码切成 token，语法分析器用递归下降 + 优先级爬升生成 AST，解释器本身也是一个 generator、逐步 `yield` 执行步骤，因此与排序 / 寻路算法共用同一个动画引擎。
