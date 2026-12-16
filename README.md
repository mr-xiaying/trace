# TRACE

**C++ 算法交互式时间轴可视化工作台 · An interactive timeline workbench for C++ algorithms**

在线演示 / Live demo: **https://mr-xiaying.github.io/trace/**

Minimalist interactive C++ algorithm timeline visualizer inspired by Dieter Rams & Linear.

纯前端、本地优先。无后端、无账号、数据不出浏览器。

Pure front-end and local-first. No backend, no account, and no data leaves the browser.

---

## 设计理念 / Design Philosophy

### 帧快照，而非边算边画 / Frame snapshots, not compute-and-render

当画布或参数变化时，算法引擎同步执行完毕，生成完整的不可变帧序列 `frames: Frame[]`；播放、暂停与拖拽只是切换 `currentFrameIndex`。因此任意向前 / 向后逐帧拖拽都精准可逆，不存在定时器竞态，也不会出现「退不回去」的状态。

Whenever the canvas or parameters change, the engine runs to completion synchronously and produces an immutable `frames: Frame[]`. Playback and scrubbing only move `currentFrameIndex`, so stepping backwards is exact by construction — no timer races, no irreversible states.

### 瑞士网格与工业极简 / Swiss grid and industrial restraint

- 全局底色 `#FAFAFA`，画布与面板 `#FFFFFF`，所有区域仅以 `1px solid #E4E4E7` 分割，圆角控制在 2–4px。
- 主文本 `#18181B`，次级文本 `#71717A`；唯一强调色为国际橙 `#FF4F00`，只用于活跃状态、指针、时间轴游标与主操作。
- 界面字体 Inter；代码、坐标与计数器使用 JetBrains Mono 并开启 `font-variant-numeric: tabular-nums`，数值变化不抖动。
- 无渐变、无发光阴影、无毛玻璃、无大圆角卡片、无 Emoji。图标统一使用 lucide-react，`strokeWidth={1.5}`。

- Ground `#FAFAFA`, panels `#FFFFFF`, every region separated by a single `1px solid #E4E4E7` rule, corners kept at 2–4px.
- Text `#18181B` / `#71717A`; the sole accent is international orange `#FF4F00`, reserved for active states, pointers, the timeline cursor, and primary actions.
- Inter for UI; JetBrains Mono with `font-variant-numeric: tabular-nums` for code, coordinates, and counters, so digits never jitter.
- No gradients, no glow shadows, no glassmorphism, no oversized rounded cards, no emoji. Icons are lucide-react at `strokeWidth={1.5}`.

---

## 使用教程 / Usage Guide

### 1. 网格搜索：BFS / DFS / Grid search

1. 在顶部切换到 `01. 网格搜索 (BFS/DFS)`，在工具栏选择 `BFS` 或 `DFS`。
2. 选择鼠标模式：`绘制障碍墙`（按下并拖拽可连续画墙，在已有墙上拖拽则擦除）、`设置起点`、`设置终点`；也可以点击 `随机生成迷宫`（保证有解）或 `清空障碍`。
3. 每次修改网格后，帧序列会自动重新计算。用底部时间轴播放、单步或任意拖拽，观察已访问节点（浅冷灰）、边界节点（浅橙）与当前活跃节点（国际橙）的推进。
4. 右侧检视器同步高亮 C++ 模板的当前执行行，并实时渲染 `std::queue`（BFS）或 `std::stack`（DFS）中的全部坐标、当前步数 `dist` 与已访问节点总数。
5. 搜索结束时，橙色折线回溯最终路径；若终点被完全封死，界面会克制地提示 `NO PATH FOUND`。

