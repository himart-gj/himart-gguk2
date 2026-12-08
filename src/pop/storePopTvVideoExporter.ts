import { toCanvas } from 'html-to-image';
import { MONTHLY_THEMES_12, StorePopSpec } from './storePopStudioConfig';

export interface TvVideoExportProgress {
  phase: 'capturing' | 'encoding' | 'muxing';
  percent: number;
  label: string;
}

interface NormalizedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FloatingProductSprite {
  img: HTMLImageElement;
  rect: NormalizedRect;
  flip: boolean;
}

type TextEntranceEffect = 'wipe-right' | 'rise-spring' | 'curtain-center' | 'zoom-settle';
type FloatMotionEffect = 'levitate-glow' | 'pendulum-drift' | 'zoom-breathe' | 'orbit-aura';
type EmphasisEffect = 'gold-sheen' | 'heartbeat-pop' | 'neon-ring' | 'double-bounce';
type TransitionEffect =
  | 'whip-left'
  | 'diagonal-slash'
  | 'zoom-through'
  | 'circle-iris'
  | 'editorial-lift';

interface CapturedSlideAsset {
  bgCanvas: HTMLCanvasElement;
  noProdCanvas: HTMLCanvasElement;
  fullCanvas: HTMLCanvasElement;
  headlineRect: NormalizedRect | null;
  priceRect: NormalizedRect | null;
  products: FloatingProductSprite[];
  accentColor: string;
  goldColor: string;
  textEffect: TextEntranceEffect;
  floatEffect: FloatMotionEffect;
  emphasisEffect: EmphasisEffect;
  transitionOut: TransitionEffect;
}

/** 논리 아트보드 기준 해상도 (레이아웃·폰트 비례 100% 보존) */
export const BASE_TV_BOARD_W = 1280;
export const BASE_TV_BOARD_H = 720;

/** 43~85인치 대형 4K UHD TV 기본 타깃 해상도 (3840×2160 · 829만 화소) */
export const UHD_4K_VIDEO_W = 3840;
export const UHD_4K_VIDEO_H = 2160;
export const UHD_4K_BITRATE = 36_000_000;

const FPS = 30;
const SLIDE_HOLD_SEC = 4.2;
const TRANSITION_SEC = 0.7;

export interface ResolvedVideoEncodeTarget {
  width: number;
  height: number;
  renderScale: number;
  bitrate: number;
  resolutionTag: '4K_UHD' | 'QHD_2K' | 'FHD_1080P';
  resolutionLabel: string;
  encoderConfig: VideoEncoderConfig | null;
}

interface VideoResolutionCandidateTier {
  width: number;
  height: number;
  renderScale: number;
  bitrate: number;
  resolutionTag: '4K_UHD' | 'QHD_2K' | 'FHD_1080P';
  resolutionLabel: string;
  /** High Profile 우선 → Main Profile → Baseline 순으로 시도해 텍스트·크로마 선명도 극대화 */
  codecs: readonly string[];
}

export const TV_VIDEO_RESOLUTION_TIERS: readonly VideoResolutionCandidateTier[] = [
  {
    width: 3840,
    height: 2160,
    renderScale: 3,
    bitrate: UHD_4K_BITRATE,
    resolutionTag: '4K_UHD',
    resolutionLabel: '4K UHD (3840×2160)',
    codecs: [
      'avc1.640034', // High Profile Level 5.2
      'avc1.640033', // High Profile Level 5.1 (43~85인치 삼성·LG 스마트TV USB 표준)
      'avc1.4d0034', // Main Profile Level 5.2
      'avc1.4d0033', // Main Profile Level 5.1
      'avc1.420034', // Baseline Level 5.2
      'avc1.42E034',
      'avc1.420033', // Baseline Level 5.1
      'avc1.42E033',
    ],
  },
  {
    width: 2560,
    height: 1440,
    renderScale: 2,
    bitrate: 22_000_000,
    resolutionTag: 'QHD_2K',
    resolutionLabel: 'QHD 2K (2560×1440)',
    codecs: [
      'avc1.640033',
      'avc1.640032',
      'avc1.4d0032',
      'avc1.420032',
      'avc1.42E032',
    ],
  },
  {
    width: 1920,
    height: 1080,
    renderScale: 1.5,
    bitrate: 16_000_000,
    resolutionTag: 'FHD_1080P',
    resolutionLabel: 'Full HD (1920×1080)',
    codecs: [
      'avc1.64002a',
      'avc1.640029',
      'avc1.640028',
      'avc1.4d0029',
      'avc1.4d0028',
      'avc1.420029',
      'avc1.420028',
      'avc1.42E028',
    ],
  },
] as const;

