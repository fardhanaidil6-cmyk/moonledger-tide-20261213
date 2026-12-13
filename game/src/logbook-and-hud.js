// The moon-ledger: HUD strip, logbook/shop panel, meters and banners.
// This is where the day is counted — every catch, its weight, its worth.
'use strict';

const BAITS = [
  { name: 'Worm',      key: '1', blurb: 'steady small fish' },
  { name: 'Shrimp',    key: '2', blurb: 'heavier fish' },
  { name: 'Glow lure', key: '3', blurb: 'rare + legendary' },
];

function drawHudStrip(ctx, game) {
  ctx.fillStyle = 'rgba(4,20,34,0.82)';
  ctx.fillRect(0, 0, VIEW.sceneW, 58);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(0, 58, VIEW.sceneW, 3);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6efcf';
  ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('MOONLEDGER TIDE', 18, 30);
  const phase = MOON_PHASES[game.phaseIndex];
  // Mini moon icon for the current phase.
  ctx.fillStyle = '#f6efcf';
  ctx.beginPath(); ctx.arc(352, 29, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(4,20,34,0.92)';
  ctx.beginPath();
  ctx.ellipse(352 - phase.lit * 27 * (game.phaseIndex <= 4 ? 1 : -1), 29, 14, 15, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#dff3ff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(phase.name, 376, 21);
  ctx.fillStyle = '#8fd8d2'; ctx.font = '16px Georgia, serif';
  ctx.fillText(tideName(game.tide) + ' · ' + phase.note, 376, 43);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd970'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('◉ ' + game.wallet + ' coins', VIEW.sceneW - 18, 21);
  ctx.fillStyle = '#dff3ff'; ctx.font = '17px Georgia, serif';
  ctx.fillText('species ' + game.speciesSeen.size + '/24 · caught ' + game.log.length,
               VIEW.sceneW - 18, 44);
  ctx.textAlign = 'left';
}

function drawLedgerPanel(ctx, game) {
  const x = VIEW.sceneW, w = VIEW.w - VIEW.sceneW;
  const g = ctx.createLinearGradient(x, 0, VIEW.w, 0);
  g.addColorStop(0, '#0a2e3e'); g.addColorStop(1, '#071f30');
  ctx.fillStyle = g; ctx.fillRect(x, 0, w, VIEW.h);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(x, 0, 4, VIEW.h);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('☾ MOON LEDGER', x + 22, 34);
  ctx.fillStyle = '#8fd8d2'; ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('every fish, weighed & priced', x + 22, 60);
  // Tonight's entries, newest first.
  let y = 92;
  const rows = game.log.slice(-8).reverse();
  if (!rows.length) {
    ctx.fillStyle = '#b9d6de'; ctx.font = '16px Georgia, serif';
    ctx.fillText('No fish yet tonight.', x + 22, y + 10);
    ctx.fillText('The moon is patient. Cast!', x + 22, y + 34);
  }
  for (const entry of rows) {
    ctx.fillStyle = entry.legendary ? 'rgba(232,182,76,0.22)' : 'rgba(255,255,255,0.06)';
    roundedRect(ctx, x + 14, y, w - 28, 40, 7); ctx.fill();
    ctx.fillStyle = entry.color;
    ctx.beginPath(); ctx.ellipse(x + 40, y + 20, 15, 7, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 26, y + 20); ctx.lineTo(x + 16, y + 12);
    ctx.lineTo(x + 16, y + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = entry.legendary ? '#ffd970' : '#eaf6f8';
    ctx.font = 'bold 15.5px Georgia, serif';
    const label = entry.name.length > 24 ? entry.name.slice(0, 23) + '…' : entry.name;
    ctx.fillText(label, x + 64, y + 14);
    ctx.fillStyle = '#9fc6cf'; ctx.font = '14px Georgia, serif';
    ctx.fillText(entry.kg.toFixed(2) + ' kg', x + 64, y + 31);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd970'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('+' + entry.coins + '◉', x + w - 24, y + 20);
    ctx.textAlign = 'left';
    y += 46;
  }
  // What the day was worth, and the lantern-stall shop line.
  const boxY = 478;
  ctx.fillStyle = 'rgba(232,182,76,0.14)';
  roundedRect(ctx, x + 14, boxY, w - 28, 104, 9); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText("DAY'S WORTH", x + 28, boxY + 24);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd970'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(game.dayWorth + ' ◉', x + w - 28, boxY + 26);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b9d6de'; ctx.font = '15px Georgia, serif';
  ctx.fillText(game.log.length + ' fish in the bucket · wallet ' + game.wallet + '◉',
               x + 28, boxY + 54);
  const best = game.bestCatch;
  ctx.fillText(best ? 'best: ' + best.name + ' ' + best.kg.toFixed(1) + 'kg' : 'best: —',
               x + 28, boxY + 76);
  ctx.fillStyle = game.dayWorth > 0 ? '#8ff0c8' : '#7d99a3';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(game.dayWorth > 0 ? 'Press S — sell at the lantern stall' : 'Sell at the lantern stall (S)',
               x + 28, boxY + 94);
  // Species collection: 24 pips, gold for legendaries found.
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('SPECIES ' + game.speciesSeen.size + ' / 24', x + 22, 606);
  FISH_CATALOG.forEach((fish, i) => {
    const px = x + 26 + (i % 12) * 24, py = 632 + Math.floor(i / 12) * 26;
    const seen = game.speciesSeen.has(fish.name);
    ctx.fillStyle = seen ? (fish.legendary ? '#ffd970' : '#3fd0c0') : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(px, py, 9, 4.5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 8, py); ctx.lineTo(px - 14, py - 5);
    ctx.lineTo(px - 14, py + 5); ctx.closePath(); ctx.fill();
  });
  // Bait choice.
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('BAIT', x + 22, 692);
  BAITS.forEach((bait, i) => {
    const bx = x + 74 + i * 80;
    ctx.fillStyle = game.bait === i ? '#e8b64c' : 'rgba(255,255,255,0.1)';
    roundedRect(ctx, bx, 678, 74, 30, 7); ctx.fill();
    ctx.fillStyle = game.bait === i ? '#23180a' : '#dff3ff';
    ctx.font = 'bold 13.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(bait.key + ' ' + bait.name, bx + 37, 694);
    ctx.textAlign = 'left';
  });
}

function drawTensionMeter(ctx, game) {
  const w = 520, x = (VIEW.sceneW - w) / 2, y = 648;
  ctx.fillStyle = 'rgba(4,20,34,0.85)';
  roundedRect(ctx, x - 16, y - 34, w + 32, 66, 12); ctx.fill();
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.surging ? 'IT RUNS!  ease off…' : 'LINE TENSION — hold to reel, release to ease',
               VIEW.sceneW / 2, y - 16);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3fd08a'); grad.addColorStop(0.55, '#ffd970');
  grad.addColorStop(0.78, '#ff9a3c'); grad.addColorStop(1, '#ff4747');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundedRect(ctx, x, y, w, 20, 9); ctx.fill();
  ctx.fillStyle = grad;
  roundedRect(ctx, x, y, Math.max(18, w * game.tension / 100), 20, 9); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * 0.78, y - 4, 3, 28); // the red line
  ctx.textAlign = 'left';
}

function drawPowerArc(ctx, game) {
  const cx = 470, cy = 470, r = 92;
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy - r);
  grad.addColorStop(0, '#3fd0c0'); grad.addColorStop(0.7, '#ffd970'); grad.addColorStop(1, '#ff6b4a');
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.95, Math.PI * (0.95 + game.power / 100));
  ctx.stroke();
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CAST POWER ' + Math.round(game.power) + '%', cx, cy + 34);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#b9d6de';
  ctx.fillText('release to cast — farther water, bigger fish', cx, cy + 58);
  ctx.textAlign = 'left';
}

