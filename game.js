// ============================================
//  RUNNER BITCOINZ — GAME.JS
//  Responsive, Mobile + Desktop
// ============================================

const GC  = document.getElementById('gc');
const CTX = GC.getContext('2d');
const CC  = document.getElementById('cc');
const CX  = CC.getContext('2d');

// ── TAILLE CANVAS RESPONSIVE ──
function resizeCanvas() {
  const wrap = document.getElementById('wrap');
  const W = wrap.clientWidth;
  const H = wrap.clientHeight;
  GC.width  = W; GC.height = H;
  CC.width  = W; CC.height = H - 70;
}
resizeCanvas();
window.addEventListener('resize', () => { resizeCanvas(); });

function getW() { return GC.width; }
function getH() { return GC.height; }

// ── ÉTAT GLOBAL ──
const ST = {
  btcz: 0,
  ownedCars: [0],
  car: 0,
  powers: { immunity: 0, magnet: 0, boost: 0 },
  stats: { coins: 0, obs: 0, time: 0, games: 0, lvl: 0 },
  camp: { current: 0, unlocked: [0], completed: [] },
  quests: [
    { id:'time',  label:'Tenir 2 minutes',    target:120, reward:2,   done:false, prog:0 },
    { id:'coins', label:'Ramasser 50 pièces', target:50,  reward:1,   done:false, prog:0 },
    { id:'obs',   label:'Éviter 30 voitures', target:30,  reward:1.5, done:false, prog:0 },
    { id:'games', label:'Jouer 5 parties',    target:5,   reward:1,   done:false, prog:0 },
    { id:'lvl',   label:'Atteindre niveau 5', target:5,   reward:2,   done:false, prog:0 },
  ]
};

const CARS = [
  { name:'Basique',   emoji:'🚗', price:0,   rarity:'commune',   mult:1.0, col:'#2266ff' },
  { name:'Super Car', emoji:'🏎️', price:100, rarity:'rare',      mult:1.2, col:'#ff8800' },
  { name:'Hyper Car', emoji:'🚀', price:200, rarity:'epic',      mult:1.5, col:'#aa44ff' },
  { name:'Légende',   emoji:'⚡', price:300, rarity:'legendary', mult:2.0, col:'#ffcc00' },
];

// Checkpoints exprimés en proportion (0-1) pour s'adapter à toute taille
const CP_REL = [
  [.48,.93],[.24,.88],[.15,.71],[.13,.59],[.21,.48],
  [.33,.41],[.24,.32],[.17,.25],[.26,.19],[.40,.21],
  [.52,.17],[.64,.12],[.79,.16],[.76,.27],[.83,.36],
  [.69,.41],[.58,.48],[.73,.54],[.74,.65],[.70,.74],
  [.80,.82],[.93,.84],[.90,.70],[.95,.59],[.93,.47],
  [.90,.36],[.93,.25],[.88,.16],[.98,.10]
];

const WORLDS = [
  'herbe','herbe','sable','sable','sable','sable','sable',
  'neige','neige','neige','herbe','herbe','herbe','herbe','herbe',
  'sable','sable','sable','volcan','volcan','volcan','volcan','volcan',
  'volcan','volcan','volcan','volcan','volcan','volcan'
];

const WORLD_TARGETS = { herbe:2000, sable:3500, neige:5000, volcan:9000 };

const WORLD_COLS = {
  herbe:  { bg:'#0d1f0d', road:'#1a2e1a', line:'#2a4a2a', accent:'#00ff44' },
  sable:  { bg:'#1f1800', road:'#2e2200', line:'#3a2e00', accent:'#ffcc00' },
  neige:  { bg:'#0d0f1f', road:'#1a1e2e', line:'#2a2e3a', accent:'#88aaff' },
  volcan: { bg:'#1f0500', road:'#2e0800', line:'#3a0f00', accent:'#ff4400' },
};

let currentGame = null;
let gMode = 'libre';
let campWorld = 'herbe';
let campTarget = null;

// ── UTILS ──
function fbtcz(v) { return '₿ ' + v.toFixed(2) + ' BTCZ'; }
function hideAll() { document.querySelectorAll('.layer').forEach(l => l.classList.add('hidden')); }
function show(id) { hideAll(); document.getElementById(id).classList.remove('hidden'); }
function hideMobileControls() { document.getElementById('mobile-controls').classList.add('hidden'); }
function showMobileControls() { document.getElementById('mobile-controls').classList.remove('hidden'); }