async function resolveBestVideoEncodeTarget(
  GlobalVideoEncoder?: typeof VideoEncoder
): Promise<ResolvedVideoEncodeTarget> {
  if (GlobalVideoEncoder) {
    for (const tier of TV_VIDEO_RESOLUTION_TIERS) {
      for (const codec of tier.codecs) {
        // 1차: 고화질 우선(latencyMode: 'quality' + variable bitrate) 설정 시도
        const richCfg: VideoEncoderConfig = {
          codec,
          width: tier.width,
          height: tier.height,
          bitrate: tier.bitrate,
          framerate: FPS,
          latencyMode: 'quality',
          bitrateMode: 'variable',
          avc: { format: 'avc' },
        };
        try {
          const supRich = await GlobalVideoEncoder.isConfigSupported(richCfg);
          if (supRich.supported) {
            return {
              width: tier.width,
              height: tier.height,
              renderScale: tier.renderScale,
              bitrate: tier.bitrate,
              resolutionTag: tier.resolutionTag,
              resolutionLabel: tier.resolutionLabel,
              encoderConfig: supRich.config || richCfg,
            };
          }
        } catch {
          // 일부 브라우저에서 선택 옵션 미지원 시 기본 설정으로 재시도
        }

        const basicCfg: VideoEncoderConfig = {
          codec,
          width: tier.width,
          height: tier.height,
          bitrate: tier.bitrate,
          framerate: FPS,
          avc: { format: 'avc' },
        };
        try {
          const supBasic = await GlobalVideoEncoder.isConfigSupported(basicCfg);
          if (supBasic.supported) {
            return {
              width: tier.width,
              height: tier.height,
              renderScale: tier.renderScale,
              bitrate: tier.bitrate,
              resolutionTag: tier.resolutionTag,
              resolutionLabel: tier.resolutionLabel,
              encoderConfig: supBasic.config || basicCfg,
            };
          }
        } catch {
          // try next codec
        }
      }
    }
  }

  // MediaRecorder 폴백 시에도 최소 QHD(2560×1440) 고해상도 캔버스로 렌더링
  return {
    width: 2560,
    height: 1440,
    renderScale: 2,
    bitrate: 24_000_000,
    resolutionTag: 'QHD_2K',
    resolutionLabel: 'QHD 2K (2560×1440)',
    encoderConfig: null,
  };
}

function applyHighQualityCanvasSmoothing(ctx: CanvasRenderingContext2D): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
}

async function waitForBoardFontsAndImages(boardEl: HTMLElement): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // ignore
  }

  const imgs = Array.from(boardEl.querySelectorAll('img')) as HTMLImageElement[];
  if (imgs.length > 0) {
    await Promise.all(
      imgs.map(async (img) => {
        try {
          if (!img.complete) {
            await new Promise<void>((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              window.setTimeout(done, 1800);
            });
          }
          if (typeof img.decode === 'function') {
            await img.decode().catch(() => {});
          }
        } catch {
          // ignore
        }
      })
    );
  }

  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Pure-TypeScript Minimal ISO-BMFF (.mp4) H.264 Single-Track Muxer
   - 외부 npm 패키지 없이 WebCodecs H.264 청크를 정품 .mp4 (ftyp + mdat + moov)로 직조
   ═══════════════════════════════════════════════════════════════════════════ */
function u32(v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, false);
  return b;
}

function u16(v: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, v & 0xffff, false);
  return b;
}

function str4(s: string): Uint8Array {
  const b = new Uint8Array(4);
  for (let i = 0; i < 4; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.byteLength;
  }
  return out;
}

function mp4Box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  let bodyLen = 0;
  for (const p of payloads) bodyLen += p.byteLength;
  const total = 8 + bodyLen;
  const out = new Uint8Array(total);
  new DataView(out.buffer).setUint32(0, total >>> 0, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i) & 0xff;
  let off = 8;
  for (const p of payloads) {
    out.set(p, off);
    off += p.byteLength;
  }
  return out;
}

function mp4FullBox(
  type: string,
  version: number,
  flags: number,
  ...payloads: Uint8Array[]
): Uint8Array {
  const vf = new Uint8Array(4);
  vf[0] = version & 0xff;
  vf[1] = (flags >> 16) & 0xff;
  vf[2] = (flags >> 8) & 0xff;
  vf[3] = flags & 0xff;
  return mp4Box(type, vf, ...payloads);
}

/** Annex-B (00 00 00 01) 스트림일 경우 4바이트 길이 접두사(AVCC) 샘플 + SPS/PPS 추출 */
function normalizeH264SampleAndSpsPps(raw: Uint8Array): {
  avccSample: Uint8Array;
  sps: Uint8Array | null;
  pps: Uint8Array | null;
} {
  const looksAnnexB =
    (raw.length >= 4 && raw[0] === 0 && raw[1] === 0 && raw[2] === 0 && raw[3] === 1) ||
    (raw.length >= 3 && raw[0] === 0 && raw[1] === 0 && raw[2] === 1);

  if (!looksAnnexB) {
    return { avccSample: raw, sps: null, pps: null };
  }

  const nalUnits: Uint8Array[] = [];
  let i = 0;
  const findStart = (from: number): { pos: number; len: number } | null => {
    for (let k = from; k < raw.length - 3; k++) {
      if (raw[k] === 0 && raw[k + 1] === 0) {
        if (raw[k + 2] === 1) return { pos: k, len: 3 };
        if (raw[k + 2] === 0 && raw[k + 3] === 1) return { pos: k, len: 4 };
      }
    }
    return null;
  };

  let cur = findStart(0);
  while (cur) {
    const nalStart = cur.pos + cur.len;
    const next = findStart(nalStart);
    const nalEnd = next ? next.pos : raw.length;
    if (nalEnd > nalStart) {
      nalUnits.push(raw.subarray(nalStart, nalEnd));
    }
    cur = next;
    i++;
    if (i > 4096) break;
  }

  let sps: Uint8Array | null = null;
  let pps: Uint8Array | null = null;
  const sampleParts: Uint8Array[] = [];

  for (const nal of nalUnits) {
    const nalType = nal[0] & 0x1f;
    if (nalType === 7) sps = nal;
    else if (nalType === 8) pps = nal;
    sampleParts.push(u32(nal.byteLength), nal);
  }

  return {
    avccSample: sampleParts.length > 0 ? concatBytes(sampleParts) : raw,
    sps,
    pps,
  };
}

