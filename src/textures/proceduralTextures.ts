import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo obtener el contexto 2D del canvas');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  options: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  } = {},
): THREE.CanvasTexture {
  const { srgb = true, repeatX = 1, repeatY = 1, anisotropy = 12 } = options;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Generador determinístico para texturas procedurales consistentes entre recargas. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/**
 * 1. Pantalla TV Gameplay FPS en Selva (1024x576) con detalle táctico y marca 'CHAMPS NETWORK'.
 */
export function createTvGameplayTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 576;
  const [canvas, ctx] = createCanvas(w, h);
  const rand = seededRandom(42);

  // Atmósfera neblinosa de selva densa
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#b5cabd');
  skyGrad.addColorStop(0.28, '#55725e');
  skyGrad.addColorStop(0.62, '#223626');
  skyGrad.addColorStop(1, '#09120b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Haces de luz volumétrica atravesando el dosel
  for (let i = 0; i < 7; i++) {
    const bx = 180 + i * 112;
    const beam = ctx.createLinearGradient(bx, 0, bx + 110, h * 0.82);
    beam.addColorStop(0, 'rgba(225, 245, 230, 0.28)');
    beam.addColorStop(1, 'rgba(225, 245, 230, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx - 20, 0);
    ctx.lineTo(bx + 36, 0);
    ctx.lineTo(bx + 165, h * 0.82);
    ctx.lineTo(bx + 42, h * 0.82);
    ctx.closePath();
    ctx.fill();
  }

  // Troncos en profundidad con niebla atmosférica
  for (let i = 0; i < 22; i++) {
    const tx = rand() * w;
    const tw = 14 + rand() * 48;
    const alpha = 0.22 + rand() * 0.58;
    ctx.fillStyle = `rgba(12, 22, 14, ${alpha.toFixed(2)})`;
    ctx.fillRect(tx, 0, tw, h * 0.9);
  }

  // Silueta de soldado aliado en la neblina central
  ctx.fillStyle = 'rgba(20, 32, 22, 0.55)';
  ctx.beginPath();
  ctx.arc(w * 0.43, h * 0.45, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.422, h * 0.465, 16, 42);

  // Hojas de helecho y palmas detalladas
  for (let i = 0; i < 210; i++) {
    const lx = rand() * w;
    const ly = rand() * h * 0.88;
    const rx = 16 + rand() * 58;
    const ry = 5 + rand() * 14;
    const rot = (rand() - 0.5) * 1.5;
    const shade = Math.floor(20 + rand() * 58);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(${shade}, ${shade + 24}, ${shade + 7}, 0.74)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Viñeta cinemática
  const vig = ctx.createRadialGradient(w * 0.52, h * 0.45, h * 0.22, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3, 6, 4, 0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Rifle táctico en primera persona con mira holográfica
  ctx.save();
  ctx.fillStyle = '#1c201b';
  ctx.beginPath();
  ctx.moveTo(w * 0.65, h);
  ctx.lineTo(w * 0.77, h * 0.67);
  ctx.lineTo(w * 0.97, h * 0.78);
  ctx.lineTo(w * 0.92, h);
  ctx.closePath();
  ctx.fill();

  const gunGrad = ctx.createLinearGradient(w * 0.43, h * 0.53, w * 0.78, h * 0.84);
  gunGrad.addColorStop(0, '#464d54');
  gunGrad.addColorStop(0.5, '#1d2126');
  gunGrad.addColorStop(1, '#0e1114');
  ctx.fillStyle = gunGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.425, h * 0.56);
  ctx.lineTo(w * 0.452, h * 0.532);
  ctx.lineTo(w * 0.82, h * 0.74);
  ctx.lineTo(w * 0.74, h * 0.85);
  ctx.closePath();
  ctx.fill();

  // Riel Picatinny y mira óptica
  ctx.fillStyle = '#2b3036';
  ctx.fillRect(w * 0.56, h * 0.59, 44, 18);
  ctx.strokeStyle = 'rgba(210, 232, 220, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.452, h * 0.54);
  ctx.lineTo(w * 0.74, h * 0.704);
  ctx.stroke();
  ctx.restore();

  // Brújula táctica superior
  ctx.fillStyle = 'rgba(10, 14, 14, 0.55)';
  ctx.fillRect(w * 0.36, 16, w * 0.28, 22);
  ctx.fillStyle = 'rgba(240, 250, 245, 0.78)';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NW   315   N   015   NE', w * 0.5, 31);
  ctx.textAlign = 'left';

  // Retícula FPS central
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  const cx = w * 0.5;
  const cy = h * 0.48;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy);
  ctx.lineTo(cx - 4, cy);
  ctx.moveTo(cx + 4, cy);
  ctx.lineTo(cx + 12, cy);
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy - 4);
  ctx.moveTo(cx, cy + 4);
  ctx.lineTo(cx, cy + 12);
  ctx.stroke();

  // Caja de objetivos en parte inferior-izquierda
  ctx.fillStyle = 'rgba(10, 14, 14, 0.76)';
  ctx.fillRect(w * 0.34, h * 0.68, 178, 44);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(w * 0.34, h * 0.68, 178, 44);
  ctx.fillStyle = '#f3f4f6';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('OBJETIVO ACTIVO', w * 0.354, h * 0.712);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px sans-serif';
  ctx.fillText('Despejar Sector 04', w * 0.354, h * 0.738);

  // HUD munición inferior derecha
  ctx.fillStyle = 'rgba(240, 248, 245, 0.88)';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('30 / 180', w - 34, h - 38);

  // Marca 'CHAMPS NETWORK' idéntica al video
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.font = '700 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('CHAMPS NETWORK', w - 34, h - 78);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 2. Monitor Principal: Juego de Carreras con Superdeportivo Blanco (1024x512).
 */
export function createMainMonitorTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const [canvas, ctx] = createCanvas(w, h);
  const rand = seededRandom(888);

  // Cielo nublado realista con iluminación difusa
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.48);
  sky.addColorStop(0, '#5e7d9d');
  sky.addColorStop(0.58, '#9cb9d2');
  sky.addColorStop(1, '#dce7ef');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.48);

  // Pórtico de circuito distante y arboleda
  ctx.fillStyle = '#203024';
  ctx.fillRect(0, h * 0.4, w, h * 0.08);
  ctx.fillStyle = '#334d36';
  for (let x = 0; x < w; x += 24) {
    ctx.beginPath();
    ctx.arc(x, h * 0.415, 16 + (x % 14), 0, Math.PI * 2);
    ctx.fill();
  }
  // Pórtico blanco sobre pista
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(w * 0.38, h * 0.38, w * 0.24, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(w * 0.43, h * 0.383, w * 0.14, 4);

  // Asfalto texturizado con gradiente de profundidad
  const roadGrad = ctx.createLinearGradient(0, h * 0.46, 0, h);
  roadGrad.addColorStop(0, '#525861');
  roadGrad.addColorStop(0.45, '#2d3239');
  roadGrad.addColorStop(1, '#16191e');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, h * 0.46, w, h * 0.54);

  // Grano sutil de asfalto
  for (let i = 0; i < 2400; i++) {
    const ax = rand() * w;
    const ay = h * 0.47 + rand() * h * 0.53;
    const v = 25 + Math.floor(rand() * 45);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.28)`;
    ctx.fillRect(ax, ay, 3, 1.5);
  }

  // Césped y escapatoria lateral
  ctx.fillStyle = '#2d4b26';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.46);
  ctx.lineTo(w * 0.36, h * 0.46);
  ctx.lineTo(0, h * 0.78);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, h * 0.46);
  ctx.lineTo(w * 0.64, h * 0.46);
  ctx.lineTo(w, h * 0.78);
  ctx.closePath();
  ctx.fill();

  // Pianos rojo y blanco en perspectiva
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const y0 = h * (0.46 + t0 * t0 * 0.54);
    const y1 = h * (0.46 + t1 * t1 * 0.54);
    const lx0 = w * 0.36 - t0 * t0 * w * 0.42;
    const lx1 = w * 0.36 - t1 * t1 * w * 0.42;
    const rx0 = w * 0.64 + t0 * t0 * w * 0.42;
    const rx1 = w * 0.64 + t1 * t1 * w * 0.42;

    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(lx0, y0);
    ctx.lineTo(lx0 + 18, y0);
    ctx.lineTo(lx1 + 26, y1);
    ctx.lineTo(lx1, y1);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx0 - 18, y0);
    ctx.lineTo(rx0, y0);
    ctx.lineTo(rx1, y1);
    ctx.lineTo(rx1 - 26, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Huellas de goma y línea central
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 24]);
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.47);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rival lejano rojo en la pista
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(w * 0.455, h * 0.495, 36, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#ff3b5c';
  ctx.fillRect(w * 0.459, h * 0.502, 8, 3);
  ctx.fillRect(w * 0.483, h * 0.502, 8, 3);

  // Superdeportivo blanco (vista trasera 3/4 de alto detalle)
  ctx.save();
  ctx.translate(w * 0.5, h * 0.69);

  // Sombra proyectada y reflejo rojo de frenos
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 58, 180, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  const brakeGlow = ctx.createRadialGradient(0, 36, 10, 0, 36, 175);
  brakeGlow.addColorStop(0, 'rgba(255, 30, 60, 0.34)');
  brakeGlow.addColorStop(1, 'rgba(255, 30, 60, 0)');
  ctx.fillStyle = brakeGlow;
  ctx.fillRect(-190, 0, 380, 90);

  // Neumáticos anchos
  ctx.fillStyle = '#090a0d';
  ctx.fillRect(-148, 18, 46, 50);
  ctx.fillRect(102, 18, 46, 50);

  // Difusor trasero de carbono con aletas
  ctx.fillStyle = '#14161b';
  ctx.beginPath();
  ctx.moveTo(-126, 44);
  ctx.lineTo(126, 44);
  ctx.lineTo(138, 10);
  ctx.lineTo(-138, 10);
  ctx.closePath();
  ctx.fill();

  for (let fx = -60; fx <= 60; fx += 30) {
    ctx.fillStyle = '#272a32';
    ctx.fillRect(fx - 2, 16, 4, 26);
  }

  // Carrocería blanca esculpida
  const bodyGrad = ctx.createLinearGradient(0, -70, 0, 32);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.5, '#e2e8f0');
  bodyGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-144, 20);
  ctx.lineTo(-132, -18);
  ctx.lineTo(-84, -58);
  ctx.lineTo(84, -58);
  ctx.lineTo(132, -18);
  ctx.lineTo(144, 20);
  ctx.lineTo(122, 30);
  ctx.lineTo(-122, 30);
  ctx.closePath();
  ctx.fill();

  // Reflejo especular sobre techo y alerón
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-78, -56);
  ctx.lineTo(78, -56);
  ctx.stroke();

  // Cubierta de motor trasera con persianas
  ctx.fillStyle = '#11151d';
  ctx.beginPath();
  ctx.moveTo(-76, -50);
  ctx.lineTo(76, -50);
  ctx.lineTo(95, -20);
  ctx.lineTo(-95, -20);
  ctx.closePath();
  ctx.fill();

  // Alerón trasero de fibra de carbono
  ctx.fillStyle = '#0e1014';
  ctx.fillRect(-126, -45, 252, 9);
  ctx.fillRect(-68, -36, 8, 18);
  ctx.fillRect(60, -36, 8, 18);

  // Faros traseros LED afilados
  ctx.shadowColor = '#ff1e3c';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#ff2a4b';
  ctx.fillRect(-128, -8, 54, 9);
  ctx.fillRect(74, -8, 54, 9);
  ctx.shadowBlur = 0;

  // Cuádruple salida de escape cromada
  ctx.fillStyle = '#cbd5e1';
  [-58, -38, 38, 58].forEach((ex) => {
    ctx.beginPath();
    ctx.arc(ex, 30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex, 30, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
  });
  ctx.restore();

  // HUD Minimapa inferior izquierdo
  ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
  ctx.beginPath();
  ctx.roundRect(26, h - 110, 142, 84, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(97, h - 68, 44, 22, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(125, h - 55, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('POS 1/12  •  VUELTA 2/3', 36, h - 92);

  // Velocímetro digital inferior derecho
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(w - 204, h - 102, 176, 76, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('248', w - 82, h - 50);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('KM/H', w - 38, h - 50);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(w - 188, h - 38, 100, 6);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(w - 88, h - 38, 48, 6);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 3. Monitor Vertical Izquierdo: Interfaz Discord Oscura (512x1024).
 */
export function createVerticalMonitorTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(0, 0, 62, h);

  ctx.fillStyle = '#2b2d31';
  ctx.fillRect(62, 0, 146, h);

  ctx.fillStyle = '#313338';
  ctx.fillRect(208, 0, w - 208, h);

  // Barra superior
  ctx.fillStyle = '#2b2d31';
  ctx.fillRect(62, 0, w - 62, 46);
  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(62, 45, w - 62, 1);

  ctx.fillStyle = '#f2f3f5';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DOPE GAMING', 74, 28);
  ctx.fillText('# setup-lounge', 224, 28);

  // Íconos de servidores con indicador activo
  const serverColors = ['#5865f2', '#ec4899', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b'];
  serverColors.forEach((color, idx) => {
    const cy = 36 + idx * 54;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(13, cy, 36, 36, idx === 0 ? 12 : 18);
    ctx.fill();
    if (idx === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, cy + 6, 4, 24);
    }
    if (idx === 1 || idx === 3) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(45, cy + 31, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Lista de canales
  const channels = [
    { name: 'CANALES DE TEXTO', header: true },
    { name: '# general', active: false },
    { name: '# setup-lounge', active: true },
    { name: '# clips-carreras', active: false },
    { name: '# armado-pc', active: false },
    { name: 'CANALES DE VOZ', header: true },
    { name: '🔊 Sala Escuadrón', active: false },
    { name: '🔊 Chill Nocturno', active: false },
  ];
  let cy = 72;
  channels.forEach((ch) => {
    if (ch.header) {
      ctx.fillStyle = '#949ba4';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(ch.name, 74, cy);
      cy += 22;
    } else {
      if (ch.active) {
        ctx.fillStyle = '#404249';
        ctx.beginPath();
        ctx.roundRect(68, cy - 16, 134, 26, 5);
        ctx.fill();
      }
      ctx.fillStyle = ch.active ? '#ffffff' : '#949ba4';
      ctx.font = '13px sans-serif';
      ctx.fillText(ch.name, 76, cy);
      cy += 30;
    }
  });

  // Participantes hablando en voz
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(88, cy + 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dbdee1';
  ctx.font = '12px sans-serif';
  ctx.fillText('Dreitz (En vivo)', 104, cy + 6);

  // Panel de voz conectada abajo
  ctx.fillStyle = '#232428';
  ctx.fillRect(62, h - 58, 146, 58);
  ctx.fillStyle = '#23a55a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('Voz Conectada', 74, h - 34);
  ctx.fillStyle = '#b5bac1';
  ctx.font = '11px sans-serif';
  ctx.fillText('Sala Escuadrón / 8ms', 74, h - 16);

  // Mensajes de chat en español
  const messages = [
    {
      user: 'Dreitz',
      color: '#00f0ff',
      time: 'Hoy 11:42 PM',
      text: 'Techo galaxia + Nanoleaf M listos y encendidos.',
    },
    {
      user: 'ChampsTV',
      color: '#ff2d95',
      time: 'Hoy 11:44 PM',
      text: 'Arrancamos partida en selva en 5 min, entren a voz.',
    },
    {
      user: 'DopeSetup',
      color: '#a855f7',
      time: 'Hoy 11:45 PM',
      text: 'Combo ultrawide 34" curvo + TV OLED 85" brutal.',
    },
    {
      user: 'Vortex',
      color: '#22c55e',
      time: 'Hoy 11:47 PM',
      text: 'Ese Lambo blanco encima del gabinete se ve fino.',
    },
    {
      user: 'Dreitz',
      color: '#00f0ff',
      time: 'Hoy 11:49 PM',
      text: 'Ya traje la Coca bien fría, buscando partida.',
    },
    {
      user: 'NeonFox',
      color: '#f59e0b',
      time: 'Hoy 11:51 PM',
      text: 'Pasa los códigos hex de las tiras LED RGB.',
    },
    {
      user: 'ChampsTV',
      color: '#ff2d95',
      time: 'Hoy 11:53 PM',
      text: 'Partida encontrada — cargando Sector 04...',
    },
  ];

  messages.forEach((msg, idx) => {
    const my = 76 + idx * 116;
    ctx.fillStyle = msg.color;
    ctx.beginPath();
    ctx.arc(238, my + 12, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = msg.color;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(msg.user, 266, my + 8);
    ctx.fillStyle = '#949ba4';
    ctx.font = '10px sans-serif';
    ctx.fillText(msg.time, 346, my + 8);

    ctx.fillStyle = '#dbdee1';
    ctx.font = '12px sans-serif';
    const words = msg.text.split(' ');
    let line1 = '';
    let line2 = '';
    words.forEach((word) => {
      if ((line1 + ' ' + word).length <= 28) {
        line1 = line1 ? `${line1} ${word}` : word;
      } else {
        line2 = line2 ? `${line2} ${word}` : word;
      }
    });
    ctx.fillText(line1, 266, my + 28);
    if (line2) ctx.fillText(line2, 266, my + 45);

    if (idx === 0) {
      ctx.fillStyle = '#2b2d31';
      ctx.fillRect(266, my + 54, 212, 42);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(266, my + 54, 4, 42);
      ctx.fillStyle = '#f2f3f5';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('Perfil RGB: Original del Video', 278, my + 72);
      ctx.fillStyle = '#b5bac1';
      ctx.font = '10px sans-serif';
      ctx.fillText('#ff2d95  •  #7c3aed  •  #00f0ff', 278, my + 88);
    }
  });

  // Caja de texto
  ctx.fillStyle = '#383a40';
  ctx.beginPath();
  ctx.roundRect(224, h - 52, w - 240, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#949ba4';
  ctx.font = '13px sans-serif';
  ctx.fillText('Enviar mensaje a #setup-lounge', 240, h - 29);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 4. Mini Monitor Ultrawide: Arte Cyberpunk / Anime Neón (1024x320).
 */
export function createMiniUltrawideTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 320;
  const [canvas, ctx] = createCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#13072e');
  bg.addColorStop(0.48, '#3b0764');
  bg.addColorStop(0.75, '#be185d');
  bg.addColorStop(1, '#0891b2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const sunGrad = ctx.createRadialGradient(w * 0.62, h * 0.48, 12, w * 0.62, h * 0.48, 125);
  sunGrad.addColorStop(0, '#fef08a');
  sunGrad.addColorStop(0.45, '#ff2d95');
  sunGrad.addColorStop(1, 'rgba(255, 45, 149, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(w * 0.62, h * 0.48, 125, 0, Math.PI * 2);
  ctx.fill();

  const rand = seededRandom(77);
  for (let x = 0; x < w; x += 38) {
    const bh = 90 + rand() * 165;
    ctx.fillStyle = '#090915';
    ctx.fillRect(x, h - bh, 34, bh);
    ctx.fillStyle = rand() > 0.5 ? '#00f0ff' : '#ff2d95';
    ctx.fillRect(x, h - bh, 34, 3);

    for (let wy = h - bh + 12; wy < h - 14; wy += 16) {
      if (rand() > 0.35) {
        ctx.fillStyle = rand() > 0.45 ? 'rgba(0, 240, 255, 0.7)' : 'rgba(255, 45, 149, 0.75)';
        ctx.fillRect(x + 6, wy, 8, 6);
        ctx.fillRect(x + 20, wy, 8, 6);
      }
    }
  }

  ctx.save();
  ctx.translate(w * 0.3, h * 0.64);
  ctx.fillStyle = '#0c0a1d';
  ctx.beginPath();
  ctx.arc(0, -45, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-78, 120);
  ctx.lineTo(-52, -10);
  ctx.lineTo(52, -10);
  ctx.lineTo(84, 120);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#00f0ff';
  ctx.beginPath();
  ctx.roundRect(-34, -56, 68, 16, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.85);
  ctx.lineTo(w, h * 0.85);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NEO-TOKYO // GPU 61°C // 180 FPS', 28, 36);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 5. Textura Techo Galaxia y Estrellas (1024x1024).
 */
export function createStarfieldTexture(): THREE.CanvasTexture {
  const size = 1024;
  const [canvas, ctx] = createCanvas(size, size);
  const rand = seededRandom(1337);

  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, size, size);

  const clouds = [
    { x: 0.3, y: 0.35, r: 340, color: 'rgba(0, 210, 230, 0.16)' },
    { x: 0.72, y: 0.62, r: 360, color: 'rgba(124, 58, 237, 0.16)' },
    { x: 0.5, y: 0.5, r: 280, color: 'rgba(14, 165, 233, 0.11)' },
  ];
  clouds.forEach((c) => {
    const grad = ctx.createRadialGradient(
      c.x * size,
      c.y * size,
      10,
      c.x * size,
      c.y * size,
      c.r,
    );
    grad.addColorStop(0, c.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  });

  for (let i = 0; i < 1100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.5 + rand() * 1.4;
    const alpha = 0.35 + rand() * 0.65;
    const tint = rand();
    ctx.fillStyle =
      tint > 0.75
        ? `rgba(125, 249, 255, ${alpha})`
        : tint > 0.5
          ? `rgba(216, 180, 254, ${alpha})`
          : `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 2.5;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    halo.addColorStop(0.35, 'rgba(103, 232, 249, 0.55)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 6. Alfombra Gris Acanalada con mapas de color, normales y rugosidad (1024x1024).
 */
export function createRugTexture(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const [colorCanvas, cCtx] = createCanvas(size, size);
  const [normCanvas, nCtx] = createCanvas(size, size);
  const [roughCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRandom(9001);

  cCtx.fillStyle = '#5a5d64';
  cCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  const ribPitch = 10;
  for (let y = 0; y < size; y += ribPitch) {
    const shade = Math.floor(74 + rand() * 26);
    cCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
    cCtx.fillRect(0, y, size, 6);

    cCtx.fillStyle = `rgb(${shade - 24}, ${shade - 22}, ${shade - 18})`;
    cCtx.fillRect(0, y + 6, size, 4);

    // Relieve acanalado en mapa normal
    nCtx.fillStyle = 'rgb(128, 158, 255)';
    nCtx.fillRect(0, y, size, 3);
    nCtx.fillStyle = 'rgb(128, 98, 255)';
    nCtx.fillRect(0, y + 5, size, 3);

    const rShade = Math.floor(200 + rand() * 35);
    rCtx.fillStyle = `rgb(${rShade}, ${rShade}, ${rShade})`;
    rCtx.fillRect(0, y, size, 6);
    rCtx.fillStyle = 'rgb(248, 248, 248)';
    rCtx.fillRect(0, y + 6, size, 4);
  }

  // Fibras tejidas transversales
  for (let i = 0; i < 8500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(52 + rand() * 82);
    cCtx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 4}, 0.38)`;
    cCtx.fillRect(x, y, 4, 2);
  }

  // Ribete cosido perimetral
  cCtx.strokeStyle = '#3c3f45';
  cCtx.lineWidth = 14;
  cCtx.strokeRect(7, 7, size - 14, size - 14);

  return {
    map: finalizeTexture(colorCanvas, { srgb: true, repeatX: 1, repeatY: 2 }),
    normalMap: finalizeTexture(normCanvas, { srgb: false, repeatX: 1, repeatY: 2 }),
    roughnessMap: finalizeTexture(roughCanvas, { srgb: false, repeatX: 1, repeatY: 2 }),
  };
}

/**
 * 7. Piso de Losetas Negras Mate con vetas minerales y juntas biseladas (1024x1024).
 */
export function createFloorTileTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const tilesPerSide = 2;
  const tilePx = size / tilesPerSide;
  const grout = 6;
  const rand = seededRandom(5150);

  const [cCan, cCtx] = createCanvas(size, size);
  const [nCan, nCtx] = createCanvas(size, size);
  const [rCan, rCtx] = createCanvas(size, size);

  cCtx.fillStyle = '#07080b';
  cCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(232, 232, 232)';
  rCtx.fillRect(0, 0, size, size);

  for (let ty = 0; ty < tilesPerSide; ty++) {
    for (let tx = 0; tx < tilesPerSide; tx++) {
      const x0 = tx * tilePx + grout;
      const y0 = ty * tilePx + grout;
      const tw = tilePx - grout * 2;

      const base = 19 + Math.floor(rand() * 5);
      cCtx.fillStyle = `rgb(${base}, ${base + 1}, ${base + 4})`;
      cCtx.fillRect(x0, y0, tw, tw);

      // Micro-grano porcelánico y vetas suaves de piedra negra
      for (let s = 0; s < 420; s++) {
        const sx = x0 + rand() * tw;
        const sy = y0 + rand() * tw;
        const sv = 14 + Math.floor(rand() * 16);
        cCtx.fillStyle = `rgba(${sv}, ${sv + 1}, ${sv + 3}, 0.32)`;
        cCtx.fillRect(sx, sy, 4 + rand() * 10, 4 + rand() * 10);
      }

      // Vetas minerales sutiles
      cCtx.strokeStyle = 'rgba(48, 52, 62, 0.25)';
      cCtx.lineWidth = 1.5;
      for (let v = 0; v < 4; v++) {
        const vx = x0 + rand() * tw;
        const vy = y0 + rand() * tw;
        cCtx.beginPath();
        cCtx.moveTo(vx, vy);
        cCtx.quadraticCurveTo(
          x0 + rand() * tw,
          y0 + rand() * tw,
          x0 + rand() * tw,
          y0 + rand() * tw,
        );
        cCtx.stroke();
      }

      const roughVal = 82 + Math.floor(rand() * 28);
      rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      rCtx.fillRect(x0, y0, tw, tw);

      // Bisel en mapa normal para juntas realistas
      nCtx.fillStyle = 'rgb(128, 175, 255)';
      nCtx.fillRect(x0, y0, tw, 4);
      nCtx.fillStyle = 'rgb(128, 81, 255)';
      nCtx.fillRect(x0, y0 + tw - 4, tw, 4);
      nCtx.fillStyle = 'rgb(81, 128, 255)';
      nCtx.fillRect(x0, y0, 4, tw);
      nCtx.fillStyle = 'rgb(175, 128, 255)';
      nCtx.fillRect(x0 + tw - 4, y0, 4, tw);
    }
  }

  return {
    map: finalizeTexture(cCan, { srgb: true, repeatX: 3, repeatY: 3.7 }),
    normalMap: finalizeTexture(nCan, { srgb: false, repeatX: 3, repeatY: 3.7 }),
    roughnessMap: finalizeTexture(rCan, { srgb: false, repeatX: 3, repeatY: 3.7 }),
  };
}

/**
 * 8. Textura Puerta de Madera Nogal Oscuro con veta orgánica y relieve (512x1024).
 */
export function createWoodDoorTexture(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 1024;
  const [cCan, cCtx] = createCanvas(w, h);
  const [nCan, nCtx] = createCanvas(w, h);
  const [rCan, rCtx] = createCanvas(w, h);
  const rand = seededRandom(2026);

  cCtx.fillStyle = '#3a2214';
  cCtx.fillRect(0, 0, w, h);

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = 'rgb(148, 148, 148)';
  rCtx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 2) {
    const wave = Math.sin(x * 0.045) * 11 + Math.sin(x * 0.13) * 4;
    const tone = wave + (rand() - 0.5) * 14;
    const r = Math.max(24, Math.min(92, Math.floor(60 + tone)));
    const g = Math.max(12, Math.min(56, Math.floor(35 + tone * 0.6)));
    const b = Math.max(8, Math.min(38, Math.floor(21 + tone * 0.36)));
    cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    cCtx.fillRect(x, 0, 2, h);

    const nx = Math.max(106, Math.min(150, Math.floor(128 + wave * 1.1)));
    nCtx.fillStyle = `rgb(${nx}, 128, 255)`;
    nCtx.fillRect(x, 0, 2, h);

    const rv = Math.floor(132 + (rand() - 0.5) * 28);
    rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rCtx.fillRect(x, 0, 2, h);
  }

  for (let i = 0; i < 65; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const sh = 90 + rand() * 280;
    cCtx.strokeStyle = 'rgba(18, 9, 4, 0.36)';
    cCtx.lineWidth = 1 + rand() * 2.4;
    cCtx.beginPath();
    cCtx.moveTo(sx, sy);
    cCtx.bezierCurveTo(sx + 8, sy + sh * 0.3, sx - 8, sy + sh * 0.7, sx, sy + sh);
    cCtx.stroke();
  }

  return {
    map: finalizeTexture(cCan, { srgb: true }),
    normalMap: finalizeTexture(nCan, { srgb: false }),
    roughnessMap: finalizeTexture(rCan, { srgb: false }),
  };
}

/**
 * 9. Parche Bordado 'DOPEGAMINGSETUP' para la silla gamer (512x192).
 */
export function createChairLogoTexture(variant: 'light' | 'dark' = 'light'): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = variant === 'light' ? '#eef0f5' : '#181a20';
  ctx.fillRect(0, 0, w, h);

  // Micro-perforado textil / cuero sintético
  ctx.fillStyle = variant === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
  for (let y = 4; y < h; y += 8) {
    for (let x = 4; x < w; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Costura perimetral contrastante
  ctx.strokeStyle = variant === 'light' ? '#1f2937' : '#e4e4e7';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.setLineDash([]);

  // Sombra sutil de relieve de bordado
  ctx.font = '900 35px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = variant === 'light' ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.65)';
  ctx.fillText('DOPEGAMINGSETUP', w / 2 + 1.5, h / 2 + 2);

  ctx.fillStyle = variant === 'light' ? '#111827' : '#f4f4f5';
  ctx.fillText('DOPEGAMINGSETUP', w / 2, h / 2);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 10. Etiqueta de Lata Roja Coca-Cola Clásica (512x512).
 */
export function createCocaColaTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const [canvas, ctx] = createCanvas(w, h);
  const rand = seededRandom(355);

  const redGrad = ctx.createLinearGradient(0, 0, w, 0);
  redGrad.addColorStop(0, '#a6141a');
  redGrad.addColorStop(0.45, '#e61a23');
  redGrad.addColorStop(0.55, '#ef232c');
  redGrad.addColorStop(1, '#a6141a');
  ctx.fillStyle = redGrad;
  ctx.fillRect(0, 0, w, h);

  // Bordes metálicos de aluminio
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 22, w, 22);

  // Cinta dinámica blanca
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.bezierCurveTo(w * 0.3, h * 0.44, w * 0.65, h * 0.72, w, h * 0.52);
  ctx.stroke();

  // Logotipo Coca-Cola
  ctx.save();
  ctx.translate(w * 0.5, h * 0.44);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Coca-Cola', 0, 0);
  ctx.restore();

  // Gotas finas de condensación fría
  for (let i = 0; i < 90; i++) {
    const gx = rand() * w;
    const gy = 30 + rand() * (h - 60);
    const gr = 1.2 + rand() * 2.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SABOR ORIGINAL  •  355 ml', w * 0.5, h * 0.78);

  return finalizeTexture(canvas, { srgb: true });
}

/**
 * 11. Piso del Baño: Porcelanato Pizarra Oscura con Vetas de Mármol (1024x1024).
 */
export function createBathroomTileTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const tilesPerSide = 4;
  const tilePx = size / tilesPerSide;
  const grout = 5;
  const rand = seededRandom(7410);

  const [cCan, cCtx] = createCanvas(size, size);
  const [nCan, nCtx] = createCanvas(size, size);
  const [rCan, rCtx] = createCanvas(size, size);

  cCtx.fillStyle = '#181a20';
  cCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(215, 215, 215)';
  rCtx.fillRect(0, 0, size, size);

  for (let ty = 0; ty < tilesPerSide; ty++) {
    for (let tx = 0; tx < tilesPerSide; tx++) {
      const x0 = tx * tilePx + grout;
      const y0 = ty * tilePx + grout;
      const tw = tilePx - grout * 2;

      const base = 36 + Math.floor(rand() * 10);
      cCtx.fillStyle = `rgb(${base}, ${base + 3}, ${base + 8})`;
      cCtx.fillRect(x0, y0, tw, tw);

      // Vetas de mármol gris claro / cálido
      for (let v = 0; v < 5; v++) {
        cCtx.strokeStyle =
          v % 2 === 0 ? 'rgba(180, 190, 208, 0.16)' : 'rgba(20, 22, 28, 0.25)';
        cCtx.lineWidth = 1 + rand() * 2;
        cCtx.beginPath();
        cCtx.moveTo(x0 + rand() * tw, y0);
        cCtx.bezierCurveTo(
          x0 + rand() * tw,
          y0 + tw * 0.35,
          x0 + rand() * tw,
          y0 + tw * 0.7,
          x0 + rand() * tw,
          y0 + tw,
        );
        cCtx.stroke();
      }

      const rv = 72 + Math.floor(rand() * 24);
      rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rCtx.fillRect(x0, y0, tw, tw);

      nCtx.fillStyle = 'rgb(128, 168, 255)';
      nCtx.fillRect(x0, y0, tw, 3);
      nCtx.fillStyle = 'rgb(128, 88, 255)';
      nCtx.fillRect(x0, y0 + tw - 3, tw, 3);
      nCtx.fillStyle = 'rgb(88, 128, 255)';
      nCtx.fillRect(x0, y0, 3, tw);
      nCtx.fillStyle = 'rgb(168, 128, 255)';
      nCtx.fillRect(x0 + tw - 3, y0, 3, tw);
    }
  }

  return {
    map: finalizeTexture(cCan, { srgb: true, repeatX: 2, repeatY: 2.2 }),
    normalMap: finalizeTexture(nCan, { srgb: false, repeatX: 2, repeatY: 2.2 }),
    roughnessMap: finalizeTexture(rCan, { srgb: false, repeatX: 2, repeatY: 2.2 }),
  };
}

/**
 * 12. Paredes del Baño: Cerámica Gris Piedra con Juntas Finas (1024x1024).
 */
export function createBathroomWallTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cols = 4;
  const rows = 8;
  const cw = size / cols;
  const ch = size / rows;
  const grout = 4;
  const rand = seededRandom(8520);

  const [cCan, cCtx] = createCanvas(size, size);
  const [nCan, nCtx] = createCanvas(size, size);
  const [rCan, rCtx] = createCanvas(size, size);

  cCtx.fillStyle = '#252932';
  cCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(205, 205, 205)';
  rCtx.fillRect(0, 0, size, size);

  for (let ry = 0; ry < rows; ry++) {
    const stagger = (ry % 2) * (cw * 0.5);
    for (let cx = -1; cx <= cols; cx++) {
      const x0 = cx * cw + stagger + grout;
      const y0 = ry * ch + grout;
      const w = cw - grout * 2;
      const h = ch - grout * 2;

      const tone = 62 + Math.floor(rand() * 14);
      cCtx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 10})`;
      cCtx.fillRect(x0, y0, w, h);

      // Sutil veta travertino horizontal
      for (let l = 0; l < 6; l++) {
        cCtx.fillStyle = 'rgba(255,255,255,0.04)';
        cCtx.fillRect(x0, y0 + rand() * h, w, 2);
      }

      const rv = 90 + Math.floor(rand() * 22);
      rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rCtx.fillRect(x0, y0, w, h);

      nCtx.fillStyle = 'rgb(128, 160, 255)';
      nCtx.fillRect(x0, y0, w, 3);
      nCtx.fillStyle = 'rgb(128, 96, 255)';
      nCtx.fillRect(x0, y0 + h - 3, w, 3);
    }
  }

  return {
    map: finalizeTexture(cCan, { srgb: true, repeatX: 2, repeatY: 2 }),
    normalMap: finalizeTexture(nCan, { srgb: false, repeatX: 2, repeatY: 2 }),
    roughnessMap: finalizeTexture(rCan, { srgb: false, repeatX: 2, repeatY: 2 }),
  };
}