// ── NAVIGATION ──
function gotoMenu() {
  stopGame();
  show('s-menu');
  hideMobileControls();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('hud2').classList.add('hidden');
  document.getElementById('m-bal').textContent = fbtcz(ST.btcz);
  CTX.clearRect(0, 0, getW(), getH());
  drawMenuBg();
}

function gotoShop()     { show('s-shop');   hideMobileControls(); renderShop(); }
function gotoQuests()   { show('s-quests'); hideMobileControls(); renderQuests(); }
function gotoTutorial() { show('s-tuto');   hideMobileControls(); }
function gotoFreePlay() { startGame('herbe', null); }

function gotoCampagne() {
  stopGame();
  show('s-camp');
  hideMobileControls();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('hud2').classList.add('hidden');
  updateCpInfo();
  animateCampMap();
}

// ── FOND MENU ANIMÉ ──
let menuParticles = [];
let menuAnimActive = false;

function drawMenuBg() {
  if (document.getElementById('s-menu').classList.contains('hidden')) { menuAnimActive = false; return; }
  menuAnimActive = true;
  const W = getW(), H = getH();
  CTX.fillStyle = '#0a0a0f'; CTX.fillRect(0, 0, W, H);
  CTX.strokeStyle = '#ffffff06'; CTX.lineWidth = 2; CTX.setLineDash([50, 60]);
  [W/3, W/2, W*2/3].forEach(x => { CTX.beginPath(); CTX.moveTo(x,0); CTX.lineTo(x,H); CTX.stroke(); });
  CTX.setLineDash([]);
  menuParticles = menuParticles.filter(p => {
    p.y -= p.s; p.alpha -= 0.008;
    CTX.globalAlpha = Math.max(0, p.alpha);
    CTX.beginPath(); CTX.arc(p.x, p.y, p.r, 0, Math.PI*2);
    CTX.fillStyle = '#f7931a'; CTX.fill(); CTX.globalAlpha = 1;
    return p.alpha > 0;
  });
  if (Math.random() < 0.12) menuParticles.push({ x: Math.random()*W, y: H, s: 0.8+Math.random()*1.2, r: 2+Math.random()*3, alpha: 0.6 });
  requestAnimationFrame(drawMenuBg);
}

// ── BOUTIQUE ──
function renderShop() {
  document.getElementById('sh-bal').textContent  = fbtcz(ST.btcz);
  document.getElementById('pi-count').textContent = 'Stock: ' + ST.powers.immunity;
  document.getElementById('pm-count').textContent = 'Stock: ' + ST.powers.magnet;
  document.getElementById('pb-count').textContent = 'Stock: ' + ST.powers.boost;
  const g = document.getElementById('car-grid'); g.innerHTML = '';
  CARS.forEach((c, i) => {
    const owned = ST.ownedCars.includes(i), eq = ST.car === i;
    const d = document.createElement('div');
    d.className = 'scard' + (owned?' owned':'') + (eq?' equipped':'');
    d.innerHTML = `<div class="scard-emoji">${c.emoji}</div>
      <div class="rbadge ${c.rarity}">${c.rarity.toUpperCase()}</div>
      <div class="scard-name">${c.name}</div>
      <div class="scard-mult">×${c.mult} gains</div>
      <div class="scard-status">${owned ? (eq ? '✓ ÉQUIPÉE' : 'CHOISIR') : c.price+' BTCZ'}</div>`;
    d.onclick = () => {
      if (owned) { ST.car = i; renderShop(); }
      else if (ST.btcz >= c.price) { ST.btcz -= c.price; ST.ownedCars.push(i); ST.car = i; renderShop(); shopMsg('Achetée !', '#00ff88'); }
      else shopMsg('Pas assez de BTCZ !', '#ff4466');
    };
    g.appendChild(d);
  });
}

function buyPow(t) {
  const prices = { immunity:50, magnet:60, boost:70 };
  if (ST.btcz >= prices[t]) { ST.btcz -= prices[t]; ST.powers[t]++; renderShop(); shopMsg('Acheté !', '#00ff88'); }
  else shopMsg('Pas assez de BTCZ !', '#ff4466');
}

function shopMsg(txt, col) {
  const e = document.getElementById('sh-msg'); e.textContent = txt; e.style.color = col;
  setTimeout(() => e.textContent = '', 2000);
}