function buildAvcCPayloadFromSpsPps(sps: Uint8Array, pps: Uint8Array): Uint8Array {
  const profileIdc = sps.length > 1 ? sps[1] : 0x64;
  const profileCompat = sps.length > 2 ? sps[2] : 0x00;
  const levelIdc = sps.length > 3 ? sps[3] : 0x33;
  return concatBytes([
    new Uint8Array([1, profileIdc, profileCompat, levelIdc, 0xff, 0xe1]),
    u16(sps.byteLength),
    sps,
    new Uint8Array([1]),
    u16(pps.byteLength),
    pps,
  ]);
}

interface EncodedVideoSample {
  data: Uint8Array;
  isKey: boolean;
}

function muxH264SamplesToMp4(
  samples: EncodedVideoSample[],
  avcCDescription: Uint8Array,
  width: number,
  height: number,
  fps: number
): Blob {
  const timescale = fps * 1000;
  const sampleDelta = 1000;
  const totalDuration = samples.length * sampleDelta;

  const ftyp = mp4Box(
    'ftyp',
    str4('isom'),
    u32(0x200),
    str4('isom'),
    str4('iso2'),
    str4('avc1'),
    str4('mp41')
  );

  // mdat 오프셋 계산: ftyp 직후 mdat 배치 (8바이트 헤더)
  const mdatPayloadStart = ftyp.byteLength + 8;
  const sampleSizes: number[] = [];
  const sampleOffsets: number[] = [];
  const syncSampleNumbers: number[] = [];

  let runningOffset = mdatPayloadStart;
  samples.forEach((s, idx) => {
    sampleOffsets.push(runningOffset);
    sampleSizes.push(s.data.byteLength);
    if (s.isKey) syncSampleNumbers.push(idx + 1);
    runningOffset += s.data.byteLength;
  });

  const mdat = mp4Box('mdat', ...samples.map((s) => s.data));

  // mvhd
  const identityMatrix = concatBytes([
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x40000000),
  ]);

  const mvhd = mp4FullBox(
    'mvhd',
    0,
    0,
    u32(0),
    u32(0),
    u32(timescale),
    u32(totalDuration),
    u32(0x00010000),
    u16(0x0100),
    new Uint8Array(10),
    identityMatrix,
    new Uint8Array(24),
    u32(2)
  );

  // tkhd (flags = 3: track_enabled | track_in_movie, 16.16 fixed-point width/height)
  const fixedPointW = Math.round(width * 65536) >>> 0;
  const fixedPointH = Math.round(height * 65536) >>> 0;
  const tkhd = mp4FullBox(
    'tkhd',
    0,
    3,
    u32(0),
    u32(0),
    u32(1),
    u32(0),
    u32(totalDuration),
    new Uint8Array(8),
    u16(0),
    u16(0),
    u16(0),
    u16(0),
    identityMatrix,
    u32(fixedPointW),
    u32(fixedPointH)
  );

  const mdhd = mp4FullBox(
    'mdhd',
    0,
    0,
    u32(0),
    u32(0),
    u32(timescale),
    u32(totalDuration),
    u16(0x55c4),
    u16(0)
  );

  const hdlrName = new TextEncoder().encode('VideoHandler\0');
  const hdlr = mp4FullBox(
    'hdlr',
    0,
    0,
    u32(0),
    str4('vide'),
    new Uint8Array(12),
    hdlrName
  );

  const vmhd = mp4FullBox('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0));
  const urlBox = mp4FullBox('url ', 0, 1);
  const dref = mp4FullBox('dref', 0, 0, u32(1), urlBox);
  const dinf = mp4Box('dinf', dref);

  // avc1 visual sample entry + avcC
  const avcCBox = mp4Box('avcC', avcCDescription);
  const compressorName = new Uint8Array(32);
  const avc1Entry = mp4Box(
    'avc1',
    new Uint8Array(6),
    u16(1),
    u16(0),
    u16(0),
    new Uint8Array(12),
    u16(width),
    u16(height),
    u32(0x00480000),
    u32(0x00480000),
    u32(0),
    u16(1),
    compressorName,
    u16(0x0018),
    u16(0xffff),
    avcCBox
  );
  const stsd = mp4FullBox('stsd', 0, 0, u32(1), avc1Entry);

  const stts = mp4FullBox('stts', 0, 0, u32(1), u32(samples.length), u32(sampleDelta));
  const stss = mp4FullBox(
    'stss',
    0,
    0,
    u32(syncSampleNumbers.length),
    ...syncSampleNumbers.map((n) => u32(n))
  );
  const stsc = mp4FullBox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1));
  const stsz = mp4FullBox(
    'stsz',
    0,
    0,
    u32(0),
    u32(sampleSizes.length),
    ...sampleSizes.map((sz) => u32(sz))
  );
  const stco = mp4FullBox(
    'stco',
    0,
    0,
    u32(sampleOffsets.length),
    ...sampleOffsets.map((off) => u32(off))
  );

  const stbl = mp4Box('stbl', stsd, stts, stss, stsc, stsz, stco);
  const minf = mp4Box('minf', vmhd, dinf, stbl);
  const mdia = mp4Box('mdia', mdhd, hdlr, minf);
  const trak = mp4Box('trak', tkhd, mdia);
  const moov = mp4Box('moov', mvhd, trak);

  return new Blob([ftyp, mdat, moov], { type: 'video/mp4' });
}

