/*
 * Game logic layer (no DOM access): level configuration, route validation,
 * consecutive-mistake rules and the game clock.
 */
(function () {
  let consecutiveMistakes = 0;

  function getLevelConfig(level) {
    const n = Math.max(1, Math.min(100, Number(level) || 1));
    const size = n <= 15 ? 4 : n <= 35 ? 6 : n <= 60 ? 8 : 10;
    const baseSecs = Math.max(65, 160 - Math.floor((n - 1) * 0.88));

    // Boundaries are non-overlapping: 50-59 +60s, 60-79 +120s, 80-100 +150s.
    const timeBonus = n >= 80 ? 150 : n >= 60 ? 120 : n >= 50 ? 60 : 0;

    return {
      size,
      pairCount: (size * size) / 2,
      kinds: Math.min(36, Math.max(4, Math.floor(4 + (n - 1) * 0.33))),
      baseSecs,
      timeBonus,
      secs: baseSecs + timeBonus
    };
  }

  function getStageIndex(level) {
    return level <= 15 ? 0 : level <= 35 ? 1 : level <= 60 ? 2 : 3;
  }

  function canConnect(grid, rows, cols, r1, c1, r2, c2) {
    const R = rows + 2;
    const C = cols + 2;
    const board = Array.from({ length: R }, () => Array(C).fill(0));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== null) board[r + 1][c + 1] = 1;
      }
    }

    // Treat the two selected endpoints as traversable.
    board[r1 + 1][c1 + 1] = 0;
    board[r2 + 1][c2 + 1] = 0;

    const queue = [[r1 + 1, c1 + 1, -1, 0]];
    const bestTurns = new Map();
    const dr = [-1, 1, 0, 0];
    const dc = [0, 0, -1, 1];

    for (let head = 0; head < queue.length; head++) {
      const [r, c, direction, turns] = queue[head];

      for (let nextDirection = 0; nextDirection < 4; nextDirection++) {
        const nr = r + dr[nextDirection];
        const nc = c + dc[nextDirection];
        const nextTurns = turns + (direction === -1 || direction === nextDirection ? 0 : 1);

        if (nextTurns > 2 || nr < 0 || nc < 0 || nr >= R || nc >= C || board[nr][nc]) continue;
        if (nr === r2 + 1 && nc === c2 + 1) return true;

        const key = `${nr},${nc},${nextDirection}`;
        if (!bestTurns.has(key) || bestTurns.get(key) > nextTurns) {
          bestTurns.set(key, nextTurns);
          queue.push([nr, nc, nextDirection, nextTurns]);
        }
      }
    }
    return false;
  }

  function evaluatePair(grid, rows, cols, first, second) {
    const same = grid[first.r][first.c] === grid[second.r][second.c];
    const connected = same && canConnect(grid, rows, cols, first.r, first.c, second.r, second.c);
    return { same, connected, matched: same && connected };
  }

  function recordMistake() {
    consecutiveMistakes += 1;
    if (consecutiveMistakes >= 3) {
      consecutiveMistakes = 0;
      return true;
    }
    return false;
  }

  function resetMistakes() {
    consecutiveMistakes = 0;
  }

  function createClock(initialSeconds) {
    let remaining = Math.max(0, Math.floor(Number(initialSeconds) || 0));

    return {
      reset(seconds) {
        remaining = Math.max(0, Math.floor(Number(seconds) || 0));
        return remaining;
      },
      tick() {
        remaining = Math.max(0, remaining - 1);
        return remaining;
      },
      add(seconds) {
        remaining += Math.max(0, Math.floor(Number(seconds) || 0));
        return remaining;
      },
      subtract(seconds) {
        remaining = Math.max(0, remaining - Math.max(0, Math.floor(Number(seconds) || 0)));
        return remaining;
      },
      getRemaining() {
        return remaining;
      }
    };
  }

  window.GameLogic = {
    getLevelConfig,
    getStageIndex,
    canConnect,
    evaluatePair,
    recordMistake,
    resetMistakes,
    createClock
  };
})();
