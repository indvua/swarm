// Thermal Printer Incident Receipt population + Canvas PNG exporter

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

export function populateReceiptDOM(summary) {
  const ticketNum = String(Math.floor(1000 + Math.random() * 8999));
  const today = new Date();
  const dateStr = `1998-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  document.getElementById('rec-date').textContent = dateStr;
  document.getElementById('rec-ticket').textContent = `#${ticketNum}-VIRUS`;
  document.getElementById('rec-time').textContent = formatDuration(summary.elapsedSec);
  document.getElementById('rec-peak').textContent = String(summary.peakAgents);
  document.getElementById('rec-fired').textContent = String(summary.agentsFired);
  document.getElementById('rec-rolls').textContent = String(summary.floorRolls);
  document.getElementById('rec-burn').textContent = formatMoney(summary.totalBurn);

  return { ...summary, dateStr, ticket: `#${ticketNum}-VIRUS` };
}

export function renderReceiptCanvas(data) {
  const W = 600;
  const H = 860;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Win98 teal background mat so posted screenshots look iconic on X / Discord
  ctx.fillStyle = '#008080';
  ctx.fillRect(0, 0, W, H);

  const rx = 70;
  const ry = 36;
  const rw = W - 140;
  const rh = H - 72;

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

  const left = rx + 34;
  const right = rx + rw - 34;
  const center = W / 2;
  let y = ry + 64;

  // Header
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "Courier New", Courier, monospace';
  ctx.fillText('SWARM.EXE INC.', center, y);
  y += 28;
  ctx.font = 'bold 14px "Courier New", Courier, monospace';
  ctx.fillStyle = '#444444';
  ctx.fillText('AI ORCHESTRATION DISASTER RECEIPT', center, y);
  y += 26;

  const drawRule = (char = '=') => {
    ctx.textAlign = 'center';
    ctx.font = '15px "Courier New", Courier, monospace';
    ctx.fillStyle = '#555555';
    ctx.fillText(char.repeat(36), center, y);
    y += 28;
  };

  const drawRow = (label, value, bold = false, size = 18) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px "Courier New", Courier, monospace`;
    ctx.fillStyle = '#111111';
    ctx.textAlign = 'left';
    ctx.fillText(label, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, right, y);
    y += size + 16;
  };

  drawRule('=');
  drawRow('DATE:', data.dateStr);
  drawRow('TICKET:', data.ticket);
  drawRow('RUN TIME:', formatDuration(data.elapsedSec));
  drawRule('-');

  drawRow('PEAK AGENTS:', String(data.peakAgents));
  drawRow('AGENTS FIRED:', String(data.agentsFired));
  drawRow('FILES DELETED:', '48,291');
  drawRow('FLOOR ROLLS:', String(data.floorRolls));
  drawRow('UE5.9 FEATURES:', '0 (12 FPS)');
  drawRule('-');

  drawRow('45m Secret Tic-Tac-Toe', '$412.00', false, 15);
  drawRow('Tibo Emergency Reset', '$0.00', false, 15);
  drawRow('Snow Shader Hallucination', 'INCL.', false, 15);
  y += 4;
  drawRule('=');

  drawRow('TOTAL BURNED', formatMoney(data.totalBurn), true, 24);
  y += 18;

  // Rubber stamp: BASICALLY A VIRUS
  ctx.save();
  ctx.translate(center, y + 26);
  ctx.rotate(-0.045);
  ctx.strokeStyle = '#cc0000';
  ctx.lineWidth = 5;
  ctx.strokeRect(-165, -28, 330, 56);
  ctx.fillStyle = '#cc0000';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Courier New", Courier, monospace';
  ctx.fillText('BASICALLY A VIRUS', 0, 9);
  ctx.restore();
  y += 96;

  // Crisp barcode
  const bxStart = center - 140;
  let bx = bxStart;
  let seed = 42;
  ctx.fillStyle = '#111111';
  while (bx < bxStart + 280) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const barW = 2 + (seed % 5);
    const gapW = 2 + ((seed >> 4) % 4);
    ctx.fillRect(bx, y, barW, 56);
    bx += barW + gapW;
  }
  y += 82;

  ctx.fillStyle = '#333333';
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Courier New", Courier, monospace';
  ctx.fillText('THANK YOU FOR SENDING EVERYONE TO WAR', center, y);
  y += 22;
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
