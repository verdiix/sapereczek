// Saper PWA: 3 poziomy
const DIFFS = {
  easy:   { rows: 9,  cols: 9,  mines: 10 },
  medium: { rows: 16, cols: 16, mines: 40 },
  hard:   { rows: 50, cols: 50, mines: 500 },
};

let rows, cols, mines;
let grid = [];
let tiles = [];
let flagsLeft = 0;
let started = false;
let gameOver = false;
let win = false;
let sec = 0, timerId = null;

const elGrid  = document.getElementById('grid');
const elTime  = document.getElementById('time');
const elFlags = document.getElementById('flags');
const elMsg   = document.getElementById('msg');
const elReset = document.getElementById('reset');
const elDiff  = document.getElementById('difficulty');

const elWinModal  = document.getElementById('winModal');
const elPlayAgain = document.getElementById('playAgain');
const elLoseModal = document.getElementById('loseModal');
const elPlayAgainLose = document.getElementById('playAgainLose');

const fwCanvas = document.getElementById('fw-canvas');
const fwCtx = fwCanvas ? fwCanvas.getContext('2d') : null;

// przyciski
elReset.addEventListener('click', () => reset());
elDiff.addEventListener('change', () => reset(elDiff.value));
if (elPlayAgain)     elPlayAgain.addEventListener('click', () => { hideWinModal(); reset(elDiff.value); });
if (elPlayAgainLose) elPlayAgainLose.addEventListener('click', () => { hideLoseModal(); reset(elDiff.value); });

// === ANIMACJE ===
let animRunning = false;
let animReqId = null;
let particles = [];
let lastT = 0;
let mode = "fireworks";          // "fireworks" | "hearts"
let modeSwitchTid = null;

function resizeCanvas() {
  if (!fwCanvas) return;
  fwCanvas.width = window.innerWidth;
  fwCanvas.height = window.innerHeight;
}

function startAnim(type) {
  if (!fwCtx || animRunning) return;
  mode = type;
  animRunning = true;
  particles = [];
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  // domyślnie 'lighter' dla iskier; serduszka rysujemy chwilowo w 'source-over'
  fwCtx.globalCompositeOperation = 'lighter';
  lastT = performance.now();
  animReqId = requestAnimationFrame(loop);
}

function stopAnim() {
  if (!animRunning) return;
  animRunning = false;
  window.removeEventListener('resize', resizeCanvas);
  if (modeSwitchTid) { clearTimeout(modeSwitchTid); modeSwitchTid = null; }
  if (animReqId) cancelAnimationFrame(animReqId);
  animReqId = null;
  if (fwCtx) {
    fwCtx.clearRect(0,0,fwCanvas.width,fwCanvas.height);
    fwCtx.globalCompositeOperation = 'source-over';
  }
}

function pickCuteHue() {
  // różowo-czerwone odcienie: 320–360 i 0–40
  return Math.random() < 0.5 ? 320 + Math.random()*40 : Math.random()*40;
}

function spawnFirework(x, y) {
  const count = 60 + (Math.random()*40|0);
  for (let i=0;i<count;i++) {
    const angle = (Math.PI*2*i)/count;
    const speed = 2 + Math.random()*3;
    particles.push({
      x,y,
      vx: Math.cos(angle)*speed,
      vy: Math.sin(angle)*speed,
      life: 50+(Math.random()*40|0),
      age:0,
      hue: pickCuteHue(),
      type:"spark"
    });
  }
}

function spawnHearts() {
  const count = 12;
  for (let i=0;i<count;i++) {
    particles.push({
      x: Math.random()*fwCanvas.width,
      y: Math.random()*fwCanvas.height, // całe płótno
      vx: (Math.random()-0.5)*1.5,
      vy: (Math.random()-0.5)*1.5,
      life: 80+(Math.random()*30|0),
      age:0,
      type:"heart"
    });
  }
}

