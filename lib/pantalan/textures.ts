import * as THREE from "three";

function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d") };
}

function finalizeColorTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// 1. Philippine Narra / Acacia Hardwood Plinth Texture
export function createNarraWoodTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(1024, 1024);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, "#38180c");
  grad.addColorStop(0.5, "#4a2111");
  grad.addColorStop(1, "#32140a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 900; i++) {
    const y = (i * 17.3) % 1024;
    const h = 1.5 + ((i * 7) % 4);
    ctx.fillStyle = i % 2 === 0 ? "rgba(24, 8, 3, 0.35)" : "rgba(102, 45, 22, 0.25)";
    ctx.fillRect(0, y, 1024, h);
  }

  ctx.strokeStyle = "rgba(22, 7, 3, 0.28)";
  ctx.lineWidth = 1.8;
  for (let j = 0; j < 55; j++) {
    ctx.beginPath();
    const cy = j * 19;
    ctx.moveTo(0, cy);
    for (let x = 0; x <= 1024; x += 32) {
      const wobble = Math.sin(x * 0.015 + j * 0.4) * 12 + Math.sin(x * 0.038) * 4;
      ctx.lineTo(x, cy + wobble);
    }
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, true);
}

// 2. Weathered Timber Boardwalk Planks with grain, knots & nail studs
export function createPierPlanksTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(1024, 1024);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#5c4028";
  ctx.fillRect(0, 0, 1024, 1024);

  const plankHeight = 64;
  for (let y = 0; y < 1024; y += plankHeight) {
    const idx = y / plankHeight;
    const tone = 35 + ((idx * 17) % 24);
    ctx.fillStyle = `rgb(${Math.round(tone * 1.55)}, ${Math.round(tone * 1.08)}, ${Math.round(tone * 0.76)})`;
    ctx.fillRect(0, y + 2, 1024, plankHeight - 4);

    ctx.fillStyle = "rgba(20, 12, 6, 0.22)";
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(0, y + 8 + g * 8, 1024, 1.5);
    }

    // Salt bleaching near plank joints
    ctx.fillStyle = "rgba(225, 215, 198, 0.09)";
    ctx.fillRect(0, y + 3, 1024, 3);
    ctx.fillStyle = "#1a1109";
    ctx.fillRect(0, y, 1024, 3);

    // Iron bolt studs
    ctx.fillStyle = "#1a1614";
    [48, 112, 912, 976].forEach((nx) => {
      ctx.beginPath();
      ctx.arc(nx, y + plankHeight * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  return finalizeColorTexture(canvas, true);
}

// 3. Spanish-Colonial Whitewashed Coral Stone Texture
export function createCoralStoneTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#ded8ce";
  ctx.fillRect(0, 0, 512, 512);

  const rowHeight = 42;
  for (let r = 0; r < 512; r += rowHeight) {
    const rowIdx = Math.floor(r / rowHeight);
    const offset = rowIdx % 2 === 0 ? 0 : 36;
    for (let c = -offset; c < 512; c += 72) {
      const seed = ((rowIdx * 31 + c * 13) & 0xff) % 18;
      ctx.fillStyle = `rgb(${230 + seed}, ${222 + seed}, ${210 + seed})`;
      ctx.fillRect(c + 2, r + 2, 68, rowHeight - 4);

      if (seed > 9) {
        ctx.fillStyle = "rgba(92, 78, 62, 0.16)";
        ctx.fillRect(c + 6, r + 6, 28, rowHeight - 12);
      }
      // Coral pitting speckles
      ctx.fillStyle = "rgba(70, 62, 50, 0.12)";
      ctx.fillRect(c + 12 + (seed % 20), r + 10 + (seed % 14), 3, 3);
      ctx.fillRect(c + 34 + (seed % 15), r + 20 + (seed % 10), 2.5, 2.5);
    }

    ctx.fillStyle = "#948c80";
    ctx.fillRect(0, r, 512, 2.5);
  }

  // Subtle green tropical moss dampness near base
  const mossGrad = ctx.createLinearGradient(0, 390, 0, 512);
  mossGrad.addColorStop(0, "rgba(34, 72, 40, 0)");
  mossGrad.addColorStop(1, "rgba(34, 72, 40, 0.35)");
  ctx.fillStyle = mossGrad;
  ctx.fillRect(0, 390, 512, 122);

  return finalizeColorTexture(canvas, true);
}

// 4. Authentic Hand-Painted Pinoy Jeepney Livery & Route Signage (1024x512)
export function createJeepneyLiveryTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(1024, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, "#cbd5e1");
  grad.addColorStop(0.2, "#f8fafc");
  grad.addColorStop(0.4, "#94a3b8");
  grad.addColorStop(0.6, "#e2e8f0");
  grad.addColorStop(0.8, "#64748b");
  grad.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(0, (i * 2.84) % 512, 1024, 1.2);
  }

  const stripeLayers = [
    { y: 70, h: 44, color: "#b91c1c" },
    { y: 118, h: 36, color: "#f59e0b" },
    { y: 158, h: 40, color: "#1d4ed8" },
    { y: 202, h: 28, color: "#06b6d4" },
    { y: 234, h: 20, color: "#ec4899" },
  ];

  stripeLayers.forEach((s) => {
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(0, s.y);
    ctx.bezierCurveTo(340, s.y + 40, 680, s.y - 30, 1024, s.y + 24);
    ctx.lineTo(1024, s.y + s.h + 24);
    ctx.bezierCurveTo(680, s.y + s.h - 30, 340, s.y + s.h + 40, 0, s.y + s.h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  // 8-Ray Philippine Sun Medallion
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(512, 170, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(120, 300, 784, 95);
  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 4;
  ctx.strokeRect(120, 300, 784, 95);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PANTALAN • DOWNTOWN • PIER", 512, 355);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("★ VIA HIGHWAY - CENTRAL TERMINAL ★", 512, 382);

  ctx.fillStyle = "#facc15";
  ctx.font = "italic bold 28px serif";
  ctx.fillText("★ KING OF THE ROAD ★", 512, 50);

  ctx.fillStyle = "#dc2626";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("KATRINA & ANGELICA", 512, 435);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("“BARYA LANG PO SA UMAGA”", 512, 470);

  ctx.fillStyle = "#334155";
  for (let r = 0; r < 24; r++) {
    const rx = 40 + r * 42;
    ctx.beginPath();
    ctx.arc(rx, 290, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx, 405, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas);
}

// 4B. Authentic Balikbayan Cardboard Box Texture
export function createBalikbayanBoxTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#b48c58";
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = "rgba(0, 0, 0, 0.04)";
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(0, (i * 6.4) % 256, 256, 1.5);
  }

  ctx.fillStyle = "rgba(234, 179, 8, 0.8)";
  ctx.fillRect(0, 115, 256, 26);
  ctx.fillRect(115, 0, 26, 256);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(20, 20, 80, 50);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 9px sans-serif";
  ctx.fillText("FRAGILE", 26, 36);
  ctx.font = "7px sans-serif";
  ctx.fillText("MANILA, PH", 26, 48);

  for (let b = 0; b < 12; b++) {
    ctx.fillRect(26 + b * 5, 52, b % 2 === 0 ? 3 : 1.5, 12);
  }

  ctx.fillStyle = "#dc2626";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText("↑ UP ↑", 170, 48);

  ctx.fillStyle = "#1e3a8a";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("BALIKBAYAN", 25, 185);
  ctx.fillStyle = "#991b1b";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText("HANDLE WITH CARE", 25, 205);

  return finalizeColorTexture(canvas);
}

// 4C. Philippine Inter-Island Ro-Ro Ferry Livery & Cabin Windows Texture (1024x256)
export function createFerryTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(1024, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle horizontal hull plate welding seams
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  for (let y = 28; y < 256; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(0, 180, 1024, 76);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 168, 1024, 12);

  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(0, 236, 1024, 20);

  for (let w = 0; w < 28; w++) {
    const wx = 80 + w * 32;
    ctx.fillStyle = "#475569";
    ctx.fillRect(wx - 1, 74, 24, 42);

    const winGrad = ctx.createLinearGradient(wx, 75, wx, 115);
    winGrad.addColorStop(0, "#0284c7");
    winGrad.addColorStop(0.5, "#0369a1");
    winGrad.addColorStop(1, "#075985");
    ctx.fillStyle = winGrad;
    ctx.fillRect(wx, 75, 22, 40);

    ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
    ctx.beginPath();
    ctx.moveTo(wx, 75);
    ctx.lineTo(wx + 10, 75);
    ctx.lineTo(wx, 95);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("M/V PANTALAN EXPRESS", 90, 218);

  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("PORT OF CEBU • PH", 940, 218);

  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";
  ["6M", "4M", "2M"].forEach((mark, idx) => {
    ctx.fillText(mark, 40, 195 + idx * 18);
    ctx.fillText(mark, 980, 195 + idx * 18);
  });

  ctx.fillStyle = "#16a34a";
  ctx.fillRect(490, 80, 18, 36);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 8px sans-serif";
  ctx.fillText("EXIT", 499, 100);

  return finalizeColorTexture(canvas);
}

// 4D. Marine Reinforced Concrete Wharf with Weathering & Hazard Stripes (512x512)
export function createWharfConcreteTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#8a94a0";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4000; i++) {
    const nx = (i * 173.3) % 512;
    const ny = (i * 293.7) % 512;
    const tone = i % 2 === 0 ? 255 : 0;
    const alpha = ((i * 37) % 100) * 0.0011;
    ctx.fillStyle = `rgba(${tone}, ${tone}, ${tone}, ${alpha})`;
    ctx.fillRect(nx, ny, 2.5, 2.5);
  }

  ctx.strokeStyle = "rgba(30, 41, 59, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const stripeWidth = 28;
  for (let x = -50; x < 560; x += stripeWidth * 2) {
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeWidth, 0);
    ctx.lineTo(x + stripeWidth - 25, 45);
    ctx.lineTo(x - 25, 45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.moveTo(x + stripeWidth, 0);
    ctx.lineTo(x + stripeWidth * 2, 0);
    ctx.lineTo(x + stripeWidth * 2 - 25, 45);
    ctx.lineTo(x + stripeWidth - 25, 45);
    ctx.closePath();
    ctx.fill();
  }

  const algaeGrad = ctx.createLinearGradient(0, 380, 0, 512);
  algaeGrad.addColorStop(0, "rgba(22, 101, 52, 0)");
  algaeGrad.addColorStop(0.6, "rgba(22, 101, 52, 0.45)");
  algaeGrad.addColorStop(1, "rgba(20, 83, 45, 0.85)");
  ctx.fillStyle = algaeGrad;
  ctx.fillRect(0, 380, 512, 132);

  return finalizeColorTexture(canvas, true);
}

// 5. Realistic Cellular Voronoi Caustics over Palawan Fine Sand (512x512 Seamless)
export function createVoronoiCausticTexture(): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = createCanvas(size, size);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Deterministic toroidal Voronoi seeds (36 cells)
  const seeds: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 36; i++) {
    const sx = ((Math.sin(i * 12.9898 + 4.14) * 43758.5453) % 1 + 1) % 1;
    const sy = ((Math.sin(i * 78.233 + 1.73) * 29183.2913) % 1 + 1) % 1;
    seeds.push({ x: sx * size, y: sy * size });
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let d1 = 999999;
      let d2 = 999999;

      for (let s = 0; s < seeds.length; s++) {
        let dx = Math.abs(x - seeds[s].x);
        let dy = Math.abs(y - seeds[s].y);
        if (dx > size * 0.5) dx = size - dx;
        if (dy > size * 0.5) dy = size - dy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
        } else if (dist < d2) {
          d2 = dist;
        }
      }

      // Ridge along Voronoi cell boundaries (d2 - d1 near 0 -> bright caustic filament)
      const edgeDist = d2 - d1;
      const caustic = Math.pow(Math.max(0, 1 - edgeDist / 14), 2.4);

      // Subtle organic sand grain speckle
      const grain = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;
      const sandNoise = (grain - 0.5) * 14;

      const idx = (y * size + x) * 4;
      // Warm Palawan ivory sand + bright cyan-white caustic ribbons
      data[idx] = Math.min(255, Math.max(0, Math.round(236 + sandNoise + caustic * 45)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(226 + sandNoise + caustic * 55)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(205 + sandNoise + caustic * 65)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = finalizeColorTexture(canvas, true);
  tex.repeat.set(2.5, 1.8);
  return tex;
}

// 5B. Feathered V-Shaped Kelvin Foam Wake Texture (256x512 RGBA)
export function createFoamWakeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 256, 512);

  // V-wake arms diverging backward from boat stern (top = boat stern y=0, bottom = trailing y=512)
  const wakeGradL = ctx.createLinearGradient(128, 10, 24, 480);
  wakeGradL.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  wakeGradL.addColorStop(0.5, "rgba(224, 247, 250, 0.32)");
  wakeGradL.addColorStop(1, "rgba(224, 247, 250, 0)");

  ctx.strokeStyle = wakeGradL;
  ctx.lineCap = "round";

  for (let arm = -1; arm <= 1; arm += 2) {
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(128 + arm * 12, 16);
    ctx.quadraticCurveTo(128 + arm * 48, 220, 128 + arm * 112, 480);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128 + arm * 8, 28);
    ctx.quadraticCurveTo(128 + arm * 28, 220, 128 + arm * 72, 460);
    ctx.stroke();
  }

  // Central churning prop wash froth
  const propGrad = ctx.createLinearGradient(128, 0, 128, 440);
  propGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  propGrad.addColorStop(0.35, "rgba(240, 253, 255, 0.4)");
  propGrad.addColorStop(1, "rgba(240, 253, 255, 0)");
  ctx.fillStyle = propGrad;
  ctx.beginPath();
  ctx.moveTo(116, 0);
  ctx.lineTo(140, 0);
  ctx.lineTo(165, 440);
  ctx.lineTo(91, 440);
  ctx.closePath();
  ctx.fill();

  // Bubbly foam flecks
  for (let i = 0; i < 220; i++) {
    const t = (i * 0.618) % 1;
    const py = 12 + t * 440;
    const spread = 16 + t * 88;
    const px = 128 + (Math.sin(i * 19.7) * 0.5) * spread * 2;
    const alpha = (1 - t) * 0.55;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas);
}

