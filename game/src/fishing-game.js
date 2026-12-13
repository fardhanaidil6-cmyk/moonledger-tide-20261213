// Moonledger Tide — the game itself.
// Cast with a power arc, wait for the bobber to dip, hook on the splash,
// then fight the tension: hold to reel, release when it runs, never let
// the line sit in the red. Every catch is weighed, priced and ledgered.
'use strict';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');

const game = {
  mode: 'ready',            // ready|charging|flying|waiting|bite|fight|caught|snapped
  phaseIndex: 4,            // start under a full moon
  nightClock: 20,
  tide: 0,
  bait: 2,
  wallet: 0,
  dayWorth: 0,
  log: [],
  speciesSeen: new Set(),
  bestCatch: null,
  lastCatch: null,
  catchesThisPhase: 0,
  power: 0, powerDir: 1,
  bobber: { x: 0, y: 0, vx: 0, vy: 0, tx: 0 },
  biteTimer: 0, biteWindow: 0,
  hooked: null,             // {fish, kg, coins}
  distance: 0,              // metres of line still out
  tension: 0, redTime: 0, surging: false, surgeTimer: 0,
  holding: false,
  bannerTimer: 0, message: '', messageTimer: 0,
  fishLeap: 0,
  time: 0,
};

function waterYAt(x) { return 600 + Math.sin(game.time * 1.8 + x * 0.01) * 4; }

function startCharging() {
  if (game.mode !== 'ready') return;
  game.mode = 'charging'; game.power = 0; game.powerDir = 1;
  game.lastCatch = null;
}

function releaseCast() {
  if (game.mode !== 'charging') return;
  const a = anglerGeometry(0.15, 0);
  game.bobber.x = a.tip.x; game.bobber.y = a.tip.y;
  game.bobber.tx = 520 + (game.power / 100) * 400;   // farther = deeper water
  const flight = 0.85;
  game.bobber.vx = (game.bobber.tx - game.bobber.x) / flight;
  game.bobber.vy = (waterYAt(game.bobber.tx) - game.bobber.y) / flight - 0.5 * 620 * flight;
  game.mode = 'flying';
  SoundBox.castWhoosh();
}

function scheduleBite() {
  const phase = MOON_PHASES[game.phaseIndex];
  const depthBonus = (game.bobber.tx - 520) / 400;    // far casts bite sooner
  game.biteTimer = (2.2 + Math.random() * 3.4) / (phase.biteRate + depthBonus * 0.35);
}

function hookTheFish() {
  const fish = pickFishForTonight(game.phaseIndex, game.tide, game.bait, Math.random);
  const kg = rollCatchWeight(fish, Math.random);
  game.hooked = { fish, kg, coins: coinsForCatch(fish, kg) };
  game.distance = 14 + (game.bobber.tx - 520) / 22 + fish.strength * 4;
  // A fast hook (most of the bite window left) starts the fight calmer.
  const perfectHook = game.biteWindow > 0.58;
  game.tension = perfectHook ? 20 : 38; game.redTime = 0;
  if (perfectHook) {
    game.message = 'Perfect hook! It barely felt the steel.';
    game.messageTimer = 2.2;
  }
  game.surging = false; game.surgeTimer = 1.4 + Math.random() * 1.6;
  game.mode = 'fight';
  SoundBox.splash();
}

function landTheCatch() {
  const { fish, kg, coins } = game.hooked;
  const entry = { name: fish.name, kg, coins, color: fish.color, legendary: !!fish.legendary };
  game.log.push(entry);
  game.speciesSeen.add(fish.name);
  game.dayWorth += coins;
  game.lastCatch = entry;
  if (!game.bestCatch || kg > game.bestCatch.kg) game.bestCatch = entry;
  game.mode = 'caught'; game.bannerTimer = 4.2; game.fishLeap = 1;
  SoundBox.catchJingle(!!fish.legendary);
  game.catchesThisPhase++;
  if (game.catchesThisPhase >= 3) {          // the moon moves on
    game.catchesThisPhase = 0;
    game.phaseIndex = (game.phaseIndex + 1) % 8;
    game.message = 'The moon turns: ' + MOON_PHASES[game.phaseIndex].name +
                   ' — new fish are biting.';
    game.messageTimer = 4;
  }
}

function snapTheLine() {
  game.mode = 'snapped'; game.bannerTimer = 2.6;
  game.message = 'SNAP! ' + game.hooked.fish.name + ' took the hook and the story.';
  game.messageTimer = 3;
  game.hooked = null;
  SoundBox.snap();
}