function loop(now) {
  if (!animRunning || !fwCtx) return;
  const dt = now - lastT;
  lastT = now;

  fwCtx.clearRect(0,0,fwCanvas.width,fwCanvas.height);

  // spawn
  if (mode==="fireworks") {
    if (particles.length < 50 || Math.random() < 0.05) {
      const x = Math.random()*fwCanvas.width*0.8 + fwCanvas.width*0.1;
      const y = Math.random()*fwCanvas.height*0.4 + fwCanvas.height*0.1;
      spawnFirework(x,y);
    }
  } else if (mode==="hearts") {
    if (particles.length < 40 || Math.random() < 0.12) {
      spawnHearts();
    }
  }

  const g = 0.04;
  for (let i=particles.length-1;i>=0;i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;

    if (p.type === "spark") {
      p.vy += g;
      p.age++;
      const alpha = Math.max(0, 1 - p.age / p.life);
      fwCtx.beginPath();
      fwCtx.arc(p.x, p.y, 2, 0, Math.PI*2);
      // iskry w 'lighter' (globalnie ustawione)
      fwCtx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${alpha})`;
      fwCtx.fill();
      if (p.age > p.life) particles.splice(i,1);
    } else if (p.type === "heart") {
      // serduszka rysujemy w 'source-over', by były czytelne na jasnym tle
      fwCtx.save();
      fwCtx.globalCompositeOperation = 'source-over';
      p.age++;
      fwCtx.font = "24px serif";
      fwCtx.textBaseline = "middle";
      fwCtx.fillText("💖", p.x, p.y);
      fwCtx.restore();

      // losowy „wybuch” serca w różowe fajerwerki
      if (p.age > p.life/2 && Math.random() < 0.02) {
        spawnFirework(p.x, p.y);
        particles.splice(i,1);
      } else if (p.age > p.life) {
        particles.splice(i,1);
      }
    }
  }

  animReqId = requestAnimationFrame(loop);
}

// === MODALE ===
function showWinModal() {
  elWinModal.classList.add('show');
  // Najpierw serduszka (i od razu wyświetl je widocznie):
  startAnim("hearts");
  // natychmiastowy „burst” serduszek, żeby były widoczne od razu
  spawnHearts(); spawnHearts(); spawnHearts();
  // Po 1.2 s przełącz na fajerwerki
  modeSwitchTid = setTimeout(() => { mode = "fireworks"; }, 1200);
}

function hideWinModal() {
  elWinModal.classList.remove('show');
  stopAnim();
}

function showLoseModal() {
  elLoseModal.classList.add('show');
  startAnim("hearts");
}

function hideLoseModal() {
  elLoseModal.classList.remove('show');
  stopAnim();
}

// === LOGIKA GRY ===
function reset(diffKey = elDiff.value || 'easy') {
  const d = DIFFS[diffKey] || DIFFS.easy;
  rows = d.rows; cols = d.cols; mines = d.mines;

  document.documentElement.style.setProperty('--cols', cols);
  document.documentElement.style.setProperty('--rows', rows);

  grid = Array.from({length: rows}, (_, r) =>
    Array.from({length: cols}, (_, c) => ({ r, c, mine: false, rev: false, flag: false, count: 0 }))
  );
  tiles = Array.from({length: rows}, () => Array.from({length: cols}, () => null));

  flagsLeft = mines;
  started = false; gameOver = false; win = false;
  sec = 0; elTime.textContent = '0';
  elFlags.textContent = String(flagsLeft);
  elMsg.textContent = ''; elMsg.className = '';
  stopTimer();
  hideWinModal(); hideLoseModal();

  render();
}

function render() {
  elGrid.innerHTML = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = document.createElement('div');
      t.className = 'tile';
      t.setAttribute('role', 'button');
      t.setAttribute('aria-label', 'kafelek');

      // Długie przytrzymanie ~350 ms = flaga
      let pressTimer = null, handled = false;

      const onPointerDown = (e) => {
        if (gameOver) return;
        e.preventDefault();
        handled = false;
        pressTimer = setTimeout(() => {
          toggleFlag(r, c);
          handled = true;
        }, 350);
      };
      const onPointerUp = (e) => {
        if (pressTimer) clearTimeout(pressTimer);
        if (gameOver) return;
        if (!handled) reveal(r, c);
      };
      const onPointerLeave = () => { if (pressTimer) clearTimeout(pressTimer); };
      const onContextMenu = (e) => { e.preventDefault(); if (!gameOver) toggleFlag(r, c); };

      t.addEventListener('pointerdown', onPointerDown);
      t.addEventListener('pointerup', onPointerUp);
      t.addEventListener('pointerleave', onPointerLeave);
      t.addEventListener('contextmenu', onContextMenu);

      elGrid.appendChild(t);
      tiles[r][c] = t;
      paint(r, c);
    }
  }
}

function startTimer() {
  if (timerId) return;
  timerId = setInterval(() => {
    sec += 1; elTime.textContent = String(sec);
  }, 1000);
}

function stopTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
}

function neighbors(r, c) {
  const res = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push([nr, nc]);
    }
  }
  return res;
}

function placeMines(safeR, safeC) {
  // Nie stawiamy miny na pierwszym kliknięciu ani w jego sąsiedztwie
  const forbidden = new Set([[safeR, safeC], ...neighbors(safeR, safeC)].map(([r,c]) => r*cols + c));
  const all = [];
  for (let i = 0; i < rows*cols; i++) if (!forbidden.has(i)) all.push(i);
  // shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const picks = all.slice(0, mines);
  picks.forEach(idx => {
    const r = Math.floor(idx / cols), c = idx % cols;
    grid[r][c].mine = true;
  });
  // policz liczby
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (grid[r][c].mine) continue;
    grid[r][c].count = neighbors(r, c).reduce((acc, [nr, nc]) => acc + (grid[nr][nc].mine ? 1 : 0), 0);
  }
}

function reveal(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.rev || cell.flag) return;

  if (!started) {
    started = true;
    placeMines(r, c);
    startTimer();
  }

  cell.rev = true;

  if (cell.mine) {
    // przegrana
    gameOver = true; win = false; stopTimer();
    elMsg.textContent = '💥 Przegrana'; elMsg.className = 'lose';
    // odkryj wszystkie miny
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
      if (grid[rr][cc].mine) grid[rr][cc].rev = true;
      paint(rr, cc);
    }
    showLoseModal();
    return;
  }

  if (cell.count === 0) floodReveal(r, c);
  paint(r, c);
  checkWin();
}

function floodReveal(sr, sc) {
  const q = [[sr, sc]];
  const seen = new Set();
  while (q.length) {
    const [r, c] = q.shift();
    const key = r + ',' + c;
    if (seen.has(key)) continue;
    seen.add(key);

    const cell = grid[r][c];
    if (cell.flag) continue;
    cell.rev = true;

    if (cell.count === 0) {
      neighbors(r, c).forEach(([nr, nc]) => {
        if (!grid[nr][nc].rev && !grid[nr][nc].mine) q.push([nr, nc]);
      });
    }
    paint(r, c);
  }
}

function toggleFlag(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.rev) return;
  if (!cell.flag && flagsLeft === 0) return; // brak flag
  cell.flag = !cell.flag;
  flagsLeft += cell.flag ? -1 : 1;
  elFlags.textContent = String(flagsLeft);
  paint(r, c);
  checkWin();
}

function checkWin() {
  // Wygrana jeśli wszystkie nie-miny są odkryte
  let revealedNonMines = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!grid[r][c].mine && grid[r][c].rev) revealedNonMines++;
  }
  if (revealedNonMines === rows*cols - mines) {
    gameOver = true; win = true; stopTimer();
    elMsg.textContent = '🥳 Wygrana!'; elMsg.className = 'win';

    // Pokaż modal (to też odpala serduszka → potem fajerwerki)
    showWinModal();

    // odkryj miny dla satysfakcji
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
      if (grid[rr][cc].mine) grid[rr][cc].rev = true;
      paint(rr, cc);
    }
  }
}

function paint(r, c) {
  const cell = grid[r][c];
  const el = tiles[r][c];
  el.className = 'tile';
  if (cell.rev) {
    el.textContent = '';
    el.classList.add('revealed');
    if (cell.mine) {
      el.classList.add('mine');
      return;
    }
    if (cell.count > 0) {
      el.textContent = cell.count;
      el.classList.add('n' + cell.count);
    }
  } else {
    if (cell.flag) {
      el.textContent = '';
      el.classList.add('flag');
    } else {
      el.textContent = '·'; // widoczny znak na zakrytym polu
    }
  }
}

// start gry
reset('easy');