// ── QUÊTES ──
function renderQuests() {
  const l = document.getElementById('q-list'); l.innerHTML = '';
  ST.quests.forEach(q => {
    const d = document.createElement('div');
    d.className = 'qrow' + (q.done ? ' done' : '');
    const p = Math.min(Math.floor(q.prog), q.target);
    d.innerHTML = `<span>${q.label}<br><span style="color:#333;font-size:9px">${p}/${q.target}</span></span>
      <span class="qrew">${q.done ? '✓' : '+'+q.reward+' BTCZ'}</span>`;
    l.appendChild(d);
  });
}

// ── CARTE CAMPAGNE ──
function getCPs() {
  const W = CC.width, H = CC.height;
  return CP_REL.map(([rx,ry]) => ({ x: rx*W, y: ry*H }));
}

function animateCampMap() {
  if (document.getElementById('s-camp').classList.contains('hidden')) return;
  drawCampMap();
  requestAnimationFrame(animateCampMap);
}

function drawCampMap() {
  const W = CC.width, H = CC.height;
  const cps = getCPs();
  const t = Date.now();

  CX.fillStyle = '#0d1a0d'; CX.fillRect(0, 0, W, H);
  CX.strokeStyle = '#1a2e1a'; CX.lineWidth = 1;
  for (let i = 0; i < 8; i++) { CX.beginPath(); CX.moveTo(0,i*H/7); CX.lineTo(W,i*H/7+20); CX.stroke(); }

  // Chemin
  CX.strokeStyle = '#ffffff12'; CX.lineWidth = 2.5; CX.setLineDash([7,8]);
  CX.beginPath();
  cps.forEach((cp, i) => i === 0 ? CX.moveTo(cp.x,cp.y) : CX.lineTo(cp.x,cp.y));
  CX.stroke(); CX.setLineDash([]);

  const wicons = { herbe:'🌿', sable:'🏜', neige:'❄', volcan:'🌋' };

  cps.forEach((cp, i) => {
    const completed = ST.camp.completed.includes(i);
    const unlocked  = ST.camp.unlocked.includes(i);
    const current   = ST.camp.current === i;
    const pulse     = Math.sin(t/300 + i) * 0.3 + 0.7;
    const col = completed ? '#00ff88' : current ? '#f7931a' : unlocked ? '#ff2244' : '#333';
    const r = current ? Math.max(8, W*0.022) : Math.max(5, W*0.015);

    if (unlocked || completed) {
      CX.beginPath(); CX.arc(cp.x, cp.y, r*1.9*pulse, 0, Math.PI*2);
      CX.fillStyle = col + '33'; CX.fill();
    }
    CX.beginPath(); CX.arc(cp.x, cp.y, r, 0, Math.PI*2);
    CX.fillStyle = col; CX.fill();

    if (current) {
      CX.strokeStyle = '#fff'; CX.lineWidth = 1.5;
      CX.beginPath(); CX.arc(cp.x, cp.y, r+3, 0, Math.PI*2); CX.stroke();
    }

    const fs = Math.max(7, W*0.017);
    CX.fillStyle = current ? '#fff' : '#ffffff44';
    CX.font = `bold ${current?fs+1:fs}px monospace`;
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(i+1, cp.x, cp.y - r - 6);

    if (unlocked || completed) {
      CX.font = `${Math.max(8, W*0.02)}px serif`;
      CX.fillText(wicons[WORLDS[i]], cp.x, cp.y + r + 8);
    }
  });

  // Voiture joueur
  const cur = cps[ST.camp.current];
  CX.font = `${Math.max(12, W*0.032)}px serif`;
  CX.textAlign = 'center'; CX.textBaseline = 'middle';
  CX.fillText(CARS[ST.car].emoji, cur.x, cur.y);
}

CC.addEventListener('click', e => {
  const rect = CC.getBoundingClientRect();
  const scaleX = CC.width / rect.width;
  const scaleY = CC.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top)  * scaleY;
  const cps = getCPs();
  const threshold = Math.max(200, CC.width * 0.03 * CC.width * 0.03);
  cps.forEach((cp, i) => {
    const dx = mx-cp.x, dy = my-cp.y;
    if (dx*dx+dy*dy < threshold && (ST.camp.unlocked.includes(i) || ST.camp.completed.includes(i))) {
      ST.camp.current = i; updateCpInfo();
    }
  });
});