function drawCatchBanner(ctx, game) {
  const c = game.lastCatch; if (!c) return;
  const w = 560, x = (VIEW.sceneW - w) / 2, y = 84;
  ctx.fillStyle = c.legendary ? 'rgba(74,52,8,0.92)' : 'rgba(4,32,44,0.92)';
  roundedRect(ctx, x, y, w, 96, 14); ctx.fill();
  ctx.strokeStyle = c.legendary ? '#ffd970' : '#3fd0c0'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = c.legendary ? '#ffd970' : '#8ff0c8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(c.legendary ? '★ LEGENDARY CATCH ★' : 'CAUGHT!', VIEW.sceneW / 2, y + 24);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText(c.name, VIEW.sceneW / 2, y + 56);
  ctx.fillStyle = '#ffd970'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(c.kg.toFixed(2) + ' kg   ·   +' + c.coins + ' coins   ·   entered in the ledger',
               VIEW.sceneW / 2, y + 82);
  ctx.textAlign = 'left';
}

function drawPrompt(ctx, text, sub) {
  ctx.fillStyle = 'rgba(4,20,34,0.8)';
  const w = Math.max(430, text.length * 12.5);
  roundedRect(ctx, 18, VIEW.h - 76, w, 60, 10); ctx.fill();
  ctx.fillStyle = '#f6efcf'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(text, 36, VIEW.h - 52);
  ctx.fillStyle = '#9fc6cf'; ctx.font = '15.5px Georgia, serif';
  ctx.fillText(sub, 36, VIEW.h - 28);
}