1. Open `01. 网格搜索 (BFS/DFS)` and pick `BFS` or `DFS` in the toolbar.
2. Choose a mouse mode: draw walls (press and drag to paint continuously; drag over existing walls to erase), set the start, or set the end. A solvable random maze and clear-walls are one click away.
3. Every edit recomputes the full frame sequence. Play, step, or scrub the timeline to watch visited cells (pale gray), frontier cells (pale orange), and the active cell (international orange).
4. The inspector highlights the executing C++ line per frame and renders every coordinate in `std::queue` / `std::stack`, the current `dist`, and the visited count.
5. On completion an orange polyline traces the final path; a fully enclosed target reports `NO PATH FOUND`.

### 2. 动态规划：0-1 背包 / 0-1 knapsack

1. 切换到 `02. 动态规划 (0-1 背包)`，在工具栏调整背包容量 `W`（默认 7，范围 3–10）。
2. 编辑物品列表：每件物品的重量 `w` 与价值 `v` 可直接修改，并可增删物品；参数变化后 `dp` 表与帧序列立即重算。
3. 逐帧观察 `dp[i][j]` 的计算：当前格子以国际橙边框高亮，SVG 引导箭头从上方格子 `dp[i-1][j]`（不选）与左上方格子 `dp[i-1][j-w[i]]`（选）指向当前格子，胜出依赖为橙色实线、落败依赖为灰色虚线。
4. 表格下方以等宽字体实时显示推导式，例如 `dp[3][5] = max(dp[2][5]=4, dp[2][2]+5=8) -> 8`；把鼠标悬停在任意已计算格子上，可临时预览它的前驱依赖连线与公式。
5. 右侧检视器高亮对应的 C++ 二维 DP 循环与状态转移方程，并展示当前物品参数 `(i, w[i], v[i])` 与本次决策（`选择` / `跳过`）。物品重量大于容量时，左上方依赖箭头会自动跳过；完成帧会回溯出被选中的物品。

1. Open `02. 动态规划 (0-1 背包)` and set the capacity `W` (default 7, range 3–10).
2. Edit the item list — weights `w`, values `v`, add or remove items; the `dp` table and frames recompute immediately.
3. Step through each `dp[i][j]`: the current cell gets an orange border, and SVG arrows point from `dp[i-1][j]` (skip) and `dp[i-1][j-w[i]]` (take) into it — solid orange for the winning dependency, dashed gray for the losing one.
4. The derivation is printed below the table in monospace, e.g. `dp[3][5] = max(dp[2][5]=4, dp[2][2]+5=8) -> 8`. Hover any computed cell to preview its predecessor arrows and formula.
5. The inspector highlights the C++ DP loops and transition, and shows `(i, w[i], v[i])` plus the decision (take / skip). Overweight items skip the take-arrow automatically; the final frame backtracks the selected items.

### 3. 导出 Obsidian 复盘卡片 / Exporting a review card to Obsidian

1. 先把画布或背包参数调整成你想复盘的测试用例（可用工具栏的预设菜单保存最多 3 个用例，随时切换对比）。
2. 点击顶部导航栏右侧的 `导出 Markdown`，浏览器会直接下载命名规范的文件，如 `Trace-BFS-20261216.md` 或 `Trace-Knapsack-20261216.md`。
3. 把下载的 `.md` 拖进 Obsidian 仓库即可。卡片包含：YAML Frontmatter（`tags: [algorithm, cpp, trace]`、`date`、`algorithm`）、当前用例数据摘要（网格尺寸 / 障碍数 / 路径步数，或容量与物品表格）、时间与空间复杂度说明、把当前数据写进去可直接编译运行的 C++17 模板，以及底部预留的 `## 复盘与易错点` 空白区块。
4. 在复盘区块补上自己的易错点与心得，这张卡片就是一次完整的算法复盘记录。

