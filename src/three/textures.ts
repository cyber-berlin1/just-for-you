import * as THREE from 'three';

export interface FloorTextures {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createLimestoneFloorTextures(
  anisotropy: number
): FloorTextures {
  const size = 512;

  // Color map (SRGB)
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cg = colorCanvas.getContext('2d')!;

  cg.fillStyle = '#cfc8ba';
  cg.fillRect(0, 0, size, size);

  const half = size / 2;
  const tones = ['#d3ccc0', '#cbc4b6', '#cec7b9', '#c8c0b2'];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * half;
      const y = row * half;
      cg.fillStyle = tones[(row * 2 + col) % tones.length];
      cg.fillRect(x, y, half, half);

      // Subtle travertine/limestone mineral grain
      for (let i = 0; i < 120; i++) {
        const vx = x + ((i * 73) % (half - 16));
        const vy = y + ((i * 41) % (half - 8));
        cg.fillStyle =
          i % 2 === 0 ? 'rgba(255,252,246,0.09)' : 'rgba(130,118,105,0.06)';
        cg.fillRect(vx, vy, 12 + (i % 24), 2);
      }
    }
  }

  // Tile grout seams
  cg.strokeStyle = '#b4ab9c';
  cg.lineWidth = 3;
  cg.strokeRect(1.5, 1.5, size - 3, size - 3);
  cg.beginPath();
  cg.moveTo(half, 0);
  cg.lineTo(half, size);
  cg.moveTo(0, half);
  cg.lineTo(size, half);
  cg.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(24, 5);
  map.anisotropy = anisotropy;

  // Roughness map (linear)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rg = roughCanvas.getContext('2d')!;
  rg.fillStyle = '#585858'; // ~0.34 polished stone
  rg.fillRect(0, 0, size, size);
  for (let i = 0; i < 160; i++) {
    const rx = (i * 59) % size;
    const ry = (i * 83) % size;
    rg.fillStyle = i % 2 === 0 ? '#4a4a4a' : '#666666';
    rg.fillRect(rx, ry, 28, 12);
  }
  rg.strokeStyle = '#c8c8c8'; // Matte grout
  rg.lineWidth = 4;
  rg.strokeRect(2, 2, size - 4, size - 4);
  rg.beginPath();
  rg.moveTo(half, 0);
  rg.lineTo(half, size);
  rg.moveTo(0, half);
  rg.lineTo(size, half);
  rg.stroke();

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(24, 5);
  roughnessMap.anisotropy = anisotropy;

  // Bump map (linear)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bg = bumpCanvas.getContext('2d')!;
  bg.fillStyle = '#d0d0d0';
  bg.fillRect(0, 0, size, size);
  bg.strokeStyle = '#383838';
  bg.lineWidth = 4;
  bg.strokeRect(2, 2, size - 4, size - 4);
  bg.beginPath();
  bg.moveTo(half, 0);
  bg.lineTo(half, size);
  bg.moveTo(0, half);
  bg.lineTo(size, half);
  bg.stroke();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(24, 5);
  bumpMap.anisotropy = anisotropy;

  return { map, roughnessMap, bumpMap };
}