/* ═══════════════════════════════════════════════════════════════════════════
   Motion Easing & 4K UHD Broadcast Visual Effect Renderers
   ═══════════════════════════════════════════════════════════════════════════ */
function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function pickRandomDistinct<T>(pool: readonly T[], prev?: T): T {
  const candidates = prev && pool.length > 1 ? pool.filter((x) => x !== prev) : [...pool];
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function measureRelRect(boardEl: HTMLElement, targetEl: Element | null): NormalizedRect | null {
  if (!targetEl) return null;
  const br = boardEl.getBoundingClientRect();
  const tr = targetEl.getBoundingClientRect();
  if (br.width <= 0 || br.height <= 0 || tr.width <= 2 || tr.height <= 2) return null;
  const padX = 14 / BASE_TV_BOARD_W;
  const padY = 10 / BASE_TV_BOARD_H;
  const x = Math.max(0, (tr.left - br.left) / br.width - padX);
  const y = Math.max(0, (tr.top - br.top) / br.height - padY);
  const w = Math.min(1 - x, tr.width / br.width + padX * 2);
  const h = Math.min(1 - y, tr.height / br.height + padY * 2);
  return { x, y, w, h };
}

function drawSlideAtLocalTime(
  ctx: CanvasRenderingContext2D,
  slide: CapturedSlideAsset,
  localSec: number,
  outW: number,
  outH: number
): void {
  applyHighQualityCanvasSmoothing(ctx);
  const s = outW / BASE_TV_BOARD_W;
  const progress = clamp01(localSec / SLIDE_HOLD_SEC);
  ctx.save();

  // 1. 전체 배경 완만한 카메라 드리프트 (Ken Burns)
  const camScale = 1 + 0.022 * progress;
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.scale(camScale, camScale);
  ctx.translate(-outW / 2, -outH / 2);
  ctx.drawImage(slide.bgCanvas, 0, 0, outW, outH);

  // 은은한 스포트라이트 앰비언트 글로우 이동
  const glowX = outW * (0.62 + 0.14 * Math.sin(localSec * 1.4));
  const glowY = outH * (0.44 + 0.1 * Math.cos(localSec * 1.1));
  const rad = ctx.createRadialGradient(glowX, glowY, 10 * s, glowX, glowY, 340 * s);
  rad.addColorStop(0, 'rgba(255,255,255,0.13)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, outW, outH);

  // 2. 글씨 나타나는 효과 (Text Entrance: 0.08s ~ 0.72s)
  if (slide.headlineRect) {
    const hr = slide.headlineRect;
    const rx = hr.x * outW;
    const ry = hr.y * outH;
    const rw = hr.w * outW;
    const rh = hr.h * outH;
    const tp = clamp01((localSec - 0.06) / 0.62);
    const ep = easeOutCubic(tp);

    if (tp > 0) {
      ctx.save();
      if (slide.textEffect === 'wipe-right') {
        ctx.beginPath();
        ctx.rect(rx, ry - 12 * s, rw * ep, rh + 24 * s);
        ctx.clip();
        ctx.globalAlpha = clamp01(tp * 1.6);
        ctx.drawImage(slide.noProdCanvas, 0, (1 - ep) * 14 * s, outW, outH);
      } else if (slide.textEffect === 'curtain-center') {
        const curW = rw * ep;
        ctx.beginPath();
        ctx.rect(rx + (rw - curW) / 2, ry - 12 * s, curW, rh + 24 * s);
        ctx.clip();
        ctx.drawImage(slide.noProdCanvas, 0, 0, outW, outH);
      } else if (slide.textEffect === 'zoom-settle') {
        ctx.beginPath();
        ctx.rect(rx - 20 * s, ry - 20 * s, rw + 40 * s, rh + 40 * s);
        ctx.clip();
        const sc = 1.12 - 0.12 * ep;
        const cx = rx + rw / 2;
        const cy = ry + rh / 2;
        ctx.globalAlpha = ep;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);
        ctx.drawImage(slide.noProdCanvas, 0, 0, outW, outH);
      } else {
        // rise-spring
        ctx.beginPath();
        ctx.rect(rx - 10 * s, ry - 24 * s, rw + 20 * s, rh + 48 * s);
        ctx.clip();
        ctx.globalAlpha = ep;
        const yOff = (1 - easeOutBack(tp)) * 26 * s;
        ctx.drawImage(slide.noProdCanvas, 0, yOff, outW, outH);
      }
      ctx.restore();
    }
  }

  // 3. 제품 실사 누끼 움직이는 효과 (Product Entrance + Continuous Levitation/Float)
  if (slide.products.length > 0) {
    slide.products.forEach((prod, idx) => {
      const pr = prod.rect;
      const px = pr.x * outW;
      const py = pr.y * outH;
      const pw = pr.w * outW;
      const ph = pr.h * outH;

      const delay = 0.16 + idx * 0.1;
      const enterP = clamp01((localSec - delay) / 0.62);
      if (enterP <= 0) return;

      const spring = easeOutBack(enterP);
      let floatDx = 0;
      let floatDy = 0;
      let floatSc = 1;

      if (slide.floatEffect === 'levitate-glow') {
        floatDy = Math.sin((localSec - delay) * 2.5 + idx) * 9 * s;
        floatSc = 1 + Math.sin((localSec - delay) * 2.5) * 0.018;
      } else if (slide.floatEffect === 'pendulum-drift') {
        floatDx = Math.sin((localSec - delay) * 1.9 + idx) * 10 * s;
        floatDy = Math.cos((localSec - delay) * 2.2) * 6 * s;
      } else if (slide.floatEffect === 'zoom-breathe') {
        floatSc = 1 + Math.sin((localSec - delay) * 2.8 + idx) * 0.036;
      } else {
        floatDx = Math.cos((localSec - delay) * 2.1 + idx) * 7 * s;
        floatDy = Math.sin((localSec - delay) * 2.6 + idx) * 8 * s;
      }

      const cx = px + pw / 2 + floatDx;
      const cy = py + ph / 2 + floatDy + (1 - easeOutCubic(enterP)) * 34 * s;
      const totalScale = (0.82 + 0.18 * spring) * floatSc;

      // 바닥 다이나믹 그림자
      ctx.save();
      ctx.globalAlpha = 0.24 * clamp01(enterP);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(
        px + pw / 2 + floatDx * 0.4,
        py + ph + 6 * s,
        Math.max(24 * s, pw * 0.36 * (1 - (floatDy / s) * 0.008)),
        10 * s,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      applyHighQualityCanvasSmoothing(ctx);
      ctx.globalAlpha = clamp01(enterP * 1.5);
      ctx.translate(cx, cy);
      ctx.scale(prod.flip ? -totalScale : totalScale, totalScale);
      ctx.drawImage(prod.img, -pw / 2, -ph / 2, pw, ph);
      ctx.restore();
    });
  } else {
    // 제품 실사가 없는 시안은 전체 시안의 중앙 오브제까지 자연스럽게 페이드인
    const pFade = easeOutCubic(clamp01((localSec - 0.18) / 0.55));
    if (pFade > 0) {
      ctx.save();
      ctx.globalAlpha = pFade;
      ctx.drawImage(slide.fullCanvas, 0, 0, outW, outH);
      ctx.restore();
    }
  }

  // 4. 가격 · 핵심 혜택 강조되는 효과 (Hero Price Spring Pop + Periodic Pulse + Light Sheen)
  if (slide.priceRect) {
    const gr = slide.priceRect;
    const gx = gr.x * outW;
    const gy = gr.y * outH;
    const gw = gr.w * outW;
    const gh = gr.h * outH;

    const popP = clamp01((localSec - 0.42) / 0.52);
    if (popP > 0) {
      const popSpring = easeOutBack(popP);
      // 1.7초 이후 리드미컬 강조 펄스
      const pulseWave =
        localSec > 1.35 ? Math.max(0, Math.sin((localSec - 1.35) * 4.2)) : 0;
      const emphScale =
        slide.emphasisEffect === 'heartbeat-pop' || slide.emphasisEffect === 'double-bounce'
          ? (0.76 + 0.24 * popSpring) * (1 + pulseWave * 0.048)
          : (0.82 + 0.18 * popSpring) * (1 + pulseWave * 0.025);

      const gcx = gx + gw / 2;
      const gcy = gy + gh / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(gx - 28 * s, gy - 24 * s, gw + 56 * s, gh + 48 * s);
      ctx.clip();
      ctx.globalAlpha = clamp01(popP * 1.8);
      ctx.translate(gcx, gcy);
      ctx.scale(emphScale, emphScale);
      ctx.translate(-gcx, -gcy);
      ctx.drawImage(slide.noProdCanvas, 0, 0, outW, outH);

      // 대각선 골드·화이트 광택 스윕 (Specular Sheen)
      const sheenCycle = ((localSec - 0.9) % 1.9) / 1.1;
      if (localSec > 0.9 && sheenCycle >= 0 && sheenCycle <= 1) {
        const sx = gx - gw * 0.35 + gw * 1.7 * easeInOutCubic(sheenCycle);
        const grad = ctx.createLinearGradient(sx - 65 * s, gy, sx + 65 * s, gy + gh);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,250,220,0.58)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx - 10 * s, gy - 10 * s, gw + 20 * s, gh + 20 * s);
      }
      ctx.restore();

      // 네온/골드 테두리 링 강조 파동
      if (slide.emphasisEffect === 'neon-ring' && pulseWave > 0.1) {
        ctx.save();
        ctx.strokeStyle = slide.accentColor;
        ctx.lineWidth = 3.5 * s;
        ctx.globalAlpha = pulseWave * 0.55;
        ctx.strokeRect(
          gx - 6 * s * pulseWave,
          gy - 6 * s * pulseWave,
          gw + 12 * s * pulseWave,
          gh + 12 * s * pulseWave
        );
        ctx.restore();
      }
    }
  }

  ctx.restore();
  ctx.restore();
}