/**
 * 13. Piso del Dormitorio: Duelas de Madera Oscura Espresso / Ébano con acabado satinado (1024x1024).
 */
export function createDarkWoodFloorTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cols = 4; // 4 columnas de tablones por hoja
  const colW = size / cols;
  const plankH = 256;
  const rand = seededRandom(6420);

  const [cCan, cCtx] = createCanvas(size, size);
  const [nCan, nCtx] = createCanvas(size, size);
  const [rCan, rCtx] = createCanvas(size, size);

  // Juntas oscuras base
  cCtx.fillStyle = '#0c0806';
  cCtx.fillRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(215, 215, 215)';
  rCtx.fillRect(0, 0, size, size);

  for (let cx = 0; cx < cols; cx++) {
    const stagger = (cx % 2) * (plankH * 0.5);
    for (let py = -plankH; py < size; py += plankH) {
      const x0 = cx * colW + 3;
      const y0 = py + stagger + 3;
      const w = colW - 6;
      const h = plankH - 6;

      // Tono base nogal/espresso oscuro con ligera variación por tablón
      const plankShift = (rand() - 0.5) * 8;
      const baseR = Math.round(35 + plankShift);
      const baseG = Math.round(24 + plankShift * 0.7);
      const baseB = Math.round(18 + plankShift * 0.5);
      cCtx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      cCtx.fillRect(x0, y0, w, h);

      // Veta longitudinal fina de madera oscura
      for (let gx = 0; gx < w; gx += 2) {
        const wave = Math.sin((gx + cx * 19) * 0.08) * 5 + (rand() - 0.5) * 7;
        const r = Math.max(16, Math.min(62, Math.round(baseR + wave)));
        const g = Math.max(10, Math.min(44, Math.round(baseG + wave * 0.68)));
        const b = Math.max(7, Math.min(34, Math.round(baseB + wave * 0.48)));
        cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        cCtx.fillRect(x0 + gx, y0, 2, h);

        const nx = Math.max(112, Math.min(144, Math.round(128 + wave * 0.9)));
        nCtx.fillStyle = `rgb(${nx}, 128, 255)`;
        nCtx.fillRect(x0 + gx, y0, 2, h);
      }

      // Rayas orgánicas sutiles en la madera
      for (let s = 0; s < 10; s++) {
        const sx = x0 + rand() * w;
        const sy = y0 + rand() * (h * 0.5);
        const sh = 40 + rand() * (h * 0.45);
        cCtx.strokeStyle = 'rgba(10, 6, 4, 0.34)';
        cCtx.lineWidth = 1 + rand() * 1.4;
        cCtx.beginPath();
        cCtx.moveTo(sx, sy);
        cCtx.bezierCurveTo(sx + 4, sy + sh * 0.3, sx - 4, sy + sh * 0.7, sx, sy + sh);
        cCtx.stroke();
      }

      // Acabado satinado (roughness ~0.35 - 0.46 -> 90 - 118)
      const rv = Math.round(92 + rand() * 24);
      rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rCtx.fillRect(x0, y0, w, h);

      // Bisel micro-marcado en juntas del tablón
      nCtx.fillStyle = 'rgb(128, 165, 255)';
      nCtx.fillRect(x0, y0, w, 3);
      nCtx.fillStyle = 'rgb(128, 91, 255)';
      nCtx.fillRect(x0, y0 + h - 3, w, 3);
      nCtx.fillStyle = 'rgb(91, 128, 255)';
      nCtx.fillRect(x0, y0, 3, h);
      nCtx.fillStyle = 'rgb(165, 128, 255)';
      nCtx.fillRect(x0 + w - 3, y0, 3, h);
    }
  }

  return {
    map: finalizeTexture(cCan, { srgb: true, repeatX: 2.5, repeatY: 2.8 }),
    normalMap: finalizeTexture(nCan, { srgb: false, repeatX: 2.5, repeatY: 2.8 }),
    roughnessMap: finalizeTexture(rCan, { srgb: false, repeatX: 2.5, repeatY: 2.8 }),
  };
}

