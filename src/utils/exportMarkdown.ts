import { COLS, ROWS, idx, pathSteps } from '../engines/gridEngine';
import type { GridFrame, GridInput, KnapsackFrame, KnapsackInput } from '../types';
import { dateStamp, isoDate } from './format';

function gridRows(input: GridInput): string[] {
  const rows: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    let row = '';
    for (let c = 0; c < COLS; c++) {
      if (r === input.start[0] && c === input.start[1]) row += 'S';
      else if (r === input.end[0] && c === input.end[1]) row += 'E';
      else row += input.walls[idx(r, c)] ? '#' : '.';
    }
    rows.push(row);
  }
  return rows;
}

/** Complete, compilable C++17 program with the current grid baked in. */
export function gridCpp(input: GridInput): string {
  const rows = gridRows(input)
    .map((row) => `        "${row}",`)
    .join('\n');
  const isBfs = input.algorithm === 'BFS';
  const containerDecl = isBfs
    ? '    queue<pair<int,int>> q;'
    : '    vector<pair<int,int>> st;  // stack';
  const pushStart = isBfs ? '    q.push(start);' : '    st.push_back(start);';
  const loopHead = isBfs
    ? [
        '    while (!q.empty()) {',
        '        auto [r, c] = q.front(); q.pop();',
      ]
    : [
        '    while (!st.empty()) {',
        '        auto [r, c] = st.back(); st.pop_back();',
      ];
  const pushNext = isBfs
    ? '                q.push({nr, nc});'
    : '                st.push_back({nr, nc});';
  return [
    '#include <bits/stdc++.h>',
    'using namespace std;',
    '',
    'int main() {',
    '    vector<string> g = {',
    rows,
    '    };',
    '    const int R = (int)g.size(), C = (int)g[0].size();',
    '    pair<int,int> start{-1,-1}, goal{-1,-1};',
    '    for (int r = 0; r < R; r++)',
    '        for (int c = 0; c < C; c++) {',
    "            if (g[r][c] == 'S') start = {r, c};",
    "            if (g[r][c] == 'E') goal = {r, c};",
    '        }',
    containerDecl,
    '    vector<vector<int>> dist(R, vector<int>(C, -1));',
    '    vector<vector<pair<int,int>>> parent(R, vector<pair<int,int>>(C, {-1,-1}));',
    // DFS pushes in reverse so the stack explores up/right/down/left first,
    // matching the visualization exactly.
    isBfs
      ? '    const int dirs[4][2] = {{-1,0},{0,1},{1,0},{0,-1}};'
      : '    const int dirs[4][2] = {{0,-1},{1,0},{0,1},{-1,0}};',
    pushStart,
    '    dist[start.first][start.second] = 0;',
    ...loopHead,
    '        if (r == goal.first && c == goal.second) break;',
    '        for (auto& d : dirs) {',
    '            int nr = r + d[0], nc = c + d[1];',
    '            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;',
    "            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;",
    '            dist[nr][nc] = dist[r][c] + 1;',
    '            parent[nr][nc] = {r, c};',
    pushNext,
    '        }',
    '    }',
    '    if (dist[goal.first][goal.second] == -1) {',
    '        cout << "NO PATH FOUND\\n";',
    '        return 0;',
    '    }',
    '    cout << "steps: " << dist[goal.first][goal.second] << "\\n";',
    '    vector<pair<int,int>> path;',
    '    for (auto cur = goal; cur.first != -1; cur = parent[cur.first][cur.second])',
    '        path.push_back(cur);',
    '    reverse(path.begin(), path.end());',
    '    for (auto& [r, c] : path) cout << "(" << r << "," << c << ") ";',
    '    cout << "\\n";',
    '    return 0;',
    '}',
  ].join('\n');
}

/** Complete, compilable C++17 program with the current items baked in. */
export function knapsackCpp(input: KnapsackInput): string {
  const w = [0, ...input.items.map((it) => it.w)].join(', ');
  const v = [0, ...input.items.map((it) => it.v)].join(', ');
  return [
    '#include <bits/stdc++.h>',
    'using namespace std;',
    '',
    'int main() {',
    `    const int W = ${input.capacity};`,
    `    vector<int> w = {${w}};  // 1-indexed`,
    `    vector<int> v = {${v}};`,
    '    const int n = (int)w.size() - 1;',
    '    vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));',
    '    for (int i = 1; i <= n; i++) {',
    '        for (int j = 0; j <= W; j++) {',
    '            dp[i][j] = dp[i-1][j];              // skip item i',
    '            if (j >= w[i])                      // take item i',
    '                dp[i][j] = max(dp[i][j], dp[i-1][j-w[i]] + v[i]);',
    '        }',
    '    }',
    '    cout << "optimum: " << dp[n][W] << "\\n";',
    '    vector<int> chosen;',
    '    for (int i = n, rest = W; i >= 1; i--) {',
    '        if (dp[i][rest] != dp[i-1][rest]) {',
    '            chosen.push_back(i);',
    '            rest -= w[i];',
    '        }',
    '    }',
    '    reverse(chosen.begin(), chosen.end());',
    '    cout << "selected:";',
    '    for (int i : chosen) cout << " #" << i;',
    '    cout << "\\n";',
    '    return 0;',
    '}',
  ].join('\n');
}