function drawSceneTransition(
  ctx: CanvasRenderingContext2D,
  fromSlide: CapturedSlideAsset,
  toSlide: CapturedSlideAsset,
  fromLocalSec: number,
  toLocalSec: number,
  tNorm: number,
  offA: HTMLCanvasElement,
  offB: HTMLCanvasElement,
  outW: number,
  outH: number
): void {
  const s = outW / BASE_TV_BOARD_W;
  const ctxA = offA.getContext('2d')!;
  const ctxB = offB.getContext('2d')!;
  applyHighQualityCanvasSmoothing(ctx);
  applyHighQualityCanvasSmoothing(ctxA);
  applyHighQualityCanvasSmoothing(ctxB);

  ctxA.clearRect(0, 0, outW, outH);
  ctxB.clearRect(0, 0, outW, outH);

  drawSlideAtLocalTime(ctxA, fromSlide, fromLocalSec, outW, outH);
  drawSlideAtLocalTime(ctxB, toSlide, toLocalSec, outW, outH);

  const p = easeInOutCubic(tNorm);
  const tr = fromSlide.transitionOut;

  ctx.clearRect(0, 0, outW, outH);

  if (tr === 'whip-left') {
    const shift = Math.round(p * outW);
    ctx.drawImage(offA, -shift, 0);
    ctx.drawImage(offB, outW - shift, 0);
    ctx.fillStyle = toSlide.accentColor;
    ctx.fillRect(outW - shift - Math.round(6 * s), 0, Math.round(12 * s), outH);
    return;
  }

  if (tr === 'editorial-lift') {
    const shiftY = Math.round(p * outH);
    ctx.drawImage(offA, 0, -Math.round(shiftY * 0.35));
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(offB, 0, outH - shiftY);
    return;
  }

  if (tr === 'diagonal-slash') {
    ctx.drawImage(offA, 0, 0);
    const over = 260 * s;
    const slant = 240 * s;
    const sweep = -over + p * (outW + over * 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sweep, 0);
    ctx.lineTo(sweep - slant, outH);
    ctx.lineTo(0, outH);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(offB, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = toSlide.goldColor;
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(sweep, 0);
    ctx.lineTo(sweep - slant, outH);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tr === 'circle-iris') {
    ctx.drawImage(offA, 0, 0);
    const maxR = Math.hypot(outW, outH) * 0.75;
    ctx.save();
    ctx.beginPath();
    ctx.arc(outW * 0.62, outH * 0.5, Math.max(1, p * maxR), 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(offB, 0, 0);
    ctx.restore();
    return;
  }

  // zoom-through
  ctx.save();
  const sOut = 1 + p * 0.18;
  ctx.globalAlpha = 1 - p;
  ctx.translate(outW / 2, outH / 2);
  ctx.scale(sOut, sOut);
  ctx.translate(-outW / 2, -outH / 2);
  ctx.drawImage(offA, 0, 0);
  ctx.restore();

  ctx.save();
  const sIn = 0.88 + p * 0.12;
  ctx.globalAlpha = p;
  ctx.translate(outW / 2, outH / 2);
  ctx.scale(sIn, sIn);
  ctx.translate(-outW / 2, -outH / 2);
  ctx.drawImage(offB, 0, 0);
  ctx.restore();
}

const TEXT_EFFECTS: readonly TextEntranceEffect[] = [
  'wipe-right',
  'rise-spring',
  'curtain-center',
  'zoom-settle',
];
const FLOAT_EFFECTS: readonly FloatMotionEffect[] = [
  'levitate-glow',
  'pendulum-drift',
  'zoom-breathe',
  'orbit-aura',
];
const EMPHASIS_EFFECTS: readonly EmphasisEffect[] = [
  'gold-sheen',
  'heartbeat-pop',
  'neon-ring',
  'double-bounce',
];
const TRANSITION_EFFECTS: readonly TransitionEffect[] = [
  'whip-left',
  'diagonal-slash',
  'zoom-through',
  'circle-iris',
  'editorial-lift',
];

async function captureSlideLayers(
  boardEl: HTMLElement,
  spec: StorePopSpec,
  renderScale: number,
  prevEffects: {
    t?: TextEntranceEffect;
    f?: FloatMotionEffect;
    e?: EmphasisEffect;
    tr?: TransitionEffect;
  }
): Promise<CapturedSlideAsset> {
  await waitForBoardFontsAndImages(boardEl);

  const th = MONTHLY_THEMES_12.find((m) => m.m === spec.month) || MONTHLY_THEMES_12[0];

  const headlineEl = boardEl.querySelector('[data-pop-role="headline"]') as HTMLElement | null;
  const priceEl = boardEl.querySelector('[data-pop-role="hero-price"]') as HTMLElement | null;
  const prodImgs = Array.from(
    boardEl.querySelectorAll('img[data-pop-role="product-img"]')
  ) as HTMLImageElement[];

  const headlineRect = measureRelRect(boardEl, headlineEl);
  const priceRect = measureRelRect(boardEl, priceEl);

  const products: FloatingProductSprite[] = [];
  for (const imgEl of prodImgs) {
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      const r = measureRelRect(boardEl, imgEl);
      if (r) {
        const flip = (imgEl.style.transform || '').includes('scaleX(-1)');
        products.push({ img: imgEl, rect: r, flip });
      }
    }
  }

  const filterNoPrint = (node: HTMLElement) => {
    if (node instanceof HTMLElement && node.classList.contains('no-print')) return false;
    return true;
  };

  const captureOpts = {
    width: BASE_TV_BOARD_W,
    height: BASE_TV_BOARD_H,
    pixelRatio: renderScale,
    quality: 1,
    cacheBust: true,
    filter: filterNoPrint as (node: Node) => boolean,
  };

  // 1) 전체 정적 4K UHD 벡터 래스터 캔버스
  const fullCanvas = await toCanvas(boardEl, captureOpts);

  // 2) 제품 실사만 숨긴 4K UHD 캔버스 (제목·가격 클리핑 복원용)
  const savedProdVis = prodImgs.map((el) => el.style.visibility);
  prodImgs.forEach((el) => {
    el.style.visibility = 'hidden';
  });

  const noProdCanvas = await toCanvas(boardEl, captureOpts);

  // 3) 제목·제품·가격을 모두 숨긴 순수 4K UHD 배경 캔버스
  const savedHeadVis = headlineEl?.style.visibility || '';
  const savedPriceVis = priceEl?.style.visibility || '';
  if (headlineEl) headlineEl.style.visibility = 'hidden';
  if (priceEl) priceEl.style.visibility = 'hidden';

  const bgCanvas = await toCanvas(boardEl, captureOpts);

  // 원상 복구
  if (headlineEl) headlineEl.style.visibility = savedHeadVis;
  if (priceEl) priceEl.style.visibility = savedPriceVis;
  prodImgs.forEach((el, idx) => {
    el.style.visibility = savedProdVis[idx];
  });

  const textEffect = pickRandomDistinct(TEXT_EFFECTS, prevEffects.t);
  const floatEffect = pickRandomDistinct(FLOAT_EFFECTS, prevEffects.f);
  const emphasisEffect = pickRandomDistinct(EMPHASIS_EFFECTS, prevEffects.e);
  const transitionOut = pickRandomDistinct(TRANSITION_EFFECTS, prevEffects.tr);

  prevEffects.t = textEffect;
  prevEffects.f = floatEffect;
  prevEffects.e = emphasisEffect;
  prevEffects.tr = transitionOut;

  return {
    bgCanvas,
    noProdCanvas,
    fullCanvas,
    headlineRect,
    priceRect,
    products,
    accentColor: th.accent,
    goldColor: th.gold,
    textEffect,
    floatEffect,
    emphasisEffect,
    transitionOut,
  };
}

export async function exportStorePopTvMotionMp4(params: {
  specs: StorePopSpec[];
  mountSlideAndGetBoard: (spec: StorePopSpec) => Promise<HTMLElement>;
  onProgress?: (prog: TvVideoExportProgress) => void;
}): Promise<{ blob: Blob; filename: string; resolutionLabel: string }> {
  const { specs, mountSlideAndGetBoard, onProgress } = params;
  const targetSpecs = specs.length > 0 ? specs : [];
  if (targetSpecs.length === 0) {
    throw new Error('영상으로 만들 시안이 없습니다.');
  }

  const GlobalVideoEncoder = (window as unknown as { VideoEncoder?: typeof VideoEncoder })
    .VideoEncoder;
  const GlobalVideoFrame = (window as unknown as { VideoFrame?: typeof VideoFrame }).VideoFrame;

  const target = await resolveBestVideoEncodeTarget(GlobalVideoEncoder);
  const outW = target.width;
  const outH = target.height;

  const capturedSlides: CapturedSlideAsset[] = [];
  const prevEffects: {
    t?: TextEntranceEffect;
    f?: FloatMotionEffect;
    e?: EmphasisEffect;
    tr?: TransitionEffect;
  } = {};

  for (let i = 0; i < targetSpecs.length; i++) {
    onProgress?.({
      phase: 'capturing',
      percent: Math.round(((i + 0.3) / targetSpecs.length) * 30),
      label: `${target.resolutionLabel} 초고화질 벡터 레이어 추출 중 (${i + 1}/${targetSpecs.length})...`,
    });
    const boardEl = await mountSlideAndGetBoard(targetSpecs[i]);
    const asset = await captureSlideLayers(
      boardEl,
      targetSpecs[i],
      target.renderScale,
      prevEffects
    );
    capturedSlides.push(asset);
  }

  const numTransitions = capturedSlides.length > 1 ? capturedSlides.length - 1 : 0;
  const totalSec =
    capturedSlides.length * SLIDE_HOLD_SEC + numTransitions * TRANSITION_SEC;
  const totalFrames = Math.max(FPS * 3, Math.round(totalSec * FPS));

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = outW;
  mainCanvas.height = outH;
  const mainCtx = mainCanvas.getContext('2d')!;
  applyHighQualityCanvasSmoothing(mainCtx);

  const offA = document.createElement('canvas');
  offA.width = outW;
  offA.height = outH;
  const offB = document.createElement('canvas');
  offB.width = outW;
  offB.height = outH;

  const renderFrameAt = (frameIndex: number) => {
    const tSec = frameIndex / FPS;
    mainCtx.fillStyle = '#0F172A';
    mainCtx.fillRect(0, 0, outW, outH);

    if (capturedSlides.length === 1) {
      drawSlideAtLocalTime(mainCtx, capturedSlides[0], tSec, outW, outH);
      return;
    }

    const segSpan = SLIDE_HOLD_SEC + TRANSITION_SEC;
    const rawIdx = Math.floor(tSec / segSpan);
    const slideIdx = Math.min(capturedSlides.length - 1, rawIdx);
    const localInSeg = tSec - slideIdx * segSpan;

    if (slideIdx < capturedSlides.length - 1 && localInSeg > SLIDE_HOLD_SEC) {
      const trNorm = clamp01((localInSeg - SLIDE_HOLD_SEC) / TRANSITION_SEC);
      drawSceneTransition(
        mainCtx,
        capturedSlides[slideIdx],
        capturedSlides[slideIdx + 1],
        SLIDE_HOLD_SEC,
        trNorm * 0.45,
        trNorm,
        offA,
        offB,
        outW,
        outH
      );
    } else {
      drawSlideAtLocalTime(
        mainCtx,
        capturedSlides[slideIdx],
        Math.min(SLIDE_HOLD_SEC, localInSeg),
        outW,
        outH
      );
    }
  };

  // Primary Path: WebCodecs VideoEncoder -> 정품 H.264 High Profile 4K UHD ISO-BMFF MP4
  if (GlobalVideoEncoder && GlobalVideoFrame && target.encoderConfig) {
    const encodedSamples: EncodedVideoSample[] = [];
    let decoderAvcC: Uint8Array | null = null;
    let fallbackSps: Uint8Array | null = null;
    let fallbackPps: Uint8Array | null = null;
    let encodeError: Error | null = null;

    const encoder = new GlobalVideoEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig?.description && !decoderAvcC) {
          const desc = meta.decoderConfig.description;
          decoderAvcC =
            desc instanceof ArrayBuffer
              ? new Uint8Array(desc)
              : new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength);
        }
        const rawBuf = new Uint8Array(chunk.byteLength);
        chunk.copyTo(rawBuf);
        const norm = normalizeH264SampleAndSpsPps(rawBuf);
        if (norm.sps) fallbackSps = norm.sps;
        if (norm.pps) fallbackPps = norm.pps;
        encodedSamples.push({
          data: norm.avccSample,
          isKey: chunk.type === 'key',
        });
      },
      error: (err) => {
        encodeError = err instanceof Error ? err : new Error(String(err));
      },
    });

    encoder.configure(target.encoderConfig);

    for (let f = 0; f < totalFrames; f++) {
      if (encodeError) throw encodeError;
      renderFrameAt(f);

      const timestampUs = Math.round((f * 1_000_000) / FPS);
      const durationUs = Math.round(1_000_000 / FPS);
      const vf = new GlobalVideoFrame(mainCanvas, {
        timestamp: timestampUs,
        duration: durationUs,
      });
      encoder.encode(vf, { keyFrame: f % FPS === 0 });
      vf.close();

      // 4K UHD 프레임 인코딩 큐 과부하 방지 (VRAM 백프레셔 드레인)
      if (encoder.encodeQueueSize > 6) {
        let guard = 0;
        while (encoder.encodeQueueSize > 3 && !encodeError && guard < 120) {
          await new Promise((r) => window.setTimeout(r, 5));
          guard++;
        }
      }

      if (f % 8 === 0) {
        onProgress?.({
          phase: 'encoding',
          percent: 30 + Math.round((f / totalFrames) * 62),
          label: `${target.resolutionLabel} 초고화질 MP4 인코딩 중 (${Math.round(
            (f / totalFrames) * 100
          )}%)...`,
        });
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }

    await encoder.flush();
    encoder.close();

    if (encodeError) throw encodeError;

    const finalAvcC =
      decoderAvcC ||
      (fallbackSps && fallbackPps
        ? buildAvcCPayloadFromSpsPps(fallbackSps, fallbackPps)
        : null);

    if (finalAvcC && encodedSamples.length > 0) {
      onProgress?.({
        phase: 'muxing',
        percent: 96,
        label: `${target.resolutionLabel} MP4 파일 패키징 마무리 중...`,
      });
      const mp4Blob = muxH264SamplesToMp4(
        encodedSamples,
        finalAvcC,
        outW,
        outH,
        FPS
      );
      const branch = targetSpecs[0]?.store?.branchName || '하이마트';
      const filename = `[매장TV_${target.resolutionTag}_모션POP]_${branch}_${targetSpecs.length}편_${new Date()
        .toISOString()
        .slice(0, 10)}.mp4`;
      return {
        blob: mp4Blob,
        filename,
        resolutionLabel: target.resolutionLabel,
      };
    }
  }

  // Fallback Path: MediaRecorder 고비트레이트 스트림 녹화 (구형 브라우저 호환)
  const stream = mainCanvas.captureStream(FPS);
  const mimeCandidates = [
    'video/mp4;codecs=avc1.640033',
    'video/mp4;codecs=avc1.640028',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=h264',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find(
      (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
    ) || '';

  const chunks: BlobPart[] = [];
  const recorder = chosenMime
    ? new MediaRecorder(stream, {
        mimeType: chosenMime,
        videoBitsPerSecond: target.bitrate,
      })
    : new MediaRecorder(stream, { videoBitsPerSecond: target.bitrate });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: 'video/mp4' }));
    };
  });

  recorder.start(200);
  for (let f = 0; f < totalFrames; f++) {
    renderFrameAt(f);
    if (f % 8 === 0) {
      onProgress?.({
        phase: 'encoding',
        percent: 30 + Math.round((f / totalFrames) * 66),
        label: `${target.resolutionLabel} 고화질 모션 녹화 중 (${Math.round(
          (f / totalFrames) * 100
        )}%)...`,
      });
    }
    await new Promise((r) => window.setTimeout(r, Math.round(1000 / FPS)));
  }
  recorder.stop();
  stream.getTracks().forEach((tr) => tr.stop());

  const blob = await stopPromise;
  const branch = targetSpecs[0]?.store?.branchName || '하이마트';
  const filename = `[매장TV_${target.resolutionTag}_모션POP]_${branch}_${targetSpecs.length}편_${new Date()
    .toISOString()
    .slice(0, 10)}.mp4`;
  return {
    blob,
    filename,
    resolutionLabel: target.resolutionLabel,
  };
}