function sellTheDay() {
  if (game.dayWorth <= 0) return;
  game.wallet += game.dayWorth;
  game.message = 'Sold at the lantern stall: +' + game.dayWorth + ' coins. Wallet ' + game.wallet + '◉.';
  game.messageTimer = 3.5;
  game.dayWorth = 0; game.log = [];
  SoundBox.coins();
}

function pressAction() {
  SoundBox.unlock();
  if (game.mode === 'ready') startCharging();
  else if (game.mode === 'bite') hookTheFish();
  else if (game.mode === 'waiting') {
    game.message = 'Too soon — you scared it off. Cast again.';
    game.messageTimer = 2.4; game.mode = 'ready';
  } else if (game.mode === 'caught' || game.mode === 'snapped') {
    game.mode = 'ready'; game.lastCatch = null;
  }
  game.holding = true;
}

function releaseAction() {
  game.holding = false;
  if (game.mode === 'charging') releaseCast();
}

window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); pressAction(); }
  else if (e.key >= '1' && e.key <= '3') game.bait = Number(e.key) - 1;
  else if (e.key === 's' || e.key === 'S') sellTheDay();
});
window.addEventListener('keyup', e => { if (e.code === 'Space') releaseAction(); });
canvas.addEventListener('pointerdown', e => { e.preventDefault(); pressAction(); });
window.addEventListener('pointerup', releaseAction);

function update(dt) {
  game.time += dt;
  game.nightClock += dt;
  game.tide = tideLevelAt(game.nightClock);
  if (game.messageTimer > 0) game.messageTimer -= dt;
  if (game.fishLeap > 0) game.fishLeap = Math.max(0, game.fishLeap - dt * 0.55);

  if (game.mode === 'charging') {
    game.power += game.powerDir * dt * 95;
    if (game.power >= 100) { game.power = 100; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.mode === 'flying') {
    const b = game.bobber;
    b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= waterYAt(b.x)) {
      b.y = waterYAt(b.x); game.mode = 'waiting'; scheduleBite();
      SoundBox.splash();
    }
  } else if (game.mode === 'waiting') {
    game.bobber.y = waterYAt(game.bobber.x) + Math.sin(game.time * 2.4) * 3;
    game.biteTimer -= dt;
    if (game.biteTimer <= 0) {
      game.mode = 'bite'; game.biteWindow = 0.85;
      SoundBox.bite();
    }
  } else if (game.mode === 'bite') {
    game.bobber.y = waterYAt(game.bobber.x) + 16;   // dragged under!
    game.biteWindow -= dt;
    if (game.biteWindow <= 0) {
      game.message = 'It spat the hook. Watch the bobber…';
      game.messageTimer = 2.4; game.mode = 'ready';
    }
  } else if (game.mode === 'fight') {
    const fish = game.hooked.fish;
    game.surgeTimer -= dt;
    if (game.surgeTimer <= 0) {
      game.surging = !game.surging;
      game.surgeTimer = game.surging ? 0.8 + Math.random() * 0.9
                                     : 1.2 + Math.random() * 1.8;
    }
    const surgePull = game.surging ? fish.strength * 26 : fish.strength * 6;
    if (game.holding) {
      game.distance -= dt * (4.6 - fish.strength * 0.9);
      game.tension += dt * (30 + surgePull);
      if (Math.random() < dt * 9) SoundBox.reelTick();
    } else {
      game.distance += dt * (game.surging ? 2.6 : 0.5);
      game.tension -= dt * 46;
    }
    game.tension += dt * (game.surging && !game.holding ? 7 : 0);
    game.tension = Math.max(4, Math.min(112, game.tension));
    if (game.tension > 78) {
      game.redTime += dt;
      if (game.redTime > 0.75 || game.tension >= 112) snapTheLine();
    } else game.redTime = Math.max(0, game.redTime - dt * 2);
    if (game.mode === 'fight' && game.distance <= 0) landTheCatch();
  } else if (game.mode === 'caught' || game.mode === 'snapped') {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) { game.mode = 'ready'; game.lastCatch = null; }
  }
}

function rodBendForMode() {
  if (game.mode === 'fight') return 0.45 + game.tension / 180;
  if (game.mode === 'caught') return 0.55;
  if (game.mode === 'charging') return 0.1 + game.power / 320;
  if (game.mode === 'bite') return 0.6;
  return 0.16 + Math.sin(game.time * 1.6) * 0.03;
}

