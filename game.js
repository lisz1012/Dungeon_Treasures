/**
 * 地牢寻宝 - 双人迷宫寻宝小游戏
 * 迷宫 + 双玩家 + 散落宝物，找完后比谁捡得多
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 网格：迷宫用奇数尺寸便于生成墙（更大更复杂）
const COLS = 39;
const ROWS = 39;
const CELL_SIZE = Math.min(canvas.width, canvas.height) / Math.max(COLS, ROWS);
const TREASURE_COUNT = 30;

// 方向
const DIRS = [
  [0, -1], [1, 0], [0, 1], [-1, 0]
];

// 状态
let maze = [];       // 0=墙 1=路
let treasures = [];  // { x, y, collectedBy: null | 1 | 2 }
let p1 = { x: 1, y: 1 };
let p2 = { x: COLS - 2, y: ROWS - 2 };
let score1 = 0, score2 = 0;
let gameOver = false;

function isInBounds(x, y) {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

function isWalkable(x, y) {
  return isInBounds(x, y) && maze[y][x] === 1;
}

/** 递归回溯生成迷宫 */
function generateMaze() {
  maze = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
  const stack = [{ x: 1, y: 1 }];
  maze[1][1] = 1;

  while (stack.length) {
    const { x, y } = stack[stack.length - 1];
    const neighbors = [];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx * 2, ny = y + dy * 2;
      if (isInBounds(nx, ny) && maze[ny][nx] === 0)
        neighbors.push({ nx, ny, mx: x + dx, my: y + dy });
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const { nx, ny, mx, my } = neighbors[Math.floor(Math.random() * neighbors.length)];
    maze[my][mx] = 1;
    maze[ny][nx] = 1;
    stack.push({ x: nx, y: ny });
  }
}

/** 在可通行格子上随机放置宝物，避开起点 */
function placeTreasures() {
  const cells = [];
  for (let y = 1; y < ROWS - 1; y++)
    for (let x = 1; x < COLS - 1; x++)
      if (maze[y][x] === 1 && !(x === 1 && y === 1) && !(x === COLS - 2 && y === ROWS - 2))
        cells.push({ x, y });

  treasures = [];
  const shuffled = cells.sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(TREASURE_COUNT, shuffled.length); i++)
    treasures.push({ x: shuffled[i].x, y: shuffled[i].y, collectedBy: null });
}

function initGame() {
  generateMaze();
  placeTreasures();
  p1 = { x: 1, y: 1 };
  p2 = { x: COLS - 2, y: ROWS - 2 };
  score1 = 0;
  score2 = 0;
  gameOver = false;
  document.getElementById('overlay').classList.add('hidden');
  document.getElementById('score1').textContent = '0';
  document.getElementById('score2').textContent = '0';
  document.getElementById('found').textContent = '0';
  document.getElementById('total').textContent = treasures.length;
  draw();
}

function tryMove(player, dx, dy) {
  if (gameOver) return;
  const p = player === 1 ? p1 : p2;
  const nx = p.x + dx, ny = p.y + dy;
  if (!isWalkable(nx, ny)) return;
  p.x = nx;
  p.y = ny;
  // 捡宝物
  const t = treasures.find(t => t.x === nx && t.y === ny && t.collectedBy === null);
  if (t) {
    t.collectedBy = player;
    if (player === 1) score1++;
    else score2++;
  }
  updateUI();
  checkGameOver();
  draw();
}

function updateUI() {
  const found = treasures.filter(t => t.collectedBy !== null).length;
  document.getElementById('score1').textContent = score1;
  document.getElementById('score2').textContent = score2;
  document.getElementById('found').textContent = found;
}

function checkGameOver() {
  const allCollected = treasures.every(t => t.collectedBy !== null);
  if (!allCollected) return;
  gameOver = true;
  const title = document.getElementById('resultTitle');
  const text = document.getElementById('resultText');
  if (score1 > score2) {
    title.textContent = '🎉 玩家1 获胜！';
    text.textContent = `玩家1 捡到 ${score1} 个，玩家2 捡到 ${score2} 个。`;
  } else if (score2 > score1) {
    title.textContent = '🎉 玩家2 获胜！';
    text.textContent = `玩家2 捡到 ${score2} 个，玩家1 捡到 ${score1} 个。`;
  } else {
    title.textContent = '🤝 平局！';
    text.textContent = `双方都捡到了 ${score1} 个宝物。`;
  }
  document.getElementById('overlay').classList.remove('hidden');
}

function draw() {
  const cs = CELL_SIZE;
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 迷宫
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = x * cs, py = y * cs;
      if (maze[y][x] === 0) {
        ctx.fillStyle = '#16213e';
        ctx.fillRect(px, py, cs + 1, cs + 1);
        ctx.strokeStyle = '#0f3460';
        ctx.strokeRect(px, py, cs, cs);
      } else {
        ctx.fillStyle = '#e8e8e8';
        ctx.fillRect(px, py, cs, cs);
      }
    }
  }

  // 宝物（未捡的）
  ctx.font = `${cs * 0.7}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of treasures) {
    if (t.collectedBy !== null) continue;
    const px = t.x * cs + cs / 2, py = t.y * cs + cs / 2;
    ctx.fillStyle = '#f4d03f';
    ctx.fillText('💎', px, py);
  }

  // 玩家1
  const px1 = p1.x * cs + cs / 2, py1 = p1.y * cs + cs / 2;
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.arc(px1, py1, cs * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `${cs * 0.4}px sans-serif`;
  ctx.fillText('1', px1, py1);

  // 玩家2
  const px2 = p2.x * cs + cs / 2, py2 = p2.y * cs + cs / 2;
  ctx.fillStyle = '#3498db';
  ctx.beginPath();
  ctx.arc(px2, py2, cs * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2980b9';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillText('2', px2, py2);
}

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  switch (e.key) {
    case 'w': case 'W': tryMove(1, 0, -1); e.preventDefault(); break;
    case 's': case 'S': tryMove(1, 0, 1); e.preventDefault(); break;
    case 'a': case 'A': tryMove(1, -1, 0); e.preventDefault(); break;
    case 'd': case 'D': tryMove(1, 1, 0); e.preventDefault(); break;
    case 'ArrowUp': tryMove(2, 0, -1); e.preventDefault(); break;
    case 'ArrowDown': tryMove(2, 0, 1); e.preventDefault(); break;
    case 'ArrowLeft': tryMove(2, -1, 0); e.preventDefault(); break;
    case 'ArrowRight': tryMove(2, 1, 0); e.preventDefault(); break;
  }
});

document.getElementById('restartBtn').addEventListener('click', initGame);

initGame();
