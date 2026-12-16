// Lightweight, zero-dependency QR Code SVG renderer (Version 4-M, Byte mode, ISO 18004)
// Supports ticket payloads up to 62 bytes cleanly, with automatic Version 6-M fallback up to 106 bytes.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface QrSpec {
  version: number;
  size: number;
  dataBytes: number;
  ecBytesPerBlock: number;
  blocks: number;
  align: number[];
}

const SPECS: QrSpec[] = [
  { version: 4, size: 33, dataBytes: 64, ecBytesPerBlock: 18, blocks: 2, align: [6, 26] },
  { version: 6, size: 41, dataBytes: 108, ecBytesPerBlock: 16, blocks: 4, align: [6, 34] },
  { version: 8, size: 49, dataBytes: 154, ecBytesPerBlock: 22, blocks: 4, align: [6, 24, 42] },
];

function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = SPECS.find((s) => bytes.length + 2 <= s.dataBytes) || SPECS[SPECS.length - 1];
  const clipped = bytes.slice(0, spec.dataBytes - 2);

  // Build bit stream: Byte mode (0100) + 8-bit length + payload + terminator + padding
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(clipped.length, 8);
  for (const b of clipped) pushBits(b, 8);
  pushBits(0, Math.min(4, spec.dataBytes * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    codewords[i] = byte;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8; i < spec.dataBytes; i++) {
    codewords[i] = padBytes[(i - bits.length / 8) % 2];
  }

  // Split into equal data blocks & compute ECC
  const blockLen = spec.dataBytes / spec.blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = codewords.slice(b * blockLen, (b + 1) * blockLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecBytesPerBlock));
  }

  const finalBytes: number[] = [];
  for (let i = 0; i < blockLen; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecBytesPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const n = spec.size;
  const grid: (boolean | null)[][] = Array.from({ length: n }, () => Array<boolean | null>(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setFixed = (r: number, c: number, val: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val;
    reserved[r][c] = true;
  };

  const placeFinder = (row: number, col: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inBorder = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isDark =
          inBorder &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFixed(r, c, isDark);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  for (const r of spec.align) {
    for (const c of spec.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
          setFixed(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }
  setFixed(n - 8, 8, true);

  // Reserve format info cells (mask 0 + ECC M = 101010000010010)
  const formatBits = 0b101010000010010;
  for (let i = 0; i < 15; i++) {
    const bit = Boolean((formatBits >>> (14 - i)) & 1);
    if (i < 6) setFixed(8, i, bit);
    else if (i < 8) setFixed(8, i + 1, bit);
    else setFixed(8, n - 15 + i, bit);

    if (i < 8) setFixed(n - 1 - i, 8, bit);
    else if (i === 8) setFixed(7, 8, bit);
    else setFixed(14 - i, 8, bit);
  }

  // Place data bits (mask 0: (r + c) % 2 === 0)
  const allBits: number[] = [];
  for (const b of finalBytes) {
    for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < n; i++) {
      const r = upward ? n - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          const raw = bitIdx < allBits.length ? allBits[bitIdx++] === 1 : false;
          grid[r][c] = (r + c) % 2 === 0 ? !raw : raw;
        }
      }
    }
    upward = !upward;
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}

export function renderQrSvg(value: string, sizePx = 96): string {
  const matrix = encodeQrMatrix(value);
  const count = matrix.length;
  const quiet = 2;
  const total = count + quiet * 2;

  let rects = '';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#0f172a"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" role="img" aria-label="Ticket QR Code"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects}</svg>`;
}