CC.addEventListener('touchstart', e => {
  e.preventDefault();
  const touch = e.touches[0];
  const rect  = CC.getBoundingClientRect();
  const scaleX = CC.width / rect.width;
  const scaleY = CC.height / rect.height;
  const mx = (touch.clientX - rect.left) * scaleX;
  const my = (touch.clientY - rect.top)  * scaleY;
  const cps = getCPs();
  const threshold = Math.max(400, CC.width * 0.05 * CC.width * 0.05);
  cps.forEach((cp, i) => {
    const dx = mx-cp.x, dy = my-cp.y;
    if (dx*dx+dy*dy < threshold && (ST.camp.unlocked.includes(i) || ST.camp.completed.includes(i))) {
      ST.camp.current = i; updateCpInfo();
    }
  });
}, { passive: false });

function updateCpInfo() {
  const i = ST.camp.current;
  document.getElementById('cp-info').textContent = (i+1) + ' / 29';
  const wnames = { herbe:'🌿 Herbe', sable:'🏜 Sable', neige:'❄ Neige', volcan:'🌋 Volcan' };
  document.getElementById('cp-monde').textContent = wnames[WORLDS[i]];
  document.getElementById('btn-play-cp').textContent = ST.camp.completed.includes(i) ? 'REJOUER' : 'JOUER';
}

function playCampagne() {
  const i = ST.camp.current;
  campWorld = WORLDS[i]; campTarget = WORLD_TARGETS[campWorld];
  startGame(campWorld, campTarget);
}

function nextCheckpoint() {
  const next = ST.camp.current + 1;
  if (next < 29) { ST.camp.current = next; gotoCampagne(); }
  else gotoMenu();
}

// ── LANCEMENT JEU ──
function startGame(world, target) {
  stopGame();
  gMode = target !== null ? 'campagne' : 'libre';
  campWorld = world || 'herbe'; campTarget = target;
  hideAll();
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('hud2').classList.remove('hidden');
  showMobileControls();
  ST.stats.games++; checkQuestUpdate();
  currentGame = new Game(world, target);
  currentGame.start();
}

function retryGame() { startGame(campWorld, campTarget); }
function stopGame()  { if (currentGame) { currentGame.stop(); currentGame = null; } }

// ── POUVOIR depuis bouton mobile ──
function usePower(type) {
  if (!currentGame) return;
  const now = Date.now();
  if (type === 'immunity' && ST.powers.immunity > 0) {
    ST.powers.immunity--; currentGame.act.immunity = true; currentGame.actEnd.immunity = now + 10000;
  } else if (type === 'magnet' && ST.powers.magnet > 0) {
    ST.powers.magnet--;   currentGame.act.magnet   = true; currentGame.actEnd.magnet   = now + 10000;
  } else if (type === 'boost' && ST.powers.boost > 0) {
    ST.powers.boost--;    currentGame.act.boost    = true; currentGame.actEnd.boost    = now +  8000;
  }
}

// ── CONTRÔLES MOBILES TOUCH ──
const mobileKeys = { left: false, right: false, drift: false };

function bindMobileBtn(id, key) {
  const btn = document.getElementById(id);
  if (!btn) return;
  ['touchstart','mousedown'].forEach(ev => btn.addEventListener(ev, e => {
    e.preventDefault(); mobileKeys[key] = true; btn.classList.add('pressed');
  }, { passive: false }));
  ['touchend','touchcancel','mouseup','mouseleave'].forEach(ev => btn.addEventListener(ev, e => {
    e.preventDefault(); mobileKeys[key] = false; btn.classList.remove('pressed');
  }, { passive: false }));
}
bindMobileBtn('btn-left',  'left');
bindMobileBtn('btn-right', 'right');
bindMobileBtn('btn-drift', 'drift');

// ── CLASSE JEU ──
class Game {
  constructor(world, target) {
    this.world  = world || 'herbe';
    this.target = target;
    this.wc     = WORLD_COLS[this.world];
    this.running = false;

    const W = getW(), H = getH();
    this.p = { x: W/2, y: H - H*0.22, vx: 0, angle: 0 };
    this.obs = []; this.coins = []; this.particles = []; this.floats = []; this.marks = [];

    this.score   = 0; this.coinCt = 0; this.obsCt = 0;
    this.lvl     = 1; this.nextLvl = 10; this.spd = 5;
    this.bgY     = 0; this.startT = Date.now(); this.survT = 0;
    this.multBonus = 1.0; this.lastDrift = 0;
    this.act    = { immunity:false, magnet:false, boost:false };
    this.actEnd = { immunity:0, magnet:0, boost:0 };
    this.oT = 0; this.cT = 0;

    // Clavier
    this.keys = {};
    this._kd = e => { this.keys[e.code] = true; };
    this._ku = e => { this.keys[e.code] = false; };
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup',   this._ku);
  }