function frontmatter(algorithm: string): string {
  return [
    '---',
    'tags: [algorithm, cpp, trace]',
    `date: ${isoDate()}`,
    `algorithm: ${algorithm}`,
    '---',
  ].join('\n');
}

export function gridMarkdown(input: GridInput, frames: readonly GridFrame[]): string {
  const walls = input.walls.filter(Boolean).length;
  const steps = pathSteps(frames);
  const name = input.algorithm === 'BFS' ? 'Breadth-First Search' : 'Depth-First Search';
  return [
    frontmatter(input.algorithm),
    '',
    `# Trace — ${input.algorithm} (${name})`,
    '',
    '## 测试用例 / Test Case',
    '',
    `- 网格尺寸 / Grid: ${ROWS} x ${COLS}`,
    `- 障碍数 / Walls: ${walls}`,
    `- 起点 / Start: (${input.start[0]}, ${input.start[1]})`,
    `- 终点 / End: (${input.end[0]}, ${input.end[1]})`,
    `- 最终路径步数 / Path steps: ${steps === null ? 'NO PATH FOUND' : steps}`,
    `- 帧数 / Frames: ${frames.length}`,
    '',
    '```text',
    ...gridRows(input),
    '```',
    '',
    '## 复杂度 / Complexity',
    '',
    `- 时间复杂度 / Time: O(R * C) — each cell is enqueued at most once.`,
    `- 空间复杂度 / Space: O(R * C) — dist, parent and the ${
      input.algorithm === 'BFS' ? 'queue' : 'stack'
    }.`,
    '',
    '## C++ 模板 / Template',
    '',
    '```cpp',
    gridCpp(input),
    '```',
    '',
    '## 复盘与易错点',
    '',
    '- ',
    '',
  ].join('\n');
}

export function knapsackMarkdown(
  input: KnapsackInput,
  frames: readonly KnapsackFrame[],
): string {
  const last = frames[frames.length - 1];
  const n = input.items.length;
  const optimum = last ? last.dp[n][input.capacity] : 0;
  const selected = last?.selected ?? [];
  const itemRows = input.items.map(
    (it, i) => `| ${i + 1} | ${it.w} | ${it.v} |`,
  );
  const dpHeader = `| i \\\\ j | ${Array.from({ length: input.capacity + 1 }, (_, j) => j).join(' | ')} |`;
  const dpSep = `| --- | ${Array.from({ length: input.capacity + 1 }, () => '---').join(' | ')} |`;
  const dpRows = last
    ? last.dp.map((row, i) => `| ${i} | ${row.join(' | ')} |`)
    : [];
  return [
    frontmatter('0-1 Knapsack'),
    '',
    '# Trace — 0-1 Knapsack （动态规划）',
    '',
    '## 测试用例 / Test Case',
    '',
    `- 背包容量 / Capacity W: ${input.capacity}`,
    `- 物品数 / Items: ${n}`,
    `- 最优价值 / Optimum: ${optimum}`,
    `- 选中物品 / Selected: ${selected.length ? selected.map((s) => `#${s}`).join(' ') : '(none)'}`,
    `- 帧数 / Frames: ${frames.length}`,
    '',
    '| # | w | v |',
    '| --- | --- | --- |',
    ...itemRows,
    '',
    '最终 dp 表 / Final dp table:',
    '',
    dpHeader,
    dpSep,
    ...dpRows,
    '',
    '## 复杂度 / Complexity',
    '',
    '- 时间复杂度 / Time: O(n * W) — one constant-time transition per cell.',
    '- 空间复杂度 / Space: O(n * W) — the full dp table (compressible to O(W)).',
    '',
    '## C++ 模板 / Template',
    '',
    '```cpp',
    knapsackCpp(input),
    '```',
    '',
    '## 复盘与易错点',
    '',
    '- ',
    '',
  ].join('\n');
}

export function exportFilename(kind: 'BFS' | 'DFS' | 'Knapsack'): string {
  return `Trace-${kind}-${dateStamp()}.md`;
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