1. Set up the test case you want to review (the preset menu stores up to 3 cases for comparison).
2. Click `导出 Markdown` in the top bar; the browser downloads a file such as `Trace-BFS-20261216.md` or `Trace-Knapsack-20261216.md`.
3. Drop the `.md` file into your Obsidian vault. It contains YAML frontmatter (`tags: [algorithm, cpp, trace]`, `date`, `algorithm`), a summary of the current case, time/space complexity notes, a runnable C++17 template with your data baked in, and a trailing `## 复盘与易错点` section.
4. Fill in your own pitfalls and takeaways there — the card becomes a complete review record.

### 本地持久化与预设 / Persistence and presets

网格障碍、起终点位置、当前算法以及背包容量与物品数据会自动保存到 `localStorage`，刷新页面后自动恢复。工具栏的预设菜单可保存 / 加载 / 清空最多 3 个完整测试用例快照，方便切换对比，全程无弹窗。

Walls, start/end positions, the selected algorithm, and knapsack parameters persist in `localStorage` and restore on reload. The preset menu saves, loads, and clears up to 3 full test-case snapshots — no modals involved.

---

## 键盘快捷键 / Keyboard Shortcuts

| 按键 / Key | 功能 / Action |
| --- | --- |
| `Space` | 播放 / 暂停 · Play / pause |
| `←` | 上一帧 · Previous frame |
| `→` | 下一帧 · Next frame |
| `R` | 重置到首帧 · Reset to first frame |
| `Home` | 直达首帧 · Jump to first frame |
| `End` | 直达末帧 · Jump to last frame |

时间轴还支持倍速切换（`0.5x / 1x / 2x / 4x`）与进度条平滑拖拽；两个模块的帧位置与参数相互独立，切换 Tab 不串台。

The timeline also supports `0.5x / 1x / 2x / 4x` speeds and smooth scrubbing; each module keeps its own frame position and parameters across tab switches.

---

## 本地开发 / Local Development

```bash
npm ci           # 安装依赖 / install dependencies
npm run dev      # 开发服务器 / dev server
npm run build    # 类型检查 + 生产构建 / type-check + production build
npm run preview  # 预览构建产物 / preview the build
```

技术栈 / Stack: React + TypeScript + Vite + Tailwind CSS + lucide-react.

## GitHub Pages 部署 / GitHub Pages Deployment

本仓库已配置 `.github/workflows/deploy.yml`：每次推送到 `main` 分支，GitHub Actions 会自动执行 `npm ci && npm run build`，并通过 `actions/configure-pages`、`actions/upload-pages-artifact` 与 `actions/deploy-pages` 将 `dist` 部署到 GitHub Pages。`vite.config.ts` 中已设置 `base: './'`，构建产物使用相对路径，在项目子路径下不会白屏。

This repository ships `.github/workflows/deploy.yml`: every push to `main` runs `npm ci && npm run build` in GitHub Actions and deploys `dist` to GitHub Pages via `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages`. `base: './'` in `vite.config.ts` keeps asset paths relative, so the project sub-path never white-screens.

首次开启时，在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 选择为 **GitHub Actions**（工作流中的 `configure-pages` 也会尝试自动开启）。部署完成后，站点地址为：

On first setup, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions** (the workflow's `configure-pages` step also attempts to enable it automatically). Once deployed, the site is available at:

**https://mr-xiaying.github.io/trace/**

## 项目结构 / Project Structure

```text
src/
  engines/      帧快照引擎与 C++ 模板 / frame engines + C++ templates
    gridEngine.ts
    knapsackEngine.ts
    codeTemplates.ts
  components/   画布、检视器、时间轴、预设菜单 / canvas, inspector, timeline, presets
    GridCanvas.tsx
    KnapsackCanvas.tsx
    Inspector.tsx
    Timeline.tsx
    PresetMenu.tsx
  utils/        持久化、Markdown 导出、格式化 / storage, export, formatting
    storage.ts
    exportMarkdown.ts
    format.ts
  App.tsx       三区布局与状态装配 / layout + state wiring
  types.ts
.github/workflows/deploy.yml   GitHub Pages 自动部署 / Pages deployment
```