export function createCeilingGridTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1a1c';
  g.fillRect(0, 0, size, size);
  g.strokeStyle = '#38353a';
  g.lineWidth = 5;
  g.strokeRect(2.5, 2.5, size - 5, size - 5);
  g.strokeStyle = '#2a282c';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(size / 2, 0);
  g.lineTo(size / 2, size);
  g.moveTo(0, size / 2);
  g.lineTo(size, size / 2);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 4);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createPlaqueTexture(
  name: string,
  subtitle: string,
  year: string,
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#161416';
  g.fillRect(0, 0, 512, 256);

  g.strokeStyle = 'rgba(243, 239, 232, 0.16)';
  g.lineWidth = 2;
  g.strokeRect(14, 14, 484, 228);

  g.fillStyle = '#f5f1ea';
  g.textAlign = 'center';
  g.font = 'italic 500 50px "Cormorant Garamond", Georgia, serif';
  g.fillText(`For ${name}`, 256, 98);

  g.fillStyle = '#beb7af';
  g.font = '400 22px "Plus Jakarta Sans", Arial, sans-serif';
  g.fillText(subtitle, 256, 152);
  g.fillStyle = '#928a82';
  g.font = '500 18px "Plus Jakarta Sans", Arial, sans-serif';
  g.fillText(year, 256, 194);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(22, 18, 18, 0.55)');
  grad.addColorStop(0.55, 'rgba(22, 18, 18, 0.2)');
  grad.addColorStop(1, 'rgba(22, 18, 18, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFallbackArtTexture(
  index: number,
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d')!;
  const bgs = ['#e8e3da', '#dbd7d0', '#dfd9d0'];
  g.fillStyle = bgs[index % bgs.length];
  g.fillRect(0, 0, 512, 384);
  const palette = ['#2a2528', '#8d8588', '#c7a79f', '#f3efe8', '#6d6468'];
  for (let k = 0; k < 6; k++) {
    g.fillStyle = palette[(index + k) % palette.length];
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(
      90 + ((k * 77 + index * 43) % 340),
      80 + ((k * 61 + index * 29) % 220),
      30 + ((k * 19) % 55),
      0,
      Math.PI * 2
    );
    g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#1c1719';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(48, 270);
  g.bezierCurveTo(160, 80, 310, 330, 464, 140);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createHeroPlaceholderTexture(
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e2ddd6';
  g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#b9aaa6';
  g.beginPath();
  g.arc(192, 200, 68, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(192, 490, 145, 190, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#5b5053';
  g.font = '500 24px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('Portrait', 192, 460);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createProposalBoardTexture(
  hisName: string,
  anisotropy: number
): {
  texture: THREE.CanvasTexture;
  redraw: (saidYes: boolean) => void;
} {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 580;
  const g = c.getContext('2d')!;

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const drawHeart = (
    cx: number,
    cy: number,
    size: number,
    color: string,
    stroke?: string
  ) => {
    g.save();
    g.translate(cx, cy);
    g.beginPath();
    g.moveTo(0, size * 0.38);
    g.bezierCurveTo(
      -size * 0.95,
      -size * 0.12,
      -size * 0.45,
      -size * 0.78,
      0,
      -size * 0.3
    );
    g.bezierCurveTo(
      size * 0.45,
      -size * 0.78,
      size * 0.95,
      -size * 0.12,
      0,
      size * 0.38
    );
    g.closePath();
    g.fillStyle = color;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 3;
      g.stroke();
    }
    g.restore();
  };

  const drawCat = (cx: number, cy: number, happy: boolean) => {
    g.save();
    g.translate(cx, cy);

    // Ears
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#3b2a2e';
    g.lineWidth = 4.5;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-48, -22);
    g.lineTo(-42, -72);
    g.lineTo(-8, -46);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(48, -22);
    g.lineTo(42, -72);
    g.lineTo(8, -46);
    g.closePath();
    g.fill();
    g.stroke();

    // Inner pink ears
    g.fillStyle = '#f2c1c7';
    g.beginPath();
    g.moveTo(-40, -28);
    g.lineTo(-37, -58);
    g.lineTo(-16, -42);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(40, -28);
    g.lineTo(37, -58);
    g.lineTo(16, -42);
    g.closePath();
    g.fill();

    // Head
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(0, 4, 58, 49, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Eyes
    if (happy) {
      g.strokeStyle = '#3b2a2e';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(-20, 2, 8, Math.PI, 0);
      g.stroke();
      g.beginPath();
      g.arc(20, 2, 8, Math.PI, 0);
      g.stroke();
    } else {
      g.fillStyle = '#3b2a2e';
      g.beginPath();
      g.arc(-20, -2, 5.5, 0, Math.PI * 2);
      g.arc(20, -2, 5.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(-22, -4, 2, 0, Math.PI * 2);
      g.arc(18, -4, 2, 0, Math.PI * 2);
      g.fill();
    }

    // Blush
    g.fillStyle = '#f7c5cb';
    g.beginPath();
    g.ellipse(-32, 13, 9, 6, 0, 0, Math.PI * 2);
    g.ellipse(32, 13, 9, 6, 0, 0, Math.PI * 2);
    g.fill();

    // Mouth
    g.strokeStyle = '#3b2a2e';
    g.lineWidth = 3.5;
    g.lineCap = 'round';
    g.beginPath();
    if (happy) {
      g.moveTo(-10, 14);
      g.quadraticCurveTo(0, 25, 10, 14);
    } else {
      g.moveTo(-8, 15);
      g.quadraticCurveTo(0, 22, 8, 15);
    }
    g.stroke();

    // Heart held by paws
    drawHeart(0, 56, 36, '#d44c6a', '#3b2a2e');
    g.restore();
  };

  const redraw = (saidYes: boolean) => {
    // Crisp museum cream canvas
    g.fillStyle = '#f8f5ef';
    g.fillRect(0, 0, 1024, 580);

    // Subtle soft radial glow in center
    const bgGrad = g.createRadialGradient(512, 260, 40, 512, 290, 440);
    bgGrad.addColorStop(0, '#ffffff');
    bgGrad.addColorStop(1, '#f3efe7');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, 1024, 580);

    // Subtle warm gold gallery hairline frame inside board
    g.strokeStyle = 'rgba(182, 148, 102, 0.28)';
    g.lineWidth = 2;
    g.strokeRect(26, 26, 972, 528);

    if (saidYes) {
      // Scatter decorative pastel hearts around cat
      const spots: Array<[number, number, number, string]> = [
        [330, 110, 16, '#d44c6a'],
        [695, 115, 16, '#e890a2'],
        [285, 220, 14, '#f0b6bf'],
        [740, 210, 18, '#d44c6a'],
        [350, 275, 13, '#e8b974'],
        [670, 280, 13, '#e8b974'],
        [400, 95, 11, '#f2c1c7'],
        [625, 95, 11, '#f2c1c7'],
      ];
      spots.forEach(([x, y, s, col]) => drawHeart(x, y, s, col));

      drawCat(512, 195, true);

      g.fillStyle = '#2b2023';
      g.textAlign = 'center';
      g.font = '500 58px "Cormorant Garamond", Georgia, serif';
      g.fillText('forever starts now ❤️', 512, 365);

      g.fillStyle = '#8b7b7f';
      g.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
      g.fillText(hisName, 512, 425);
    } else {
      drawCat(512, 165, false);

      g.fillStyle = '#261e20';
      g.textAlign = 'center';
      g.font = '500 58px "Cormorant Garamond", Georgia, serif';
      g.fillText('Will you be mine? 🥺', 512, 315);

      // Decorative Yes / No pill preview matching the real interactive buttons
      const drawPill = (
        x: number,
        y: number,
        w: number,
        h: number,
        bg: string,
        fg: string,
        label: string,
        border?: string
      ) => {
        const r = h / 2;
        g.beginPath();
        g.moveTo(x + r, y);
        g.lineTo(x + w - r, y);
        g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
        g.lineTo(x + r, y + h);
        g.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
        g.closePath();
        g.fillStyle = bg;
        g.fill();
        if (border) {
          g.strokeStyle = border;
          g.lineWidth = 2;
          g.stroke();
        }
        g.fillStyle = fg;
        g.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, x + w / 2, y + h / 2 + 1);
        g.textBaseline = 'alphabetic';
      };

      drawPill(302, 378, 224, 72, '#cf4568', '#ffffff', 'Yes');
      drawPill(556, 378, 168, 72, '#ffffff', '#2b2023', 'No', '#dcd6ce');
    }

    texture.needsUpdate = true;
  };

  redraw(false);
  return { texture, redraw };
}

export function createProposalHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255, 226, 188, 0.42)');
  grad.addColorStop(0.45, 'rgba(240, 174, 178, 0.18)');
  grad.addColorStop(1, 'rgba(240, 174, 178, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFaceTexture(isFemale: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 512, 256);

  const drawEye = (cx: number, cy: number, flip: boolean) => {
    g.save();
    g.translate(cx, cy);
    if (flip) g.scale(-1, 1);

    // Feathered natural eyebrow
    g.strokeStyle = isFemale ? '#1b1210' : '#241813';
    g.lineWidth = isFemale ? 5.5 : 7.5;
    g.lineCap = 'round';
    g.beginPath();
    if (isFemale) {
      g.moveTo(-36, -34);
      g.quadraticCurveTo(-2, -48, 34, -36);
    } else {
      g.moveTo(-38, -36);
      g.quadraticCurveTo(-4, -44, 36, -34);
    }
    g.stroke();

    // Soft upper eyelid crease
    g.strokeStyle = 'rgba(130, 86, 72, 0.42)';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-26, -15);
    g.quadraticCurveTo(0, -28, 26, -13);
    g.stroke();

    // Almond sclera
    g.fillStyle = '#f8f6f2';
    g.beginPath();
    g.moveTo(-27, 1);
    g.quadraticCurveTo(0, -19, 27, 0);
    g.quadraticCurveTo(0, 17, -27, 1);
    g.closePath();
    g.fill();

    // Clip iris inside almond eye opening
    g.save();
    g.clip();

    // Rich dark brown iris with subtle gradient
    const irisGrad = g.createRadialGradient(0, -1, 2, 0, 0, 15);
    irisGrad.addColorStop(0, '#160d0b');
    irisGrad.addColorStop(0.65, '#3b241c');
    irisGrad.addColorStop(1, '#1c100d');
    g.fillStyle = irisGrad;
    g.beginPath();
    g.arc(1, 0, 13.5, 0, Math.PI * 2);
    g.fill();

    // Pupil + natural light catchlight
    g.fillStyle = '#0c0706';
    g.beginPath();
    g.arc(1, 0, 6.2, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(-3.5, -4, 3.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(5.5, 4, 1.4, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Natural upper lash line
    g.strokeStyle = '#140c0b';
    g.lineWidth = isFemale ? 5.2 : 4.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-27, 1);
    g.quadraticCurveTo(0, -19, 27, 0);
    g.stroke();

    if (isFemale) {
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(24, -2);
      g.lineTo(33, -8);
      g.stroke();
    }

    // Subtle lower lid shadow
    g.strokeStyle = 'rgba(130, 86, 72, 0.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-20, 9);
    g.quadraticCurveTo(0, 16, 20, 8);
    g.stroke();

    g.restore();
  };

  drawEye(158, 108, false);
  drawEye(354, 108, true);

  // Subtle nose bridge shading
  g.strokeStyle = 'rgba(138, 92, 74, 0.22)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(256, 114);
  g.lineTo(256, 152);
  g.stroke();

  // Warm soft cheek contour
  const drawBlush = (cx: number, cy: number) => {
    const grad = g.createRadialGradient(cx, cy, 2, cx, cy, 38);
    grad.addColorStop(0, isFemale ? 'rgba(218, 126, 122, 0.28)' : 'rgba(196, 118, 104, 0.16)');
    grad.addColorStop(1, 'rgba(218, 126, 122, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, 38, 0, Math.PI * 2);
    g.fill();
  };
  drawBlush(124, 164);
  drawBlush(388, 164);

  // Natural sculpted upper & lower lips with warm smile
  g.fillStyle = isFemale ? 'rgba(186, 98, 96, 0.72)' : 'rgba(164, 96, 86, 0.55)';
  g.beginPath();
  g.moveTo(228, 206);
  g.quadraticCurveTo(244, 198, 256, 202);
  g.quadraticCurveTo(268, 198, 284, 206);
  g.quadraticCurveTo(256, 222, 228, 206);
  g.closePath();
  g.fill();

  g.strokeStyle = isFemale ? '#9c5250' : '#8d534a';
  g.lineWidth = 2.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(227, 206);
  g.quadraticCurveTo(256, 215, 285, 206);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