// 5C. Authentic Layered Pawid (Nipa Thatch) Roof Texture (512x512)
export function createNipaThatchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#7c4a1d";
  ctx.fillRect(0, 0, 512, 512);

  // Overlapping horizontal nipa shingle rows
  const rows = 16;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    // Shadow under shingle lip
    ctx.fillStyle = "rgba(28, 14, 4, 0.55)";
    ctx.fillRect(0, y0 + rowH - 6, 512, 6);

    // Individual dry nipa leaf strips
    for (let x = 0; x < 512; x += 4) {
      const n = ((Math.sin(x * 0.37 + r * 2.3) + 1) * 0.5);
      const R = Math.round(115 + n * 62);
      const G = Math.round(78 + n * 48);
      const B = Math.round(36 + n * 24);
      ctx.fillStyle = `rgb(${R}, ${G}, ${B})`;
      const len = rowH - 2 + (n * 5);
      ctx.fillRect(x, y0, 3, len);
    }

    // Bamboo lath binding strip across shingle row
    ctx.fillStyle = "rgba(42, 24, 8, 0.45)";
    ctx.fillRect(0, y0 + 4, 512, 2.5);
  }

  return finalizeColorTexture(canvas, true);
}

// 5D. Woven Bamboo Sawali Wall Texture (512x512)
export function createSawaliWeaveTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#b58545";
  ctx.fillRect(0, 0, 512, 512);

  const step = 16;
  for (let y = -512; y < 1024; y += step) {
    for (let x = -512; x < 1024; x += step) {
      const parity = ((Math.floor(x / step) + Math.floor(y / step)) & 1) === 0;
      ctx.fillStyle = parity ? "#cfa15c" : "#8c602a";
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.strokeStyle = "rgba(38, 22, 6, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  // Natural aging gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "rgba(30, 18, 6, 0.25)");
  grad.addColorStop(0.5, "rgba(0, 0, 0, 0)");
  grad.addColorStop(1, "rgba(30, 18, 6, 0.35)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  return finalizeColorTexture(canvas, true);
}

// 5E. El Nido Weathered Limestone Karst Rock Texture (512x512)
export function createLimestoneTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, "#4b5563");
  baseGrad.addColorStop(0.55, "#374151");
  baseGrad.addColorStop(0.85, "#1f2937");
  baseGrad.addColorStop(1, "#143824"); // Dark intertidal moss/biofilm notch
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Vertical rain-wash dark mineral streaks characteristic of Palawan limestone
  for (let i = 0; i < 140; i++) {
    const x = (i * 19.7) % 512;
    const w = 2 + (i % 7);
    const alpha = 0.14 + ((i * 13) % 25) * 0.01;
    ctx.fillStyle = i % 3 === 0 ? `rgba(203, 213, 225, ${alpha * 0.45})` : `rgba(15, 23, 42, ${alpha})`;
    ctx.fillRect(x, 0, w, 512);
  }

  // Craggy horizontal strata cracks
  for (let y = 0; y < 512; y += 28) {
    ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 24) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y) * 5);
    }
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, true);
}