function drawLineAndBobber(a) {
  ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = 2;
  if (game.mode === 'flying' || game.mode === 'waiting' || game.mode === 'bite') {
    ctx.beginPath(); ctx.moveTo(a.tip.x, a.tip.y);
    const sag = game.mode === 'flying' ? 26 : 60;
    ctx.quadraticCurveTo((a.tip.x + game.bobber.x) / 2,
                         Math.max(a.tip.y, game.bobber.y) + sag,
                         game.bobber.x, game.bobber.y);
    ctx.stroke();
    // Red-and-white bobber.
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(game.bobber.x, game.bobber.y - 4, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(game.bobber.x, game.bobber.y - 4, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#20303e'; ctx.fillRect(game.bobber.x - 1.5, game.bobber.y - 24, 3, 12);
    if (game.mode === 'waiting') drawSplash(ctx, game.bobber.x, waterYAt(game.bobber.x), 0.55, game.time);
    if (game.mode === 'bite') {
      drawSplash(ctx, game.bobber.x, waterYAt(game.bobber.x), 1.5, game.time);
      ctx.fillStyle = '#ffd970'; ctx.font = 'bold 64px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('!', game.bobber.x, game.bobber.y - 66 + Math.sin(game.time * 16) * 5);
      ctx.font = 'bold 22px Georgia, serif'; ctx.fillStyle = '#ffffff';
      ctx.fillText('HOOK IT — SPACE / CLICK!', game.bobber.x, game.bobber.y - 104);
      ctx.textAlign = 'left';
    }
  }
}

function drawFightingFish(a) {
  const fish = game.hooked.fish;
  const fx = 500 + Math.min(400, game.distance * 17);
  const leap = Math.abs(Math.sin(game.time * 2.6));
  const fy = waterYAt(fx) - 26 - leap * (game.surging ? 120 : 62);
  ctx.strokeStyle = 'rgba(240,250,255,0.95)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(a.tip.x, a.tip.y);
  ctx.quadraticCurveTo((a.tip.x + fx) / 2, Math.min(a.tip.y, fy) + 46, fx + 40, fy - 8);
  ctx.stroke();
  drawFish(ctx, fish, fx, fy, 128 * fish.size, -0.5 + leap * 0.55, false);
  drawSplash(ctx, fx, waterYAt(fx), 1.25, game.time);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText((fish.legendary ? '★ ' : '') + fish.name + ' — ' +
               Math.max(0, game.distance).toFixed(0) + ' m of line out',
               Math.min(fx, 760), fy - 86);
  ctx.textAlign = 'left';
}

function drawCaughtFish(a) {
  const entry = game.lastCatch;
  const fish = FISH_CATALOG.find(f => f.name === entry.name) || FISH_CATALOG[0];
  const swing = Math.sin(game.time * 2.2) * 0.16;
  const fx = a.tip.x + 66, fy = a.tip.y + 150 + Math.sin(game.time * 2.2) * 7;
  ctx.strokeStyle = 'rgba(240,250,255,0.95)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(a.tip.x, a.tip.y); ctx.lineTo(fx + 30, fy - 26); ctx.stroke();
  drawFish(ctx, fish, fx, fy, 150 * fish.size, 0.5 + swing, false);
  // Sparkles around the prize.
  ctx.fillStyle = '#ffd970';
  for (let i = 0; i < 9; i++) {
    const ang = game.time * 1.7 + i * 0.7;
    const sx = fx + Math.cos(ang) * 105, sy = fy + Math.sin(ang) * 62;
    ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, 6.29); ctx.fill();
  }
}

function promptForMode() {
  switch (game.mode) {
    case 'ready':    return ['Hold SPACE / mouse to charge your cast',
                             'Bait 1/2/3 · S sells the day · moon turns every 3 fish'];
    case 'charging': return ['Release to cast!', 'Farther water holds heavier, rarer fish'];
    case 'flying':   return ['…and it lands with a plip', 'Watch the bobber'];
    case 'waiting':  return ['Waiting under the ' + MOON_PHASES[game.phaseIndex].name + '…',
                             'Do not press yet — that scares them off'];
    case 'bite':     return ['A BITE!', 'SPACE / CLICK now to hook it'];
    case 'fight':    return [game.surging ? 'It surges — RELEASE or the line snaps!'
                                          : 'HOLD to reel it in',
                             'Keep tension out of the red'];
    case 'caught':   return ['Into the ledger it goes', 'SPACE / click to cast again'];
    case 'snapped':  return ['The line snapped…', 'SPACE / click to cast again'];
    default:         return ['', ''];
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawSkyAndMoon(ctx, game.time, game.phaseIndex);
  drawWater(ctx, game.time, game.tide);
  drawDockAndLanterns(ctx, game.time);
  const bend = rodBendForMode();
  const lean = game.mode === 'fight' ? game.tension / 160 : game.mode === 'charging' ? -0.25 : 0;
  const a = drawAngler(ctx, game.time, bend, lean, game.mode === 'fight' && game.holding);
  drawLineAndBobber(a);
  if (game.mode === 'fight') drawFightingFish(a);
  if (game.mode === 'caught' && game.lastCatch) drawCaughtFish(a);
  if (game.mode === 'charging') drawPowerArc(ctx, game);
  if (game.mode === 'fight') drawTensionMeter(ctx, game);
  if (game.mode === 'caught') drawCatchBanner(ctx, game);
  const [main, sub] = promptForMode();
  if (game.mode !== 'fight') drawPrompt(ctx, main, sub);
  if (game.messageTimer > 0 && game.message) {
    ctx.fillStyle = 'rgba(4,20,34,0.88)';
    const w = Math.min(880, game.message.length * 10.4 + 44);
    roundedRect(ctx, (VIEW.sceneW - w) / 2, 196, w, 46, 10); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW.sceneW / 2, 220);
    ctx.textAlign = 'left';
  }
  drawHudStrip(ctx, game);
  drawLedgerPanel(ctx, game);
}

// Staging scenes for screenshots (and curious players): ?scene=catch|cast|ledger|legendary
function stageScene(name) {
  const seedCatch = (fishName, kg) => {
    const fish = FISH_CATALOG.find(f => f.name === fishName);
    const coins = coinsForCatch(fish, kg);
    const entry = { name: fish.name, kg, coins, color: fish.color, legendary: !!fish.legendary };
    game.log.push(entry); game.speciesSeen.add(fish.name); game.dayWorth += coins;
    if (!game.bestCatch || kg > game.bestCatch.kg) game.bestCatch = entry;
    return entry;
  };
  if (name === 'catch' || name === 'legendary') {
    game.phaseIndex = name === 'legendary' ? 4 : 3;
    seedCatch('Lantern Sprat', 0.42); seedCatch('Copper Bream', 1.38);
    seedCatch('Moonmilk Herring', 0.86); seedCatch('Amber Jack', 3.12);
    const hero = name === 'legendary' ? 'The Moon Itself (a fish)' : 'Starfall Trout';
    const entry = seedCatch(hero, name === 'legendary' ? 15.4 : 1.94);
    game.lastCatch = entry; game.mode = 'caught'; game.bannerTimer = 999;
    game.wallet = 132; game.tension = 68;
  } else if (name === 'cast') {
    game.phaseIndex = 2; game.mode = 'charging'; game.power = 74;
    seedCatch('Teal Gudgeon', 0.61); seedCatch('Brine Perch', 1.05);
    game.wallet = 48;
  } else if (name === 'ledger') {
    game.phaseIndex = 5; game.mode = 'waiting';
    game.bobber.x = 806; game.bobber.y = waterYAt(806); game.biteTimer = 999;
    seedCatch('Dockside Minnow', 0.3); seedCatch('Kelpback Cod', 2.9);
    seedCatch('Scarlet Snapper', 3.7); seedCatch('Storm Mackerel', 4.4);
    seedCatch('Golden Koi of the Pier', 2.2); seedCatch('Ink Squid', 1.8);
    seedCatch('Velvet Eel', 2.1); seedCatch('Ghost Ray', 4.9);
    game.wallet = 264;
    game.message = 'Eight fish in the bucket — press S to sell the day.';
    game.messageTimer = 999;
  } else if (name === 'fight') {
    game.phaseIndex = 4; game.mode = 'fight';
    const fish = FISH_CATALOG.find(f => f.name === 'Scarlet Snapper');
    game.hooked = { fish, kg: 3.4, coins: coinsForCatch(fish, 3.4) };
    game.distance = 11; game.tension = 63; game.surging = true; game.holding = true;
    seedCatch('Lantern Sprat', 0.5); seedCatch('Copper Bream', 1.6);
    seedCatch('Amber Jack', 2.8);
    game.wallet = 96;
  }
  game.tide = tideLevelAt(game.nightClock);
}

const sceneParam = new URLSearchParams(location.search).get('scene');
if (sceneParam) stageScene(sceneParam);

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