export interface RoomTextureBundle {
  tvGameplay: THREE.CanvasTexture;
  mainMonitor: THREE.CanvasTexture;
  verticalMonitor: THREE.CanvasTexture;
  miniUltrawide: THREE.CanvasTexture;
  starfield: THREE.CanvasTexture;
  rug: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  floorTile: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  darkWoodFloor: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  woodDoor: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  chairLogoLight: THREE.CanvasTexture;
  chairLogoDark: THREE.CanvasTexture;
  cocaCola: THREE.CanvasTexture;
  bathroomTile: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  bathroomWall: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
}

let cachedBundle: RoomTextureBundle | null = null;

/**
 * Acceso singleton en caché para reutilizar CanvasTextures entre componentes
 * sin regenerar lienzos ni fugar memoria de GPU en los re-renders.
 */
export function getRoomTextures(): RoomTextureBundle {
  if (!cachedBundle) {
    cachedBundle = {
      tvGameplay: createTvGameplayTexture(),
      mainMonitor: createMainMonitorTexture(),
      verticalMonitor: createVerticalMonitorTexture(),
      miniUltrawide: createMiniUltrawideTexture(),
      starfield: createStarfieldTexture(),
      rug: createRugTexture(),
      floorTile: createFloorTileTextures(),
      darkWoodFloor: createDarkWoodFloorTextures(),
      woodDoor: createWoodDoorTexture(),
      chairLogoLight: createChairLogoTexture('light'),
      chairLogoDark: createChairLogoTexture('dark'),
      cocaCola: createCocaColaTexture(),
      bathroomTile: createBathroomTileTextures(),
      bathroomWall: createBathroomWallTextures(),
    };
  }
  return cachedBundle;
}