// 5F. Sea Turtle (Pawikan) Tortoiseshell Scute Pattern Texture (512x512)
export function createTurtleShellTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#3f2e1d";
  ctx.fillRect(0, 0, 512, 512);

  // Concentric scute tiles with amber/olive sunburst markings
  const rows = 5;
  const cols = 4;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5 + (r % 2 === 0 ? 0 : 0.18)) * cellW;
      const cy = (r + 0.5) * cellH;
      const rad = Math.min(cellW, cellH) * 0.44;

      const scuteGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      scuteGrad.addColorStop(0, "#d97706");
      scuteGrad.addColorStop(0.45, "#78350f");
      scuteGrad.addColorStop(0.85, "#3b2f1e");
      scuteGrad.addColorStop(1, "#1c1917");

      ctx.fillStyle = scuteGrad;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas);
}

// 6. Traditional Philippine Sailing Paraw Multi-Colored Layag Sail Texture (512x512)
export function createParawSailTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#fafaf9";
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = "rgba(0, 0, 0, 0.03)";
  for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 512, 1);
  for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 512);

  const bands = [
    { color: "#06b6d4", startY: 40, endY: 130 },
    { color: "#facc15", startY: 140, endY: 220 },
    { color: "#dc2626", startY: 230, endY: 340 },
    { color: "#1e40af", startY: 350, endY: 460 },
  ];

  bands.forEach((b) => {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, b.startY);
    ctx.bezierCurveTo(180, b.startY + 30, 340, b.startY - 20, 512, b.startY + 40);
    ctx.lineTo(512, b.endY + 40);
    ctx.bezierCurveTo(340, b.endY - 20, 180, b.endY + 30, 0, b.endY);
    ctx.closePath();
    ctx.fill();
  });

  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(256, 280, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#eab308";
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(angle) * 44, 280 + Math.sin(angle) * 44);
    ctx.lineTo(256 + Math.cos(angle) * 72, 280 + Math.sin(angle) * 72);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
  ctx.lineWidth = 2;
  [135, 225, 345].forEach((sy) => {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(512, sy + 40);
    ctx.stroke();
  });

  return finalizeColorTexture(canvas);
}