  start() { this.running = true; this.loop(); }
  stop()  { this.running = false; window.removeEventListener('keydown',this._kd); window.removeEventListener('keyup',this._ku); }
  loop()  { if (!this.running) return; this.update(); this.draw(); requestAnimationFrame(() => this.loop()); }

  isLeft()  { return this.keys['ArrowLeft']  || this.keys['KeyA'] || mobileKeys.left; }
  isRight() { return this.keys['ArrowRight'] || this.keys['KeyD'] || mobileKeys.right; }
  isDrift() { return this.keys['Space'] || mobileKeys.drift; }

  update() {
    if (!this.running) return;
    const now  = Date.now();
    const W = getW(), H = getH();

    this.score++; this.survT = (now - this.startT) / 1000; ST.stats.time = this.survT;

    // Spawn
    const orate = Math.max(35, 75 - this.lvl*4);
    const crate = Math.max(45, 85 - this.lvl*3);
    this.oT++; this.cT++;
    if (this.oT >= orate) {
      this.oT = 0;
      const lanes = [W*.17, W*.35, W*.50, W*.67, W*.83];
      this.obs.push({ x: lanes[Math.floor(Math.random()*lanes.length)] - W*.052, y: -H*.18 });
    }
    if (this.cT >= crate) {
      this.cT = 0;
      this.coins.push({ x: W*.08 + Math.random()*(W*.84), y: -30 });
    }

    // Drift
    const drift = this.isDrift();
    if (drift) {
      this.multBonus = Math.min(this.multBonus + 0.006, 3.0);
      this.lastDrift = now;
      if (Math.random() < 0.25) this.particles.push({ x:this.p.x, y:this.p.y+H*.05, vx:(Math.random()-.5)*3, vy:-1-Math.random(), life:1, col:'#ff6600' });
      this.marks.push({ x:this.p.x - W*.025, y:this.p.y+H*.057, a:this.p.angle, al:200 });
      this.marks.push({ x:this.p.x + W*.025, y:this.p.y+H*.057, a:this.p.angle, al:200 });
      if (Math.random() < 0.05) this.floats.push({ x:this.p.x, y:this.p.y-H*.05, txt:'DRIFT!', life:1, vy:-1, col:'#ff6688' });
    }
    if (now - this.lastDrift > 2000) this.multBonus = 1.0;

    // Mouvement
    const spd = this.act.boost ? 8 : 5;
    if (this.isLeft()  && this.p.x > W*.06) { this.p.vx = Math.max(this.p.vx - 0.9, -spd); this.p.angle = Math.min(this.p.angle+3, drift?25:14); }
    else if (this.isRight() && this.p.x < W*.94) { this.p.vx = Math.min(this.p.vx + 0.9, spd); this.p.angle = Math.max(this.p.angle-3, drift?-25:-14); }
    else { this.p.vx *= 0.78; this.p.angle *= 0.82; }
    this.p.x = Math.max(W*.06, Math.min(W*.94, this.p.x + this.p.vx));

    // Pouvoirs clavier
    if (this.keys['Digit1'] && ST.powers.immunity > 0) { ST.powers.immunity--; this.act.immunity = true; this.actEnd.immunity = now+10000; this.keys['Digit1']=false; }
    if (this.keys['Digit2'] && ST.powers.magnet   > 0) { ST.powers.magnet--;   this.act.magnet   = true; this.actEnd.magnet   = now+10000; this.keys['Digit2']=false; }
    if (this.keys['Digit3'] && ST.powers.boost    > 0) { ST.powers.boost--;    this.act.boost    = true; this.actEnd.boost    = now+ 8000; this.keys['Digit3']=false; }
    ['immunity','magnet','boost'].forEach(p => { if (this.act[p] && now > this.actEnd[p]) this.act[p] = false; });

    const gspd = this.act.boost ? this.spd + 3 : this.spd;
    this.bgY = (this.bgY + gspd) % H;

    // Taille voiture proportionnelle
    const CW = W * 0.105, CH = H * 0.13;

    // Obstacles
    for (let i = this.obs.length-1; i >= 0; i--) {
      const o = this.obs[i]; o.y += gspd;
      if (o.y > H+10) { this.obs.splice(i,1); this.obsCt++; ST.stats.obs++; continue; }
      if (!this.act.immunity && Math.abs(this.p.x-(o.x+CW/2)) < CW*.7 && Math.abs(this.p.y-(o.y+CH/2)) < CH*.7) {
        this.stop(); this.onDeath(); return;
      }
    }

    // Pièces
    const coinR = W * 0.028;
    for (let i = this.coins.length-1; i >= 0; i--) {
      const c = this.coins[i]; c.y += gspd * 0.75;
      if (this.act.magnet) {
        const dx = this.p.x-(c.x+coinR), dy = this.p.y-(c.y+coinR), d = Math.sqrt(dx*dx+dy*dy);
        if (d < W*.3) { c.x += dx/d*5; c.y += dy/d*5; }
      }
      if (c.y > H+10) { this.coins.splice(i,1); continue; }
      if (Math.abs(this.p.x-(c.x+coinR)) < CW*.7 && Math.abs(this.p.y-(c.y+coinR)) < CH*.6) {
        this.coins.splice(i,1); this.coinCt++; ST.stats.coins++;
        const earn = +(0.1 * CARS[ST.car].mult * this.multBonus).toFixed(3);
        ST.btcz += earn;
        this.floats.push({ x:c.x, y:c.y, txt:'+'+earn.toFixed(2)+'₿', life:1.2, vy:-1.4, col:'#f7931a' });
        for (let k=0; k<5; k++) this.particles.push({ x:c.x+coinR, y:c.y+coinR, vx:(Math.random()-.5)*4, vy:(Math.random()-.5)*4, life:.9, col:'#f7931a' });
        if (this.coinCt >= this.nextLvl) {
          this.lvl++; this.spd += 0.35; this.nextLvl += 10 + this.lvl*2;
          ST.stats.lvl = Math.max(ST.stats.lvl, this.lvl);
          this.floats.push({ x:W*.4, y:H*.4, txt:'NIVEAU '+this.lvl+'!', life:2, vy:-.4, col:'#00f5ff' });
        }
      }
    }

    this.particles = this.particles.filter(p => { p.x+=p.vx; p.y+=p.vy; p.vy+=.08; p.life-=.04; return p.life>0; });
    this.floats    = this.floats.filter(f    => { f.y+=f.vy; f.life-=.018; return f.life>0; });
    this.marks     = this.marks.filter(m     => { m.al-=3; return m.al>0; });

    if (this.target !== null && this.score >= this.target) { this.stop(); this.onVictory(); return; }
    checkQuestUpdate(); this.updateHUD();
  }

