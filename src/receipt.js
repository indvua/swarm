// Thermal Printer Incident Receipt population + Rank system + Canvas PNG exporter

export function formatMoney(amount) {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function computeRank({ megaSwarmTriggered, totalBurn, elapsedSec, peakAgents }) {
  if (megaSwarmTriggered || (totalBurn > 8215 && elapsedSec < 90)) {
    return {
      label: 'GENERATIONAL PROMPTER',
      color: '#b87600',
      fill: '#fff3c4',
    };
  }
  if (peakAgents >= 128) {
    return {
      label: 'CERTIFIED VIBE ARCHITECT',
      color: '#000080',
      fill: '#e6eeff',
    };
  }
  return {
    label: 'INTERNSHIP TERMINATED',
    color: '#cc0000',
    fill: '#ffe6e6',
  };
}

export function populateReceiptDOM(summary) {
  const ticketNum = String(Math.floor(1000 + Math.random() * 8999));
  const today = new Date();
  const dateStr = `1998-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const rank = computeRank(summary);
  const peakTempStr = `${Math.round(summary.peakCpuTemp)}°C`;
  const megaStr = summary.megaSwarmTriggered ? 'YES' : 'NO';

  document.getElementById('rec-date').textContent = dateStr;
  document.getElementById('rec-ticket').textContent = `#${ticketNum}-VIRUS`;
  document.getElementById('rec-time').textContent = formatDuration(summary.elapsedSec);
  document.getElementById('rec-peak').textContent = String(summary.peakAgents);
  document.getElementById('rec-fired').textContent = String(summary.agentsFired);
  document.getElementById('rec-models-fired').textContent = String(summary.modelsFired);
  document.getElementById('rec-peak-temp').textContent = peakTempStr;
  document.getElementById('rec-mega').textContent = megaStr;
  document.getElementById('rec-rolls').textContent = String(summary.floorRolls);
  document.getElementById('rec-burn').textContent = formatMoney(summary.totalBurn);

  const rankEl = document.getElementById('rec-rank-stamp');
  if (rankEl) {
    rankEl.textContent = rank.label;
    rankEl.style.color = rank.color;
    rankEl.style.borderColor = rank.color;
    rankEl.style.backgroundColor = rank.fill;
  }

  const megaBadge = document.getElementById('rec-mega-badge');
  if (megaBadge) {
    megaBadge.classList.toggle('hidden', !summary.megaSwarmTriggered);
  }

  return { ...summary, rank, dateStr, ticket: `#${ticketNum}-VIRUS` };
}

export function renderReceiptCanvas(data) {
  const rank = data.rank || computeRank(data);
  const W = 600;
  const H = data.megaSwarmTriggered ? 1040 : 990;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Win98 teal background mat so screenshots pop on X / Discord
  ctx.fillStyle = '#008080';
  ctx.fillRect(0, 0, W, H);

  const rx = 56;
  const ry = 32;
  const rw = W - 112;
  const rh = H - 64;

  // Hard pixel drop shadow (no blur)
  ctx.fillStyle = '#004040';
  ctx.fillRect(rx + 8, ry + 8, rw, rh);

  // Serrated thermal paper body
  const toothW = 16;
  const toothH = 12;
  ctx.fillStyle = '#fafaf2';
  ctx.beginPath();
  ctx.moveTo(rx, ry + toothH);
  for (let x = rx; x < rx + rw; x += toothW) {
    ctx.lineTo(x + toothW / 2, ry);
    ctx.lineTo(Math.min(rx + rw, x + toothW), ry + toothH);
  }
  ctx.lineTo(rx + rw, ry + rh - toothH);
  for (let x = rx + rw; x > rx; x -= toothW) {
    ctx.lineTo(x - toothW / 2, ry + rh);
    ctx.lineTo(Math.max(rx, x - toothW), ry + rh - toothH);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#c8c8be';
  ctx.lineWidth = 2;
  ctx.stroke();

  const left = rx + 32;
  const right = rx + rw - 32;
  const center = W / 2;
  let y = ry + 62;

  // Header
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "Courier New", Courier, monospace';
  ctx.fillText('SWARM.EXE INC.', center, y);
  y += 26;
  ctx.font = 'bold 14px "Courier New", Courier, monospace';
  ctx.fillStyle = '#444444';
  ctx.fillText('AI ORCHESTRATION DISASTER RECEIPT', center, y);
  y += 26;

  const drawRule = (char = '=') => {
    ctx.textAlign = 'center';
    ctx.font = '15px "Courier New", Courier, monospace';
    ctx.fillStyle = '#555555';
    ctx.fillText(char.repeat(40), center, y);
    y += 26;
  };

  const drawRow = (label, value, bold = false, size = 17, color = '#111111') => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px "Courier New", Courier, monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(label, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, right, y);
    y += size + 14;
  };

  drawRule('=');
  drawRow('DATE:', data.dateStr);
  drawRow('TICKET:', data.ticket);
  drawRow('RUN TIME:', formatDuration(data.elapsedSec));
  drawRule('-');

  drawRow('PEAK AGENTS:', String(data.peakAgents));
  drawRow('AGENTS FIRED:', String(data.agentsFired));
  drawRow('MODELS FIRED:', String(data.modelsFired));
  drawRow('PEAK CPU TEMP:', `${Math.round(data.peakCpuTemp)}°C`, false, 17, data.peakCpuTemp >= 100 ? '#cc0000' : '#111111');
  drawRow('MEGA SWARM:', data.megaSwarmTriggered ? 'YES' : 'NO', data.megaSwarmTriggered, 17, data.megaSwarmTriggered ? '#b87600' : '#111111');
  drawRow('FLOOR ROLLS:', String(data.floorRolls));
  drawRow('FILES DELETED:', '48,291');
  drawRow('UE5.9 FEATURES:', '0 (12 FPS)');
  drawRule('-');

  drawRow('45m Secret Tic-Tac-Toe', '$412.00', false, 15);
  drawRow('Tibo Emergency Reset', '$0.00', false, 15);
  drawRow('Snow Shader Hallucination', 'INCL.', false, 15);
  if (data.megaSwarmTriggered) {
    drawRow('ARTIFACT_OUTPUT.BMP (10/10)', '$2,400.00', false, 15, '#b87600');
  }
  y += 2;
  drawRule('=');

  drawRow('TOTAL BURNED', formatMoney(data.totalBurn), true, 24);
  y += 14;

  // Bold angled rubber-stamp rank
  ctx.save();
  ctx.translate(center, y + 32);
  ctx.rotate(-0.055);
  const stampW = 408;
  const stampH = 62;
  ctx.fillStyle = rank.fill;
  ctx.fillRect(-stampW / 2, -stampH / 2, stampW, stampH);
  ctx.strokeStyle = rank.color;
  ctx.lineWidth = 5;
  ctx.strokeRect(-stampW / 2, -stampH / 2, stampW, stampH);
  ctx.lineWidth = 2;
  ctx.strokeRect(-stampW / 2 + 6, -stampH / 2 + 6, stampW - 12, stampH - 12);
  ctx.fillStyle = rank.color;
  ctx.textAlign = 'center';
  const fontSize = rank.label.length > 22 ? 22 : 25;
  ctx.font = `bold ${fontSize}px "Courier New", Courier, monospace`;
  ctx.fillText(rank.label, 0, 8);
  ctx.restore();
  y += 90;

  // Secondary verdict line
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cc0000';
  ctx.font = 'bold 17px "Courier New", Courier, monospace';
  ctx.fillText('VERDICT: "BASICALLY A VIRUS"', center, y);
  y += 26;

  if (data.megaSwarmTriggered) {
    ctx.fillStyle = '#000080';
    ctx.font = 'bold 13px "Courier New", Courier, monospace';
    ctx.fillText('[★ 1024 MEGA SWARM SURVIVOR ★]', center, y);
    y += 22;
  }

  // Crisp barcode
  const bxStart = center - 150;
  let bx = bxStart;
  let seed = 42;
  ctx.fillStyle = '#111111';
  while (bx < bxStart + 300) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const barW = 2 + (seed % 5);
    const gapW = 2 + ((seed >> 4) % 4);
    ctx.fillRect(bx, y, barW, 50);
    bx += barW + gapW;
  }
  y += 74;

  ctx.fillStyle = '#333333';
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Courier New", Courier, monospace';
  ctx.fillText('THANK YOU FOR SENDING EVERYONE TO WAR', center, y);
  y += 20;
  ctx.font = '12px "Courier New", Courier, monospace';
  ctx.fillStyle = '#666666';
  ctx.fillText('SWARM.EXE • WINDOWS 98 PARODY EDITION', center, y);

  return canvas;
}

export function downloadReceiptPNG(data) {
  const canvas = renderReceiptCanvas(data);
  const slug = formatMoney(data.totalBurn).replace(/[^0-9]/g, '');
  const filename = `swarm-exe-receipt-${slug}.png`;

  return new Promise((resolve) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          fallbackDataUrl();
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        resolve(filename);
      }, 'image/png');
    } else {
      fallbackDataUrl();
    }

    function fallbackDataUrl() {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      resolve(filename);
    }
  });
}
