// 写真の盤面を反時計回りに90度回転。0 = ／、1 = ＼。
(function (root) {
  const rotate = (r, c) => ({ r: 7 - c, c: r });
  const original = [[0,0,0],[0,1,1],[0,4,1],[1,2,0],[1,3,0],[2,5,0],[2,6,1],[3,0,1],[3,3,0],[3,5,0],[4,2,0],[5,0,1],[5,5,1],[5,7,1],[6,1,1],[6,2,1],[6,6,0],[7,3,0],[7,4,1],[7,7,0]];
  const mirrors = original.map(([r,c,orientation]) => ({ ...rotate(r,c), orientation: 1 - orientation }));
  const starts = [{ ...rotate(7,0), dx: 0, dy: -1 }, { ...rotate(3,7), dx: 0, dy: 1 }, { ...rotate(1,7), dx: 0, dy: 1 }];
  const goals = [rotate(6,5), rotate(0,5), rotate(4,7)];
  const same = (a,b) => a.r === b.r && a.c === b.c;
  function trace(orientations, sourceIndex) {
    const source = starts[sourceIndex];
    let { r,c,dx,dy } = source;
    const points = [{ r,c }], visited = new Set();
    while (true) {
      r += dy; c += dx;
      if (r < 0 || c < 0 || r > 7 || c > 7) {
        points.push({ r: r < 0 ? -.5 : r > 7 ? 7.5 : r, c: c < 0 ? -.5 : c > 7 ? 7.5 : c });
        return { points, success: false, reason: 'edge' };
      }
      points.push({ r,c });
      // 全ての始点・終点は不透明。同じ番号の終点に着いたときだけ成功。
      const goal = goals.findIndex(p => same(p,{ r,c }));
      if (goal !== -1) return { points, success: goal === sourceIndex, reason: 'goal', goal };
      if (starts.some(p => same(p,{ r,c }))) return { points, success: false, reason: 'source' };
      const state = [r,c,dx,dy].join(',');
      if (visited.has(state)) return { points, success: false, reason: 'loop' };
      visited.add(state);
      const mirror = mirrors.findIndex(p => same(p,{ r,c }));
      if (mirror !== -1) [dx,dy] = orientations[mirror] === 0 ? [-dy,-dx] : [dy,dx];
    }
  }
  const api = { mirrors, starts, goals, trace };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SanctuaryMirrors = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