  updateHUD() {
    const now = Date.now(), t = Math.floor(this.survT);
    let h = `<span style="color:#00f5ff">NVL ${this.lvl}</span> &nbsp; Score: ${this.score}`;
    if (this.target) h += ` / <span style="color:#f7931a">${this.target}</span>`;
    h += `<br><span style="color:#f7931a">${fbtcz(ST.btcz)}</span>`;
    h += `<br><span style="color:#ff6688">×${(CARS[ST.car].mult*this.multBonus).toFixed(1)}</span> &nbsp; ⏱${t}s`;
    if (this.act.immunity) h += ` 🛡${Math.ceil((this.actEnd.immunity-now)/1000)}s`;
    if (this.act.magnet)   h += ` 🧲${Math.ceil((this.actEnd.magnet-now)/1000)}s`;
    if (this.act.boost)    h += ` ⚡${Math.ceil((this.actEnd.boost-now)/1000)}s`;
    document.getElementById('hud').innerHTML = h;
    document.getElementById('hud2').textContent = `[1]IMM:${ST.powers.immunity} [2]AIM:${ST.powers.magnet} [3]BST:${ST.powers.boost}  SPACE:DRIFT`;
  }

  draw() {
    const W = getW(), H = getH();
    const wc = this.wc;

    // Fond
    CTX.fillStyle = wc.bg; CTX.fillRect(0,0,W,H);
    CTX.fillStyle = wc.road; CTX.fillRect(W*.12, 0, W*.76, H);

    // Lignes
    CTX.strokeStyle = wc.line; CTX.lineWidth = 2; CTX.setLineDash([H*.065, H*.08]);
    [W*.38, W*.50, W*.62].forEach(x => {
      for (let i = -1; i < 3; i++) {
        const y = ((this.bgY + i*H*.145) % H);
        CTX.beginPath(); CTX.moveTo(x,y); CTX.lineTo(x, y+H*.065); CTX.stroke();
      }
    });
    CTX.setLineDash([]);

    // Bords
    CTX.fillStyle = '#ffffff05'; CTX.fillRect(0,0,W*.13,H); CTX.fillRect(W*.87,0,W*.13,H);
    CTX.strokeStyle = wc.accent+'44'; CTX.lineWidth = 2;
    CTX.beginPath(); CTX.moveTo(W*.13,0); CTX.lineTo(W*.13,H); CTX.stroke();
    CTX.beginPath(); CTX.moveTo(W*.87,0); CTX.lineTo(W*.87,H); CTX.stroke();

    // Traces
    this.marks.forEach(m => {
      CTX.save(); CTX.translate(m.x, m.y); CTX.rotate(m.a*Math.PI/180);
      CTX.fillStyle = `rgba(30,30,30,${m.al/255})`; CTX.fillRect(-3,-10,6,20); CTX.restore();
    });

    const CW = W*.105, CH = H*.13;

    // Obstacles
    this.obs.forEach(o => {
      CTX.save(); CTX.translate(o.x+CW/2, o.y+CH/2);
      CTX.fillStyle = '#cc1111'; CTX.beginPath(); CTX.roundRect(-CW/2,-CH/2,CW,CH,5); CTX.fill();
      CTX.fillStyle = '#55aaff33'; CTX.fillRect(-CW*.4,-CH*.28,CW*.8,CH*.3);
      CTX.fillStyle = '#ffee88';
      CTX.fillRect(-CW*.45, CH*.38, CW*.3, CH*.1);
      CTX.fillRect( CW*.15, CH*.38, CW*.3, CH*.1);
      CTX.restore();
    });

    // Pièces
    const coinR = W*.028;
    this.coins.forEach(c => {
      const sc = 0.85 + 0.15*Math.sin(Date.now()/400+c.x);
      CTX.save(); CTX.translate(c.x+coinR, c.y+coinR); CTX.scale(sc,sc);
      CTX.beginPath(); CTX.arc(0,0,coinR,0,Math.PI*2); CTX.fillStyle='#f7931a'; CTX.fill();
      CTX.beginPath(); CTX.arc(0,0,coinR*.7,0,Math.PI*2); CTX.fillStyle='#ffcc44'; CTX.fill();
      CTX.fillStyle='#7a4800'; CTX.font=`bold ${coinR*.9}px monospace`; CTX.textAlign='center'; CTX.textBaseline='middle';
      CTX.fillText('₿',0,0.5); CTX.restore();
    });

    // Particules
    this.particles.forEach(p => {
      CTX.save(); CTX.globalAlpha=p.life;
      CTX.beginPath(); CTX.arc(p.x,p.y,3*p.life,0,Math.PI*2); CTX.fillStyle=p.col; CTX.fill(); CTX.restore();
    });

    // Voiture joueur
    CTX.save(); CTX.translate(this.p.x, this.p.y); CTX.rotate(-this.p.angle*Math.PI/180);
    const car = CARS[ST.car];
    if (ST.car > 0) { const ac=['','#0066ff','#aa00ff','#f7931a'][ST.car]; CTX.shadowColor=ac; CTX.shadowBlur=10+7*Math.sin(Date.now()/400); }
    if (this.act.immunity) { CTX.shadowColor='#00ff88'; CTX.shadowBlur=16; }
    CTX.fillStyle = car.col; CTX.beginPath(); CTX.roundRect(-CW/2,-CH/2,CW,CH,6); CTX.fill();
    CTX.shadowBlur = 0;
    CTX.fillStyle = '#ffffff20'; CTX.fillRect(-CW*.35,-CH*.32,CW*.7,CH*.28);
    CTX.fillStyle = '#fffebb';
    CTX.fillRect(-CW*.45,-CH*.48,CW*.3,CH*.1);
    CTX.fillRect( CW*.15,-CH*.48,CW*.3,CH*.1);
    if (this.act.boost) {
      CTX.fillStyle = `rgba(255,${80+Math.random()*120},0,0.85)`;
      CTX.beginPath(); CTX.moveTo(-CW*.25,CH*.5); CTX.lineTo(CW*.25,CH*.5); CTX.lineTo(0,CH*.5+H*.09+Math.random()*H*.025); CTX.closePath(); CTX.fill();
    }
    CTX.restore(); CTX.shadowBlur = 0;

    // Textes flottants
    const fs = Math.max(10, W*.026);
    this.floats.forEach(f => {
      CTX.save(); CTX.globalAlpha=Math.min(f.life,1);
      CTX.font=`bold ${fs}px monospace`; CTX.fillStyle=f.col; CTX.textAlign='center';
      CTX.fillText(f.txt, f.x+coinR, f.y); CTX.restore();
    });
  }