export function disposeRoomTextures(): void {
  if (!cachedBundle) return;
  cachedBundle.tvGameplay.dispose();
  cachedBundle.mainMonitor.dispose();
  cachedBundle.verticalMonitor.dispose();
  cachedBundle.miniUltrawide.dispose();
  cachedBundle.starfield.dispose();
  cachedBundle.rug.map.dispose();
  cachedBundle.rug.normalMap.dispose();
  cachedBundle.rug.roughnessMap.dispose();
  cachedBundle.floorTile.map.dispose();
  cachedBundle.floorTile.normalMap.dispose();
  cachedBundle.floorTile.roughnessMap.dispose();
  cachedBundle.darkWoodFloor.map.dispose();
  cachedBundle.darkWoodFloor.normalMap.dispose();
  cachedBundle.darkWoodFloor.roughnessMap.dispose();
  cachedBundle.woodDoor.map.dispose();
  cachedBundle.woodDoor.normalMap.dispose();
  cachedBundle.woodDoor.roughnessMap.dispose();
  cachedBundle.chairLogoLight.dispose();
  cachedBundle.chairLogoDark.dispose();
  cachedBundle.cocaCola.dispose();
  cachedBundle.bathroomTile.map.dispose();
  cachedBundle.bathroomTile.normalMap.dispose();
  cachedBundle.bathroomTile.roughnessMap.dispose();
  cachedBundle.bathroomWall.map.dispose();
  cachedBundle.bathroomWall.normalMap.dispose();
  cachedBundle.bathroomWall.roughnessMap.dispose();
  cachedBundle = null;
}