// 7. Engraved Satin Brass Plaque Texture (512x128)
export function createPlaqueTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 128);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, "#b48c28");
  grad.addColorStop(0.3, "#fef08a");
  grad.addColorStop(0.5, "#d4af37");
  grad.addColorStop(0.8, "#fef08a");
  grad.addColorStop(1, "#99731e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(0, (i * 2.13) % 128, 512, 1.2);
  }

  ctx.strokeStyle = "#5a4312";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.strokeStyle = "rgba(254, 240, 138, 0.8)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 492, 108);

  const rivets = [
    [16, 16],
    [496, 16],
    [16, 112],
    [496, 112],
  ];
  ctx.fillStyle = "#3a2b0c";
  rivets.forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = "center";
  ctx.font = "bold 20px 'Times New Roman', serif";
  ctx.fillStyle = "rgba(58, 43, 12, 0.4)";
  ctx.fillText("PHILIPPINE PANTALAN JELLY", 257, 51);
  ctx.fillStyle = "#2c2009";
  ctx.fillText("PHILIPPINE PANTALAN JELLY", 256, 50);

  ctx.font = "bold 25px 'Courier New', monospace";
  ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
  ctx.fillText("ENGINEERED BY DYLAN RAMOS", 257, 89);
  ctx.fillStyle = "#1e1505";
  ctx.fillText("ENGINEERED BY DYLAN RAMOS", 256, 88);

  return finalizeColorTexture(canvas);
}