  onDeath() {
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('hud2').classList.add('hidden');
    hideMobileControls();
    const earn = +(this.survT * 0.03 * CARS[ST.car].mult).toFixed(2);
    ST.btcz += earn; show('s-gameover');
    document.getElementById('go-score').textContent = 'Score : ' + this.score;
    document.getElementById('go-sub').textContent = 'Pièces : '+this.coinCt+' | Niveau : '+this.lvl+' | '+Math.floor(this.survT)+'s';
    document.getElementById('go-bal').textContent = fbtcz(ST.btcz);
    drawExplosion(this.p.x, this.p.y);
  }

  onVictory() {
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('hud2').classList.add('hidden');
    hideMobileControls();
    const ci = ST.camp.current;
    if (!ST.camp.completed.includes(ci)) ST.camp.completed.push(ci);
    const next = ci + 1;
    if (next < 29 && !ST.camp.unlocked.includes(next)) ST.camp.unlocked.push(next);
    const earn = +(this.coinCt * 0.12 * CARS[ST.car].mult).toFixed(2);
    ST.btcz += earn; show('s-victory');
    document.getElementById('vic-earn').textContent = '+'+earn+' BTCZ (Victoire !)';
    document.getElementById('vic-bal').textContent = fbtcz(ST.btcz);
    drawVictory();
  }
}

