import type { GridAlgorithm } from '../types';

/**
 * Concise C++ templates shown in the inspector. Frame `line` fields index
 * into these arrays, so keep the line order stable when editing.
 */
export const BFS_CODE: readonly string[] = [
  '#include <bits/stdc++.h>',
  'using namespace std;',
  'int main() {',
  '  queue<pair<int,int>> q;',
  '  vector<vector<int>> dist(R, vector<int>(C, -1));',
  '  q.push(start); dist[sr][sc] = 0;',
  '  while (!q.empty()) {',
  '    auto [r, c] = q.front(); q.pop();',
  '    if (r == er && c == ec) break;',
  '    for (auto [dr, dc] : dirs) {',
  '      int nr = r + dr, nc = c + dc;',
  '      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;',
  '      if (wall[nr][nc] || dist[nr][nc] != -1) continue;',
  '      dist[nr][nc] = dist[r][c] + 1;',
  '      parent[nr][nc] = {r, c};',
  '      q.push({nr, nc});',
  '    }',
  '  }',
  '  // backtrack path via parent[]',
  '}',
];

export const DFS_CODE: readonly string[] = [
  '#include <bits/stdc++.h>',
  'using namespace std;',
  'int main() {',
  '  vector<pair<int,int>> st;  // stack',
  '  vector<vector<int>> dist(R, vector<int>(C, -1));',
  '  st.push_back(start); dist[sr][sc] = 0;',
  '  while (!st.empty()) {',
  '    auto [r, c] = st.back(); st.pop_back();',
  '    if (r == er && c == ec) break;',
  '    for (auto [dr, dc] : dirs) {',
  '      int nr = r + dr, nc = c + dc;',
  '      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;',
  '      if (wall[nr][nc] || dist[nr][nc] != -1) continue;',
  '      dist[nr][nc] = dist[r][c] + 1;',
  '      parent[nr][nc] = {r, c};',
  '      st.push_back({nr, nc});',
  '    }',
  '  }',
  '  // backtrack path via parent[]',
  '}',
];

export const KNAPSACK_CODE: readonly string[] = [
  '#include <bits/stdc++.h>',
  'using namespace std;',
  'int main() {',
  '  vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));',
  '  for (int i = 1; i <= n; i++) {',
  '    for (int j = 0; j <= W; j++) {',
  '      dp[i][j] = dp[i-1][j];              // skip',
  '      if (j >= w[i])',
  '        dp[i][j] = max(dp[i][j],',
  '                       dp[i-1][j-w[i]] + v[i]);  // take',
  '    }',
  '  }',
  '  cout << dp[n][W] << "\\n";',
  '  // backtrack selected items',
  '}',
];

export function gridCode(algorithm: GridAlgorithm): readonly string[] {
  return algorithm === 'BFS' ? BFS_CODE : DFS_CODE;
}