// 8. Authentic Philippine Coconut Palm Ringed Bark Texture (512x512)
export function createPalmBarkTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#4a3c2c");
  grad.addColorStop(0.3, "#6b5844");
  grad.addColorStop(0.7, "#584735");
  grad.addColorStop(1, "#443526");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 19.3) % 512, 0, 1.5, 512);
  }
  ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 29.1) % 512, 0, 2.0, 512);
  }

  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = "rgba(18, 12, 6, 0.65)";
    ctx.fillRect(0, y, 512, 3.5);
    ctx.fillStyle = "rgba(180, 155, 125, 0.4)";
    ctx.fillRect(0, y + 3.5, 512, 2.5);

    for (let k = 0; k < 6; k++) {
      const kx = ((y * 7 + k * 89) % 498);
      ctx.fillStyle = "rgba(25, 18, 10, 0.5)";
      ctx.fillRect(kx, y - 2, 14, 7);
    }
  }

  return finalizeColorTexture(canvas, true);
}

// 9. Authentic Pinnate Coconut Palm Frond Leaflet Texture with Alpha (512x256)
export function createPalmFrondTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 512, 256);
  const cy = 128;

  for (let x = 16; x < 500; x += 4.5) {
    const t = x / 512;
    const maxLen = 110 * Math.sin(t * Math.PI * 0.95);
    if (maxLen < 4) continue;
    const sweep = 18 + t * 26;

    const gradU = ctx.createLinearGradient(x, cy, x + sweep, cy - maxLen);
    gradU.addColorStop(0, "#15803d");
    gradU.addColorStop(0.5, "#22c55e");
    gradU.addColorStop(1, t > 0.82 ? "#eab308" : "#86efac");

    ctx.strokeStyle = gradU;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x + sweep, cy - maxLen);
    ctx.stroke();

    const gradD = ctx.createLinearGradient(x, cy, x + sweep, cy + maxLen);
    gradD.addColorStop(0, "#166534");
    gradD.addColorStop(0.5, "#16a34a");
    gradD.addColorStop(1, t > 0.82 ? "#ca8a04" : "#4ade80");

    ctx.strokeStyle = gradD;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x + sweep, cy + maxLen);
    ctx.stroke();
  }

  const spineGrad = ctx.createLinearGradient(0, cy, 512, cy);
  spineGrad.addColorStop(0, "#ca8a04");
  spineGrad.addColorStop(0.2, "#65a30d");
  spineGrad.addColorStop(0.8, "#15803d");
  spineGrad.addColorStop(1, "#84cc16");

  ctx.strokeStyle = spineGrad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(512, cy);
  ctx.stroke();

  return finalizeColorTexture(canvas);
}