// ── EFFETS ──
function drawExplosion(x, y) {
  let f = 0;
  const a = () => {
    if (f > 14) return;
    CTX.save(); CTX.globalAlpha = 1-f/14;
    for (let i=0; i<8; i++) {
      const ang = (i/8)*Math.PI*2+f*.3, r = f*10;
      CTX.beginPath(); CTX.arc(x+Math.cos(ang)*r, y+Math.sin(ang)*r, 7-f*.4, 0, Math.PI*2);
      CTX.fillStyle = ['#ff4400','#ff8800','#ffcc00'][f%3]; CTX.fill();
    }
    CTX.restore(); f++; requestAnimationFrame(a);
  }; a();
}

function drawVictory() {
  let f = 0;
  const W = getW(), H = getH();
  const pts = [];
  for (let i=0; i<60; i++) pts.push({ x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*4, vy:(Math.random()-.5)*4, col:`hsl(${Math.random()*360},100%,60%)` });
  const a = () => {
    if (f > 40) return;
    CTX.globalAlpha=.15; CTX.fillStyle='#0a0a0f'; CTX.fillRect(0,0,W,H); CTX.globalAlpha=1;
    pts.forEach(p => { p.x+=p.vx; p.y+=p.vy; p.vy+=.1; CTX.beginPath(); CTX.arc(p.x,p.y,4,0,Math.PI*2); CTX.fillStyle=p.col; CTX.fill(); });
    f++; requestAnimationFrame(a);
  }; a();
}

// ── QUÊTES ──
function checkQuestUpdate() {
  ST.quests.forEach(q => {
    if (q.done) return;
    if (q.id==='time')  q.prog = ST.stats.time;
    if (q.id==='coins') q.prog = ST.stats.coins;
    if (q.id==='obs')   q.prog = ST.stats.obs;
    if (q.id==='games') q.prog = ST.stats.games;
    if (q.id==='lvl')   q.prog = ST.stats.lvl;
    if (q.prog >= q.target) { q.done=true; ST.btcz+=q.reward; showToast('QUÊTE ! +'+q.reward+' BTCZ 🎉'); }
  });
}

function showToast(txt) {
  const e = document.getElementById('msg'); e.textContent=txt; e.style.display='block';
  setTimeout(() => e.style.display='none', 2500);
}

// ── INIT ──
gotoMenu();
