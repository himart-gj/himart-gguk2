import React from 'react';
import {
  ExplainBlockStyleOverride,
  ExplainChecklistQaBlock,
  ExplainDirectionArrowSvg,
  ExplainFeatureGridBlock,
  ExplainFooterWayfindingBlock,
  ExplainFreeVisualMediaBlock,
  ExplainHeroHeaderBlock,
  ExplainLandscapeLayoutMode,
  ExplainMasterFrameCode,
  ExplainModularBlock,
  ExplainPosterTypographyBlock,
  ExplainBigMetricBlock,
  ExplainStepFlowBlock,
  ExplainVectorGraphic,
  ExplainVisualSpotlightBlock,
  ExplainVsCompareBlock,
  createInitialExplainModularBlocks,
  ExplainBubbleTailDir,
  ExplainFreeformTiltLevel,
  isExplainBlockMeaningful,
  isFreeformExplainFrame,
  resolveBlockTextStyle,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import {
  getContrastRatio,
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
import { buildDefaultExplainCanvasZones } from './storePopAiDesignCreator';
import {
  calcHeadlineFontPx,
  CustomExplainCanvasZone,
  CustomExplainCardStyle,
  CustomPopTemplateDef,
} from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

function blockIntrinsicWeight(blk: ExplainModularBlock, isWide: boolean): number {
  switch (blk.kind) {
    case 'hero_header':
      return isWide ? 1.05 : 1.18;
    case 'big_metric':
      return 1.12;
    case 'vs_compare':
      return isWide ? 1.45 : 1.62;
    case 'feature_grid': {
      const cnt = (blk.cards || []).filter(
        (c) =>
          isMeaningfulPopValue(c.title) ||
          isMeaningfulPopValue(c.desc) ||
          isMeaningfulPopValue(c.tag)
      ).length;
      return !isWide && cnt >= 4 ? 1.92 : 1.48;
    }
    case 'step_flow':
      return 1.32;
    case 'visual_spotlight':
      return 1.68;
    case 'checklist_qa': {
      const rCnt = Math.max(
        1,
        (blk.rows || []).filter(
          (r) => isMeaningfulPopValue(r.titleOrQ) || isMeaningfulPopValue(r.detailOrA)
        ).length
      );
      return 0.44 * rCnt + 0.35;
    }
    case 'poster_typography':
      return isWide ? 1.85 : 2.1;
    case 'free_visual_media':
      return isWide ? 1.75 : 1.95;
    case 'footer_wayfinding':
      return 0.62;
  }
}

type FreeformContourPass = 'cutline' | 'sticker_margin' | 'extrude_3d' | 'keyline' | 'foreground';

function buildPopArtBurstPath(W: number, H: number): string {
  const mx = Math.round(W * 0.052);
  const my = Math.round(H * 0.042);
  return [
    `M ${mx + 24} ${my + 12}`,
    `L ${Math.round(W * 0.49)} ${my - 6}`,
    `L ${W - mx - 20} ${my + 14}`,
    `L ${W - mx + 6} ${Math.round(H * 0.48)}`,
    `L ${W - mx - 16} ${H - my - 10}`,
    `L ${Math.round(W * 0.51)} ${H - my + 6}`,
    `L ${mx + 16} ${H - my - 14}`,
    `L ${mx - 6} ${Math.round(H * 0.51)}`,
    'Z',
  ].join(' ');
}

function buildCloudBubblePath(W: number, H: number, tailDir: ExplainBubbleTailDir): string {
  const x0 = Math.round(W * 0.064);
  const x1 = W - x0;
  const y0 = Math.round(H * 0.052);
  const y1 = H - Math.round(H * (tailDir === 'none' ? 0.054 : 0.082));
  const bTop = Math.round(H * 0.026);
  const bSide = Math.round(W * 0.032);

  const wSpan = x1 - x0;
  const hSpan = y1 - y0;

  const t1x = x0 + Math.round(wSpan * 0.33);
  const t2x = x0 + Math.round(wSpan * 0.67);
  const r1y = y0 + Math.round(hSpan * 0.33);
  const r2y = y0 + Math.round(hSpan * 0.67);

  let bottomSeg = [
    `Q ${x0 + Math.round(wSpan * 0.84)} ${y1 + bTop} ${t2x} ${y1}`,
    `Q ${x0 + Math.round(wSpan * 0.5)} ${y1 + Math.round(bTop * 1.18)} ${t1x} ${y1}`,
    `Q ${x0 + Math.round(wSpan * 0.16)} ${y1 + bTop} ${x0 + 28} ${y1 - 8}`,
  ].join(' ');

  if (tailDir === 'bottom_left') {
    const baseR = x0 + Math.round(wSpan * 0.34);
    const baseL = x0 + Math.round(wSpan * 0.20);
    const tipX = x0 + Math.round(wSpan * 0.12);
    const tipY = H - 22;
    bottomSeg = [
      `Q ${x0 + Math.round(wSpan * 0.84)} ${y1 + bTop} ${t2x} ${y1}`,
      `Q ${x0 + Math.round(wSpan * 0.5)} ${y1 + bTop} ${baseR} ${y1}`,
      `L ${tipX} ${tipY}`,
      `L ${baseL} ${y1 - 2}`,
      `Q ${x0 + Math.round(wSpan * 0.1)} ${y1 + Math.round(bTop * 0.6)} ${x0 + 28} ${y1 - 8}`,
    ].join(' ');
  } else if (tailDir === 'bottom_center') {
    const mid = Math.round(W * 0.5);
    bottomSeg = [
      `Q ${x0 + Math.round(wSpan * 0.84)} ${y1 + bTop} ${t2x} ${y1}`,
      `L ${mid + 34} ${y1}`,
      `L ${mid - 10} ${H - 20}`,
      `L ${mid - 30} ${y1}`,
      `L ${t1x} ${y1}`,
      `Q ${x0 + Math.round(wSpan * 0.16)} ${y1 + bTop} ${x0 + 28} ${y1 - 8}`,
    ].join(' ');
  } else if (tailDir === 'bottom_right') {
    const baseR = x0 + Math.round(wSpan * 0.80);
    const baseL = x0 + Math.round(wSpan * 0.66);
    const tipX = x0 + Math.round(wSpan * 0.88);
    const tipY = H - 22;
    bottomSeg = [
      `Q ${x0 + Math.round(wSpan * 0.9)} ${y1 + Math.round(bTop * 0.6)} ${baseR} ${y1 - 2}`,
      `L ${tipX} ${tipY}`,
      `L ${baseL} ${y1}`,
      `Q ${x0 + Math.round(wSpan * 0.5)} ${y1 + bTop} ${t1x} ${y1}`,
      `Q ${x0 + Math.round(wSpan * 0.16)} ${y1 + bTop} ${x0 + 28} ${y1 - 8}`,
    ].join(' ');
  }

  return [
    `M ${x0 + 28} ${y0 + 10}`,
    `Q ${x0 + Math.round(wSpan * 0.16)} ${y0 - bTop} ${t1x} ${y0}`,
    `Q ${x0 + Math.round(wSpan * 0.5)} ${y0 - Math.round(bTop * 1.22)} ${t2x} ${y0}`,
    `Q ${x0 + Math.round(wSpan * 0.84)} ${y0 - bTop} ${x1 - 28} ${y0 + 10}`,
    `Q ${x1 + bSide} ${y0 + Math.round(hSpan * 0.16)} ${x1} ${r1y}`,
    `Q ${x1 + Math.round(bSide * 1.15)} ${y0 + Math.round(hSpan * 0.5)} ${x1} ${r2y}`,
    `Q ${x1 + bSide} ${y0 + Math.round(hSpan * 0.84)} ${x1 - 28} ${y1 - 8}`,
    bottomSeg,
    `Q ${x0 - bSide} ${y0 + Math.round(hSpan * 0.84)} ${x0} ${r2y}`,
    `Q ${x0 - Math.round(bSide * 1.15)} ${y0 + Math.round(hSpan * 0.5)} ${x0} ${r1y}`,
    `Q ${x0 - bSide} ${y0 + Math.round(hSpan * 0.16)} ${x0 + 28} ${y0 + 10}`,
    'Z',
  ].join(' ');
}

function buildRoyalShieldPath(W: number, H: number): string {
  const mx = Math.round(W * 0.058);
  const topApexY = Math.round(H * 0.072);
  const shoulderY = Math.round(H * 0.122);
  const waistY = Math.round(H * 0.865);
  const bottomTipY = H - Math.round(H * 0.026);
  const midX = Math.round(W * 0.5);

  return [
    `M ${midX} ${topApexY}`,
    `Q ${W - mx - 64} ${topApexY + 2} ${W - mx - 22} ${shoulderY - 10}`,
    `Q ${W - mx + 6} ${shoulderY + 8} ${W - mx} ${shoulderY + 42}`,
    `L ${W - mx - 4} ${waistY}`,
    `Q ${W - mx - 12} ${H - Math.round(H * 0.055)} ${midX} ${bottomTipY}`,
    `Q ${mx + 12} ${H - Math.round(H * 0.055)} ${mx + 4} ${waistY}`,
    `L ${mx} ${shoulderY + 42}`,
    `Q ${mx - 6} ${shoulderY + 8} ${mx + 22} ${shoulderY - 10}`,
    `Q ${mx + 64} ${topApexY + 2} ${midX} ${topApexY}`,
    'Z',
  ].join(' ');
}

function buildBroadwayMarqueePath(W: number, H: number): string {
  const mx = Math.round(W * 0.058);
  const archBaseY = Math.round(H * 0.128);
  const archApexY = Math.round(H * 0.024);
  const midY = Math.round(H * 0.52);
  const notchR = 26;
  const botY = H - Math.round(H * 0.042);

  return [
    `M ${mx} ${archBaseY}`,
    `Q ${Math.round(W * 0.5)} ${archApexY} ${W - mx} ${archBaseY}`,
    `L ${W - mx} ${midY - notchR}`,
    `A ${notchR} ${notchR} 0 0 0 ${W - mx} ${midY + notchR}`,
    `L ${W - mx} ${botY - 26}`,
    `L ${W - mx - 26} ${botY}`,
    `L ${mx + 26} ${botY}`,
    `L ${mx} ${botY - 26}`,
    `L ${mx} ${midY + notchR}`,
    `A ${notchR} ${notchR} 0 0 0 ${mx} ${midY - notchR}`,
    'Z',
  ].join(' ');
}

function buildStarPolygonPoints(
  cx: number,
  cy: number,
  spikes: number,
  rOuter: number,
  rInner: number
): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const ang = (Math.PI * i) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push(`${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const StorePopArtboardSolution: React.FC<{
  ctx: ArtboardSharedCtx;
  customTemplate?: CustomPopTemplateDef | null;
  onUpdateCustomExplainZone?: (
    templateId: string,
    slotIndex: number,
    patch: Partial<CustomExplainCanvasZone>
  ) => void;
}> = ({ ctx, customTemplate, onUpdateCustomExplainZone }) => {
  const rawSvgUid = React.useId();
  const svgUid = rawSvgUid.replace(/[^a-zA-Z0-9_-]/g, '') || 'exp';
  const customExpDiecutShId = `custom_exp_diecut_sh_${svgUid}`;
  const expRoyalGoldId = `exp_royal_gold_${svgUid}`;
  const expStageGlowId = `exp_stage_glow_${svgUid}`;
  const expHalftoneDotsId = `exp_halftone_dots_${svgUid}`;
  const expDiecutShadowId = `exp_diecut_shadow_${svgUid}`;
  const {
    spec,
    theme,
    isWide,
    isDark,
    surfaceBg,
    inkColor,
    subColor,
    lineColor,
    titleColor,
    priceColor,
    headlineFontFamily,
    numberFontFamily,
    titleScale,
    priceScale,
    secStyle,
    baseBoardStyle,
    ornamentLayer,
    thumbnailMode,
    makeEdProps,
    renderFooter,
  } = ctx;

  const frame: ExplainMasterFrameCode =
    spec.solutionVariant === 'B' ||
    spec.solutionVariant === 'C' ||
    spec.solutionVariant === 'D' ||
    spec.solutionVariant === 'E' ||
    spec.solutionVariant === 'F' ||
    spec.solutionVariant === 'G' ||
    spec.solutionVariant === 'H' ||
    spec.solutionVariant === 'I' ||
    spec.solutionVariant === 'J'
      ? spec.solutionVariant
      : 'A';
  const isFreeform = isFreeformExplainFrame(frame);

  const sl = spec.solution;
  const rawBlocks = Array.isArray(sl.modularBlocks)
    ? sanitizeExplainModularBlocks(sl.modularBlocks)
    : createInitialExplainModularBlocks();

  const meaningfulBlocks = rawBlocks.filter(isExplainBlockMeaningful);
  const activeBlocks =
    meaningfulBlocks.length > 0
      ? meaningfulBlocks
      : thumbnailMode
      ? createInitialExplainModularBlocks()
      : [];

  const headerBg = theme.primary;
  const headerFg = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);
  const globalHeadScale =
    ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * titleScale;
  const globalBodyScale = (spec.sectorStyles?.body?.sizePct ?? 100) / 100;
  const globalPriceScale =
    ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * priceScale;

  // 블록 총량에 따른 자동 황금비율 밀도(Density) 스케일링 — 넘침 제로 & 여백 황금비 유지
  const totalWeight = activeBlocks.reduce(
    (acc, b) => acc + blockIntrinsicWeight(b, isWide),
    0
  );
  const rawDensity =
    totalWeight <= 3.4
      ? 1.07
      : totalWeight <= 4.7
      ? 0.98
      : Math.max(0.75, Number((4.55 / totalWeight).toFixed(3)));
  const density = customTemplate
    ? Number(
        Math.max(
          0.66,
          Math.min(
            0.86,
            rawDensity * (customTemplate.explainMeta?.isDieCutCanvas ? 0.77 : 0.83)
          )
        ).toFixed(3)
      )
    : isFreeform
    ? Number(Math.max(0.70, Math.min(0.97, rawDensity * 0.90)).toFixed(3))
    : rawDensity;

  // 가로 와이드형(A4 가로 / A3 가로)일 때 좌·우 38.2 : 61.8 황금분할 vs 상·하 와이드 파노라마 결정
  const heroBlocks = activeBlocks.filter((b) => b.kind === 'hero_header');
  const footerBlocks = activeBlocks.filter((b) => b.kind === 'footer_wayfinding');
  const middleBlocks = activeBlocks.filter(
    (b) => b.kind !== 'hero_header' && b.kind !== 'footer_wayfinding'
  );

  const requestedLandMode: ExplainLandscapeLayoutMode =
    sl.landscapeLayoutMode || 'auto';
  const useGoldenSplitInWide =
    isWide &&
    heroBlocks.length > 0 &&
    middleBlocks.length > 0 &&
    (requestedLandMode === 'golden_split' ||
      (requestedLandMode === 'auto' &&
        (middleBlocks.length >= 2 ||
          middleBlocks.some(
            (b) => b.kind === 'big_metric' || b.kind === 'checklist_qa'
          ))));

  // 좌우 38.2 : 61.8 황금분할 시 좌측 앵커 컬럼에 히어로 + (빅넘버 1개까지) 배치하여 무게중심 완성
  const leftAnchorExtras: ExplainModularBlock[] = [];
  const rightDetailBlocks: ExplainModularBlock[] = [];
  if (useGoldenSplitInWide) {
    let movedMetric = false;
    for (const mb of middleBlocks) {
      if (!movedMetric && mb.kind === 'big_metric' && middleBlocks.length >= 2) {
        leftAnchorExtras.push(mb);
        movedMetric = true;
      } else {
        rightDetailBlocks.push(mb);
      }
    }
  }

  const edBlock = (blockId: string, pathSuffix: string) =>
    makeEdProps('solution', `block::${blockId}::${pathSuffix}`);

  const customExplainCardMode: CustomExplainCardStyle | undefined = customTemplate
    ? customTemplate.explainMeta?.defaultCardStyle || 'glass_light'
    : undefined;
  const customIsDarkCanvas = Boolean(customTemplate?.explainMeta?.isDarkCanvas);
  const effectiveDefaultCardSurface =
    customExplainCardMode === 'glass_dark' ||
    (customExplainCardMode === 'pure_transparent' && customIsDarkCanvas)
      ? '#111827'
      : customExplainCardMode
      ? '#FFFFFF'
      : surfaceBg;

  const getBlockPalette = (ov?: ExplainBlockStyleOverride) => {
    const blkCardBg = ov?.cardBgHex || effectiveDefaultCardSurface;
    const blkCardDark = isDarkHexColor(blkCardBg);
    const blkInk =
      ov?.textHex ||
      (blkCardDark ? '#F8FAFC' : isDarkHexColor(surfaceBg) ? '#F8FAFC' : inkColor);
    const blkSub = blkCardDark
      ? '#CBD5E1'
      : ov?.textHex
      ? mixHexColors(ov.textHex, blkCardBg, 0.32)
      : subColor;
    const blkAccent = ov?.accentHex || priceColor;
    const blkLine = blkCardDark ? 'rgba(255,255,255,0.16)' : lineColor;
    return { blkCardBg, blkCardDark, blkInk, blkSub, blkAccent, blkLine };
  };

  /* ─────────────────────────────────────────────────────────────────
     8종 황금비율 블록 개별 렌더러
     ───────────────────────────────────────────────────────────────── */
  const renderHeroBlock = (
    blk: ExplainHeroHeaderBlock,
    inBannerHeader = false,
    compactColumn = false
  ) => {
    const ov = blk.styleOverride;
    const baseColor = inBannerHeader ? headerFg : titleColor;
    const pillBg = ov?.accentHex || (inBannerHeader ? theme.gold : priceColor);
    const pillFg = ensureReadableTextOnBg(
      inBannerHeader && isDarkHexColor(headerBg) ? '#0F172A' : '#FFFFFF',
      pillBg,
      4.3
    );
    const badgeBg = ov?.accentHex || priceColor;
    const badgeFg = ensureReadableTextOnBg('#FFFFFF', badgeBg, 4.2);

    const combinedLen =
      (blk.mainTitle || '').length + (blk.highlightPill || '').length;
    const rawHeadPx = calcHeadlineFontPx(
      `${blk.mainTitle} ${blk.highlightPill}`.trim() || '프리미엄 가이드',
      compactColumn ? 42 : isWide ? 46 : 52,
      compactColumn ? 25 : 28
    );
    const scaledHeadPx = Math.round(
      rawHeadPx *
        globalHeadScale *
        density *
        (combinedLen > 24 && !compactColumn ? 0.92 : 1)
    );

    const hasEyebrow = isMeaningfulPopValue(blk.eyebrow);
    const hasBadge = isMeaningfulPopValue(blk.keyMetricBadge);
    const hasTitle = isMeaningfulPopValue(blk.mainTitle);
    const hasPill = isMeaningfulPopValue(blk.highlightPill);
    const hasSub = isMeaningfulPopValue(blk.subDesc);

    return (
      <section
        key={blk.id}
        data-explain-block="hero_header"
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.round(8 * density)}px`,
        }}
      >
        {hasEyebrow && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              data-pop-sector="kicker"
              data-pop-sized="1"
              {...edBlock(blk.id, 'eyebrow')}
              style={secStyle('kicker', {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: frame === 'D' ? '5px 14px' : '4px 12px',
                borderRadius: frame === 'C' ? '6px' : '99px',
                background: inBannerHeader
                  ? 'rgba(255,255,255,0.16)'
                  : frame === 'D'
                  ? headerBg
                  : theme.surfaceTint,
                color: inBannerHeader
                  ? headerFg
                  : frame === 'D'
                  ? headerFg
                  : ensureReadableTextOnBg(
                      ov?.accentHex || headerBg,
                      theme.surfaceTint,
                      4.2
                    ),
                fontSize: `${Math.max(11, Math.round(13.5 * density))}px`,
                fontWeight: 900,
                letterSpacing: '0.05em',
              })}
            >
              {blk.eyebrow}
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: `${Math.round(16 * density)}px`,
          }}
        >
          {/* 매장 실물 POP 스타일 원형/실드 핵심 수치 엠블럼 (예: 20kg, LIVE, Q&A) */}
          {hasBadge && (
            <div
              style={{
                minWidth: `${Math.round((compactColumn ? 72 : 84) * density)}px`,
                height: `${Math.round((compactColumn ? 72 : 84) * density)}px`,
                padding: '0 12px',
                borderRadius: frame === 'C' ? '18px' : '999px',
                background: inBannerHeader ? '#FFFFFF' : badgeBg,
                color: inBannerHeader
                  ? ensureReadableTextOnBg(badgeBg, '#FFFFFF', 4.2)
                  : badgeFg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: numberFontFamily,
                fontSize: `${Math.max(
                  18,
                  Math.round(
                    (blk.keyMetricBadge.length >= 5 ? 21 : 27) * density
                  )
                )}px`,
                fontWeight: 900,
                letterSpacing: '-0.03em',
                boxShadow: '0 10px 24px rgba(15,23,42,0.16)',
                flexShrink: 0,
              }}
            >
              <span {...edBlock(blk.id, 'keyMetricBadge')}>
                {blk.keyMetricBadge}
              </span>
            </div>
          )}

          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: `${Math.round(8 * density)}px ${Math.round(12 * density)}px`,
            }}
          >
            {hasTitle && (
              <h1
                data-pop-role="headline"
                data-pop-sector="headline"
                data-pop-sized="1"
                {...edBlock(blk.id, 'mainTitle')}
                style={{
                  margin: 0,
                  lineHeight: 1.12,
                  letterSpacing: '-0.038em',
                  wordBreak: 'keep-all',
                  ...resolveBlockTextStyle(
                    ov,
                    'title',
                    scaledHeadPx,
                    baseColor,
                    headlineFontFamily,
                    900
                  ),
                }}
              >
                {blk.mainTitle}
              </h1>
            )}

            {hasPill && (
              <span
                data-pop-sector="headline"
                data-pop-sized="1"
                {...edBlock(blk.id, 'highlightPill')}
                style={{
                  display: 'inline-block',
                  padding: `${Math.round(6 * density)}px ${Math.round(
                    20 * density
                  )}px`,
                  borderRadius: frame === 'C' ? '12px' : '999px',
                  background: pillBg,
                  color: pillFg,
                  lineHeight: 1.15,
                  letterSpacing: '-0.03em',
                  wordBreak: 'keep-all',
                  boxShadow: '0 8px 20px rgba(15,23,42,0.14)',
                  ...resolveBlockTextStyle(
                    { ...ov, textHex: ov?.textHex || pillFg },
                    'title',
                    Math.round(scaledHeadPx * 0.88),
                    pillFg,
                    headlineFontFamily,
                    900
                  ),
                }}
              >
                {blk.highlightPill}
              </span>
            )}
          </div>

          {!hasBadge && blk.iconId && blk.iconId !== 'none' && (
            <ExplainVectorGraphic
              iconId={blk.iconId}
              accent={inBannerHeader ? headerFg : ov?.accentHex || priceColor}
              ink={baseColor}
              dark={inBannerHeader ? isDarkHexColor(headerBg) : isDark}
              sizePx={Math.round(54 * density)}
            />
          )}
        </div>

        {hasSub && (
          <p
            data-pop-sector="subhead"
            data-pop-sized="1"
            {...edBlock(blk.id, 'subDesc')}
            style={secStyle('subhead', {
              margin: 0,
              lineHeight: 1.38,
              wordBreak: 'keep-all',
              ...resolveBlockTextStyle(
                ov,
                'body',
                Math.round((compactColumn ? 15.5 : 17.5) * density),
                inBannerHeader
                  ? isDarkHexColor(headerBg)
                    ? 'rgba(255,255,255,0.88)'
                    : headerFg
                  : subColor,
                undefined,
                700
              ),
            })}
          >
            {blk.subDesc}
          </p>
        )}
      </section>
    );
  };

  const getCardContainerStyle = (
    ov?: ExplainBlockStyleOverride,
    emphasizeBorder = false
  ): React.CSSProperties => {
    const { blkCardBg, blkCardDark, blkAccent, blkLine } = getBlockPalette(ov);
    const radius = frame === 'C' ? '16px' : frame === 'D' ? '26px' : '22px';
    const border =
      frame === 'D'
        ? `2.5px solid ${emphasizeBorder ? blkAccent : headerBg}`
        : frame === 'C'
        ? `2px solid ${emphasizeBorder ? blkAccent : headerBg}`
        : emphasizeBorder
        ? `2px solid ${blkAccent}`
        : `1.5px solid ${blkLine}`;
    return {
      background: blkCardBg,
      borderRadius: radius,
      border,
      padding: `${Math.round(18 * density)}px ${Math.round(22 * density)}px`,
      boxShadow: blkCardDark
        ? '0 14px 32px rgba(0,0,0,0.28)'
        : frame === 'C'
        ? 'none'
        : '0 10px 28px rgba(15,23,42,0.06)',
    };
  };

  const renderBigMetricBlock = (blk: ExplainBigMetricBlock) => {
    const ov = blk.styleOverride;
    const { blkCardDark, blkInk, blkSub, blkAccent, blkLine } = getBlockPalette(ov);
    const hasSubMetric =
      isMeaningfulPopValue(blk.subMetricLabel) ||
      isMeaningfulPopValue(blk.subMetricValue);
    const numPx = Math.max(
      36,
      Math.round(
        (blk.bigValue.length >= 6 ? 72 : 102) * density * globalPriceScale
      )
    );

    return (
      <section
        key={blk.id}
        data-explain-block="big_metric"
        style={{
          ...getCardContainerStyle(ov, true),
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.round(10 * density)}px`,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: hasSubMetric ? '1.618fr 1fr' : '1fr',
            alignItems: 'center',
            gap: `${Math.round(18 * density)}px`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(blk.prefixLabel) && (
                <span
                  {...edBlock(blk.id, 'prefixLabel')}
                  style={resolveBlockTextStyle(
                    ov,
                    'title',
                    Math.round(22 * density),
                    blkInk,
                    headlineFontFamily,
                    900
                  )}
                >
                  {blk.prefixLabel}
                </span>
              )}
              {isMeaningfulPopValue(blk.bigValue) && (
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...edBlock(blk.id, 'bigValue')}
                  style={{
                    fontFamily: ov?.fontId
                      ? resolveBlockTextStyle(ov, 'title', numPx, blkAccent).fontFamily
                      : numberFontFamily,
                    fontSize: `${Math.round(numPx * ((ov?.titleSizePct ?? 100) / 100))}px`,
                    fontWeight: 900,
                    lineHeight: 0.9,
                    letterSpacing: '-0.045em',
                    color: blkAccent,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {blk.bigValue}
                </span>
              )}
              {isMeaningfulPopValue(blk.unitText) && (
                <span
                  {...edBlock(blk.id, 'unitText')}
                  style={resolveBlockTextStyle(
                    ov,
                    'title',
                    Math.round(30 * density),
                    blkInk,
                    headlineFontFamily,
                    900
                  )}
                >
                  {blk.unitText}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {isMeaningfulPopValue(blk.rightBadge) && (
                <span
                  {...edBlock(blk.id, 'rightBadge')}
                  style={{
                    padding: '6px 15px',
                    borderRadius: '99px',
                    background: blkAccent,
                    color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.2),
                    fontSize: `${Math.round(14.5 * density)}px`,
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {blk.rightBadge}
                </span>
              )}
              {blk.iconId !== 'none' && (
                <ExplainVectorGraphic
                  iconId={blk.iconId}
                  accent={blkAccent}
                  ink={blkInk}
                  dark={blkCardDark}
                  sizePx={Math.round(46 * density)}
                />
              )}
            </div>
          </div>

          {hasSubMetric && (
            <div
              style={{
                paddingLeft: `${Math.round(18 * density)}px`,
                borderLeft: `2px solid ${blkLine}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              {isMeaningfulPopValue(blk.subMetricLabel) && (
                <span
                  {...edBlock(blk.id, 'subMetricLabel')}
                  style={resolveBlockTextStyle(
                    ov,
                    'body',
                    Math.round(13.5 * density),
                    blkSub,
                    undefined,
                    800
                  )}
                >
                  {blk.subMetricLabel}
                </span>
              )}
              {isMeaningfulPopValue(blk.subMetricValue) && (
                <span
                  {...edBlock(blk.id, 'subMetricValue')}
                  style={resolveBlockTextStyle(
                    ov,
                    'title',
                    Math.round(25 * density),
                    blkInk,
                    numberFontFamily,
                    900
                  )}
                >
                  {blk.subMetricValue}
                </span>
              )}
            </div>
          )}
        </div>

        {isMeaningfulPopValue(blk.caption) && (
          <div
            {...edBlock(blk.id, 'caption')}
            style={{
              paddingTop: `${Math.round(8 * density)}px`,
              borderTop: `1px dashed ${blkLine}`,
              wordBreak: 'keep-all',
              ...resolveBlockTextStyle(
                ov,
                'body',
                Math.round(14.5 * density * globalBodyScale),
                blkSub,
                undefined,
                700
              ),
            }}
          >
            {blk.caption}
          </div>
        )}
      </section>
    );
  };

  const renderVsCompareBlock = (blk: ExplainVsCompareBlock) => {
    const ov = blk.styleOverride;
    const { blkCardBg, blkCardDark, blkInk, blkSub, blkAccent, blkLine } =
      getBlockPalette(ov);
    const hasLeft =
      isMeaningfulPopValue(blk.leftTitle) ||
      isMeaningfulPopValue(blk.leftDesc) ||
      isMeaningfulPopValue(blk.leftTag);
    const hasRight =
      isMeaningfulPopValue(blk.rightTitle) ||
      isMeaningfulPopValue(blk.rightDesc) ||
      isMeaningfulPopValue(blk.rightTag);

    return (
      <section
        key={blk.id}
        data-explain-block="vs_compare"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.round(10 * density)}px`,
        }}
      >
        {isMeaningfulPopValue(blk.sectionLabel) && (
          <div
            {...edBlock(blk.id, 'sectionLabel')}
            style={resolveBlockTextStyle(
              ov,
              'body',
              Math.round(14.5 * density),
              titleColor,
              headlineFontFamily,
              900
            )}
          >
            ▪ {blk.sectionLabel}
          </div>
        )}

        <div
          style={{
            flex: 1,
            position: 'relative',
            display: 'grid',
            gridTemplateColumns:
              hasLeft && hasRight ? '1fr 1.12fr' : '1fr',
            gap: `${Math.round(16 * density)}px`,
            alignItems: 'stretch',
          }}
        >
          {/* 좌측: 기존 일반 방식 / 시공 전 */}
          {hasLeft && (
            <div
              style={{
                background: blkCardDark
                  ? 'rgba(255,255,255,0.03)'
                  : mixHexColors(blkCardBg, '#64748B', 0.05),
                borderRadius: frame === 'C' ? '16px' : '22px',
                border: `1.5px dashed ${blkLine}`,
                padding: `${Math.round(16 * density)}px ${Math.round(
                  18 * density
                )}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: `${Math.round(10 * density)}px`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                {isMeaningfulPopValue(blk.leftTag) && (
                  <span
                    {...edBlock(blk.id, 'leftTag')}
                    style={{
                      padding: '4px 12px',
                      borderRadius: '99px',
                      background: blkCardDark ? '#334155' : '#E2E8F0',
                      color: blkCardDark ? '#CBD5E1' : '#475569',
                      fontSize: `${Math.round(12.5 * density)}px`,
                      fontWeight: 900,
                    }}
                  >
                    {blk.leftTag}
                  </span>
                )}
              </div>

              {blk.leftIconId !== 'none' && (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
                  <ExplainVectorGraphic
                    iconId={blk.leftIconId}
                    accent="#64748B"
                    ink={blkInk}
                    dark={blkCardDark}
                    sizePx={Math.round(58 * density)}
                  />
                </div>
              )}

              <div>
                {isMeaningfulPopValue(blk.leftTitle) && (
                  <div
                    {...edBlock(blk.id, 'leftTitle')}
                    style={{
                      lineHeight: 1.24,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'title',
                        Math.round(22 * density),
                        blkInk,
                        headlineFontFamily,
                        900
                      ),
                    }}
                  >
                    {blk.leftTitle}
                  </div>
                )}
                {isMeaningfulPopValue(blk.leftDesc) && (
                  <div
                    {...edBlock(blk.id, 'leftDesc')}
                    style={{
                      marginTop: '5px',
                      lineHeight: 1.38,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'body',
                        Math.round(15 * density * globalBodyScale),
                        blkSub,
                        undefined,
                        700
                      ),
                    }}
                  >
                    {blk.leftDesc}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 중앙 연결 배지 */}
          {hasLeft && hasRight && isMeaningfulPopValue(blk.centerBadge) && (
            <div
              style={{
                position: 'absolute',
                left: '47.2%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 4,
                padding: '6px 12px',
                borderRadius: '99px',
                background: headerBg,
                color: headerFg,
                border: `3px solid ${theme.bg}`,
                fontSize: `${Math.round(12 * density)}px`,
                fontWeight: 900,
                letterSpacing: '0.03em',
                boxShadow: '0 8px 18px rgba(15,23,42,0.22)',
                whiteSpace: 'nowrap',
              }}
            >
              <span {...edBlock(blk.id, 'centerBadge')}>{blk.centerBadge}</span>
            </div>
          )}

          {/* 우측: 핵심 신기술 / 해결 SOLUTION (황금비율 강조 스테이지) */}
          {hasRight && (
            <div
              style={{
                background: blkCardBg,
                borderRadius: frame === 'C' ? '16px' : '22px',
                border: `2.5px solid ${blkAccent}`,
                padding: `${Math.round(16 * density)}px ${Math.round(
                  20 * density
                )}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: `${Math.round(10 * density)}px`,
                boxShadow: blkCardDark
                  ? '0 14px 32px rgba(0,0,0,0.34)'
                  : '0 12px 28px rgba(15,23,42,0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                {isMeaningfulPopValue(blk.rightTag) && (
                  <span
                    {...edBlock(blk.id, 'rightTag')}
                    style={{
                      padding: '4px 13px',
                      borderRadius: '99px',
                      background: blkAccent,
                      color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.2),
                      fontSize: `${Math.round(12.5 * density)}px`,
                      fontWeight: 900,
                    }}
                  >
                    ★ {blk.rightTag}
                  </span>
                )}
              </div>

              {blk.rightIconId !== 'none' && (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
                  <ExplainVectorGraphic
                    iconId={blk.rightIconId}
                    accent={blkAccent}
                    ink={blkInk}
                    dark={blkCardDark}
                    sizePx={Math.round(60 * density)}
                  />
                </div>
              )}

              <div>
                {isMeaningfulPopValue(blk.rightTitle) && (
                  <div
                    {...edBlock(blk.id, 'rightTitle')}
                    style={{
                      lineHeight: 1.24,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'title',
                        Math.round(23.5 * density),
                        ensureReadableTextOnBg(blkAccent, blkCardBg, 4.0),
                        headlineFontFamily,
                        900
                      ),
                    }}
                  >
                    {blk.rightTitle}
                  </div>
                )}
                {isMeaningfulPopValue(blk.rightDesc) && (
                  <div
                    {...edBlock(blk.id, 'rightDesc')}
                    style={{
                      marginTop: '5px',
                      lineHeight: 1.38,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'body',
                        Math.round(15.2 * density * globalBodyScale),
                        blkInk,
                        undefined,
                        750
                      ),
                    }}
                  >
                    {blk.rightDesc}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderFeatureGridBlock = (blk: ExplainFeatureGridBlock) => {
    const ov = blk.styleOverride;
    const { blkCardDark, blkInk, blkSub, blkAccent } = getBlockPalette(ov);
    const visCards = (blk.cards || [])
      .map((card, origIdx) => ({ card, origIdx }))
      .filter(
        ({ card }) =>
          isMeaningfulPopValue(card.tag) ||
          isMeaningfulPopValue(card.title) ||
          isMeaningfulPopValue(card.desc)
      );

    if (visCards.length === 0 && !isMeaningfulPopValue(blk.sectionLabel)) {
      return null;
    }

    const colCount =
      visCards.length <= 1
        ? 1
        : visCards.length === 2
        ? 2
        : visCards.length === 3
        ? 3
        : isWide && !useGoldenSplitInWide
        ? 4
        : 2;

    return (
      <section
        key={blk.id}
        data-explain-block="feature_grid"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.round(10 * density)}px`,
        }}
      >
        {isMeaningfulPopValue(blk.sectionLabel) && (
          <div
            {...edBlock(blk.id, 'sectionLabel')}
            style={resolveBlockTextStyle(
              ov,
              'body',
              Math.round(14.5 * density),
              titleColor,
              headlineFontFamily,
              900
            )}
          >
            ▪ {blk.sectionLabel}
          </div>
        )}

        {visCards.length > 0 && (
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              gap: `${Math.round(13 * density)}px`,
              alignItems: 'stretch',
            }}
          >
            {visCards.map(({ card, origIdx }, renderIdx) => (
              <div
                key={card.id || origIdx}
                style={{
                  ...getCardContainerStyle(ov, origIdx === 0 && frame === 'B'),
                  position: 'relative',
                  overflow: 'hidden',
                  padding: `${Math.round(20 * density)}px ${Math.round(
                    22 * density
                  )}px`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: `${Math.round(14 * density)}px`,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: '16px',
                    bottom: '-10px',
                    fontFamily: numberFontFamily,
                    fontSize: `${Math.round((colCount >= 3 ? 64 : 82) * density)}px`,
                    fontWeight: 900,
                    lineHeight: 1,
                    color: blkInk,
                    opacity: blkCardDark ? 0.07 : 0.045,
                    pointerEvents: 'none',
                  }}
                >
                  0{renderIdx + 1}
                </span>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  {isMeaningfulPopValue(card.tag) ? (
                    <span
                      {...edBlock(blk.id, `cards::${origIdx}::tag`)}
                      style={{
                        padding: '5px 13px',
                        borderRadius: '99px',
                        background: `${blkAccent}18`,
                        color: ensureReadableTextOnBg(
                          blkAccent,
                          getBlockPalette(ov).blkCardBg,
                          4.2
                        ),
                        fontSize: `${Math.round(13 * density)}px`,
                        fontWeight: 900,
                      }}
                    >
                      {card.tag}
                    </span>
                  ) : (
                    <span />
                  )}
                  {card.iconId !== 'none' && (
                    <ExplainVectorGraphic
                      iconId={card.iconId}
                      accent={blkAccent}
                      ink={blkInk}
                      dark={blkCardDark}
                      sizePx={Math.round((colCount >= 3 ? 44 : 52) * density)}
                    />
                  )}
                </div>

                <div
                  style={{
                    paddingTop: `${Math.round(10 * density)}px`,
                    borderTop: `1px solid ${getBlockPalette(ov).blkLine}`,
                  }}
                >
                  {isMeaningfulPopValue(card.title) && (
                    <div
                      {...edBlock(blk.id, `cards::${origIdx}::title`)}
                      style={{
                        lineHeight: 1.24,
                        wordBreak: 'keep-all',
                        ...resolveBlockTextStyle(
                          ov,
                          'title',
                          Math.round((colCount >= 3 ? 20 : 24) * density),
                          blkInk,
                          headlineFontFamily,
                          900
                        ),
                      }}
                    >
                      {card.title}
                    </div>
                  )}
                  {isMeaningfulPopValue(card.desc) && (
                    <div
                      {...edBlock(blk.id, `cards::${origIdx}::desc`)}
                      style={{
                        marginTop: '7px',
                        lineHeight: 1.42,
                        wordBreak: 'keep-all',
                        ...resolveBlockTextStyle(
                          ov,
                          'body',
                          Math.round((colCount >= 3 ? 14 : 15.8) * density * globalBodyScale),
                          blkSub,
                          undefined,
                          700
                        ),
                      }}
                    >
                      {card.desc}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderStepFlowBlock = (blk: ExplainStepFlowBlock) => {
    const ov = blk.styleOverride;
    const { blkCardDark, blkInk, blkSub, blkAccent } = getBlockPalette(ov);
    const visSteps = (blk.steps || [])
      .map((st, origIdx) => ({ st, origIdx }))
      .filter(
        ({ st }) =>
          isMeaningfulPopValue(st.stepBadge) ||
          isMeaningfulPopValue(st.title) ||
          isMeaningfulPopValue(st.desc)
      );

    if (visSteps.length === 0 && !isMeaningfulPopValue(blk.sectionLabel)) {
      return null;
    }

    return (
      <section
        key={blk.id}
        data-explain-block="step_flow"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `${Math.round(10 * density)}px`,
        }}
      >
        {isMeaningfulPopValue(blk.sectionLabel) && (
          <div
            {...edBlock(blk.id, 'sectionLabel')}
            style={resolveBlockTextStyle(
              ov,
              'body',
              Math.round(14.5 * density),
              titleColor,
              headlineFontFamily,
              900
            )}
          >
            ▪ {blk.sectionLabel}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, visSteps.length)}, minmax(0, 1fr))`,
            gap: `${Math.round(12 * density)}px`,
            alignItems: 'stretch',
          }}
        >
          {visSteps.map(({ st, origIdx }, renderIdx) => (
            <div
              key={st.id || origIdx}
              style={{
                ...getCardContainerStyle(ov, false),
                position: 'relative',
                padding: `${Math.round(15 * density)}px ${Math.round(16 * density)}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: `${Math.round(8 * density)}px`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                {isMeaningfulPopValue(st.stepBadge) ? (
                  <span
                    {...edBlock(blk.id, `steps::${origIdx}::stepBadge`)}
                    style={{
                      padding: '3.5px 11px',
                      borderRadius: '8px',
                      background: headerBg,
                      color: headerFg,
                      fontSize: `${Math.round(12 * density)}px`,
                      fontWeight: 900,
                    }}
                  >
                    {st.stepBadge}
                  </span>
                ) : (
                  <span />
                )}
                {st.iconId !== 'none' && (
                  <ExplainVectorGraphic
                    iconId={st.iconId}
                    accent={blkAccent}
                    ink={blkInk}
                    dark={blkCardDark}
                    sizePx={Math.round(36 * density)}
                  />
                )}
              </div>

              <div>
                {isMeaningfulPopValue(st.title) && (
                  <div
                    {...edBlock(blk.id, `steps::${origIdx}::title`)}
                    style={{
                      lineHeight: 1.24,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'title',
                        Math.round(18 * density),
                        blkInk,
                        headlineFontFamily,
                        900
                      ),
                    }}
                  >
                    {st.title}
                  </div>
                )}
                {isMeaningfulPopValue(st.desc) && (
                  <div
                    {...edBlock(blk.id, `steps::${origIdx}::desc`)}
                    style={{
                      marginTop: '4px',
                      lineHeight: 1.36,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'body',
                        Math.round(13 * density * globalBodyScale),
                        blkSub,
                        undefined,
                        700
                      ),
                    }}
                  >
                    {st.desc}
                  </div>
                )}
              </div>

              {renderIdx < visSteps.length - 1 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: '-11px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 3,
                    width: '20px',
                    height: '20px',
                    borderRadius: '99px',
                    background: blkAccent,
                    color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.0),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 900,
                  }}
                >
                  →
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderVisualSpotlightBlock = (blk: ExplainVisualSpotlightBlock) => {
    const ov = blk.styleOverride;
    const { blkCardDark, blkInk, blkSub, blkAccent, blkLine } = getBlockPalette(ov);
    const visPins = (blk.callouts || [])
      .map((pin, origIdx) => ({ pin, origIdx }))
      .filter(
        ({ pin }) =>
          isMeaningfulPopValue(pin.label) || isMeaningfulPopValue(pin.value)
      );

    return (
      <section
        key={blk.id}
        data-explain-block="visual_spotlight"
        style={{
          ...getCardContainerStyle(ov, true),
          flex: 1,
          display: 'grid',
          gridTemplateColumns: blk.imageUrl ? '0.92fr 1.08fr' : '1fr',
          gap: `${Math.round(18 * density)}px`,
          alignItems: 'center',
        }}
      >
        {blk.imageUrl && (
          <div
            style={{
              height: '100%',
              minHeight: `${Math.round(150 * density)}px`,
              maxHeight: `${Math.round(250 * density)}px`,
              borderRadius: '18px',
              background: blkCardDark ? 'rgba(255,255,255,0.04)' : theme.surfaceTint,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '12px',
              position: 'relative',
            }}
          >
            <img
              src={blk.imageUrl}
              alt={blk.spotlightTitle || blk.modelCode || '제품 비주얼'}
              style={{
                maxWidth: '94%',
                maxHeight: `${Math.round(220 * density)}px`,
                objectFit: 'contain',
                filter: 'drop-shadow(0 14px 22px rgba(15,23,42,0.2))',
              }}
            />
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.round(10 * density)}px` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isMeaningfulPopValue(blk.spotlightBadge) && (
              <span
                {...edBlock(blk.id, 'spotlightBadge')}
                style={{
                  padding: '3.5px 12px',
                  borderRadius: '99px',
                  background: blkAccent,
                  color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.2),
                  fontSize: `${Math.round(12 * density)}px`,
                  fontWeight: 900,
                }}
              >
                {blk.spotlightBadge}
              </span>
            )}
            {isMeaningfulPopValue(blk.modelCode) && (
              <code
                {...edBlock(blk.id, 'modelCode')}
                style={{
                  fontFamily: numberFontFamily,
                  fontSize: `${Math.round(13.5 * density)}px`,
                  fontWeight: 900,
                  color: blkSub,
                }}
              >
                {blk.modelCode}
              </code>
            )}
          </div>

          {isMeaningfulPopValue(blk.spotlightTitle) && (
            <div
              {...edBlock(blk.id, 'spotlightTitle')}
              style={{
                lineHeight: 1.2,
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'title',
                  Math.round(22 * density),
                  blkInk,
                  headlineFontFamily,
                  900
                ),
              }}
            >
              {blk.spotlightTitle}
            </div>
          )}

          {isMeaningfulPopValue(blk.spotlightDesc) && (
            <div
              {...edBlock(blk.id, 'spotlightDesc')}
              style={{
                lineHeight: 1.38,
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'body',
                  Math.round(14 * density * globalBodyScale),
                  blkSub,
                  undefined,
                  700
                ),
              }}
            >
              {blk.spotlightDesc}
            </div>
          )}

          {visPins.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: `${Math.round(7 * density)}px`,
                marginTop: '2px',
              }}
            >
              {visPins.map(({ pin, origIdx }) => (
                <div
                  key={pin.id || origIdx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: `${Math.round(7 * density)}px ${Math.round(12 * density)}px`,
                    borderRadius: '12px',
                    border: `1px solid ${blkLine}`,
                    background: blkCardDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(15,23,42,0.025)',
                  }}
                >
                  {pin.iconId !== 'none' && (
                    <ExplainVectorGraphic
                      iconId={pin.iconId}
                      accent={blkAccent}
                      ink={blkInk}
                      dark={blkCardDark}
                      sizePx={Math.round(30 * density)}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    {isMeaningfulPopValue(pin.label) && (
                      <span
                        {...edBlock(blk.id, `callouts::${origIdx}::label`)}
                        style={{
                          fontSize: `${Math.round(12.5 * density)}px`,
                          fontWeight: 800,
                          color: blkSub,
                        }}
                      >
                        {pin.label}
                      </span>
                    )}
                    {isMeaningfulPopValue(pin.value) && (
                      <span
                        {...edBlock(blk.id, `callouts::${origIdx}::value`)}
                        style={resolveBlockTextStyle(
                          ov,
                          'body',
                          Math.round(14.5 * density),
                          blkInk,
                          undefined,
                          900
                        )}
                      >
                        {pin.value}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderChecklistQaBlock = (blk: ExplainChecklistQaBlock) => {
    const ov = blk.styleOverride;
    const { blkInk, blkSub, blkAccent, blkLine } = getBlockPalette(ov);
    const visRows = (blk.rows || [])
      .map((row, origIdx) => ({ row, origIdx }))
      .filter(
        ({ row }) =>
          isMeaningfulPopValue(row.titleOrQ) ||
          isMeaningfulPopValue(row.detailOrA)
      );

    if (visRows.length === 0 && !isMeaningfulPopValue(blk.sectionLabel)) {
      return null;
    }

    const isQa = blk.mode === 'qa';

    return (
      <section
        key={blk.id}
        data-explain-block="checklist_qa"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.round(10 * density)}px`,
        }}
      >
        {isMeaningfulPopValue(blk.sectionLabel) && (
          <div
            {...edBlock(blk.id, 'sectionLabel')}
            style={resolveBlockTextStyle(
              ov,
              'body',
              Math.round(14.5 * density),
              titleColor,
              headlineFontFamily,
              900
            )}
          >
            ▪ {blk.sectionLabel}
          </div>
        )}

        <div
          style={{
            ...getCardContainerStyle(ov, false),
            padding: `${Math.round(14 * density)}px ${Math.round(20 * density)}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-around',
            gap: `${Math.round(11 * density)}px`,
            flex: 1,
          }}
        >
          {visRows.map(({ row, origIdx }, renderIdx) => (
            <div
              key={row.id || origIdx}
              style={{
                paddingTop: renderIdx === 0 ? 0 : `${Math.round(11 * density)}px`,
                borderTop: renderIdx === 0 ? 'none' : `1px solid ${blkLine}`,
                display: 'flex',
                alignItems: 'flex-start',
                gap: `${Math.round(12 * density)}px`,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  minWidth: isQa ? `${Math.round(34 * density)}px` : `${Math.round(24 * density)}px`,
                  height: `${Math.round(24 * density)}px`,
                  padding: isQa ? '0 7px' : 0,
                  borderRadius: isQa ? '8px' : '99px',
                  background: blkAccent,
                  color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.2),
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: numberFontFamily,
                  fontSize: `${Math.round(12.5 * density)}px`,
                  fontWeight: 900,
                  marginTop: '2px',
                  flexShrink: 0,
                }}
              >
                {isQa ? `Q${renderIdx + 1}` : '✓'}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                {isMeaningfulPopValue(row.titleOrQ) && (
                  <div
                    {...edBlock(blk.id, `rows::${origIdx}::titleOrQ`)}
                    style={{
                      lineHeight: 1.28,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'title',
                        Math.round(19.5 * density),
                        blkInk,
                        headlineFontFamily,
                        900
                      ),
                    }}
                  >
                    {row.titleOrQ}
                  </div>
                )}
                {isMeaningfulPopValue(row.detailOrA) && (
                  <div
                    {...edBlock(blk.id, `rows::${origIdx}::detailOrA`)}
                    style={{
                      marginTop: '4px',
                      lineHeight: 1.38,
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'body',
                        Math.round(15.2 * density * globalBodyScale),
                        blkSub,
                        undefined,
                        700
                      ),
                    }}
                  >
                    {isQa ? `A. ${row.detailOrA}` : row.detailOrA}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderFooterWayfindingBlock = (blk: ExplainFooterWayfindingBlock) => {
    const ov = blk.styleOverride;
    const barBg = ov?.cardBgHex || (frame === 'A' ? headerBg : headerBg);
    const barFg =
      ov?.textHex || ensureReadableTextOnBg('#FFFFFF', barBg, 4.5);
    const badgeBg = ov?.accentHex || theme.gold;
    const badgeFg = ensureReadableTextOnBg('#0F172A', badgeBg, 4.2);

    return (
      <section
        key={blk.id}
        data-explain-block="footer_wayfinding"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        {(isMeaningfulPopValue(blk.badgeText) ||
          isMeaningfulPopValue(blk.calloutText) ||
          blk.arrowDir !== 'none') && (
          <div
            style={{
              background: barBg,
              color: barFg,
              borderRadius: frame === 'C' ? '14px' : '20px',
              padding: `${Math.round(13 * density)}px ${Math.round(
                20 * density
              )}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                minWidth: 0,
                flex: 1,
              }}
            >
              {isMeaningfulPopValue(blk.badgeText) && (
                <span
                  {...edBlock(blk.id, 'badgeText')}
                  style={{
                    padding: '5px 13px',
                    borderRadius: '99px',
                    background: badgeBg,
                    color: badgeFg,
                    fontSize: `${Math.round(13 * density)}px`,
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {blk.badgeText}
                </span>
              )}
              {isMeaningfulPopValue(blk.calloutText) && (
                <span
                  data-pop-sector="footer"
                  data-pop-sized="1"
                  {...edBlock(blk.id, 'calloutText')}
                  style={{
                    lineHeight: 1.32,
                    wordBreak: 'keep-all',
                    ...resolveBlockTextStyle(
                      { ...ov, textHex: ov?.textHex || barFg },
                      'body',
                      Math.round(15.8 * density),
                      barFg,
                      undefined,
                      850
                    ),
                  }}
                >
                  {blk.calloutText}
                </span>
              )}
            </div>

            {blk.arrowDir !== 'none' && (
              <ExplainDirectionArrowSvg
                dir={blk.arrowDir}
                accent={
                  getContrastRatio(ov?.accentHex || priceColor, barBg) >= 2.4
                    ? ov?.accentHex || priceColor
                    : getContrastRatio(theme.gold, barBg) >= 2.4
                    ? theme.gold
                    : isDarkHexColor(barBg)
                    ? '#FFFFFF'
                    : '#0F172A'
                }
                sizePx={Math.round(46 * density)}
              />
            )}
          </div>
        )}

        {isMeaningfulPopValue(blk.subNote) && (
          <div
            {...edBlock(blk.id, 'subNote')}
            style={{
              textAlign: isFreeform ? 'center' : 'right',
              fontSize: `${Math.round(11.5 * density)}px`,
              fontWeight: 700,
              color: subColor,
              padding: '0 4px',
            }}
          >
            {blk.subNote}
          </div>
        )}
      </section>
    );
  };


  const renderPosterTypographyBlock = (blk: ExplainPosterTypographyBlock) => {
    const ov = blk.styleOverride;
    const isUnboxedOpen =
      frame === 'I' || customExplainCardMode === 'pure_transparent';
    const { blkInk, blkSub, blkAccent, blkLine } = getBlockPalette(ov);
    const openOnDarkCustom =
      customExplainCardMode === 'pure_transparent' && customIsDarkCanvas;
    const openOnLightCustom =
      customExplainCardMode === 'pure_transparent' &&
      Boolean(customTemplate) &&
      !customIsDarkCanvas;
    const effectiveInk = openOnDarkCustom
      ? '#F8FAFC'
      : openOnLightCustom
      ? '#0F172A'
      : isUnboxedOpen
      ? titleColor
      : blkInk;
    const effectiveSub = openOnDarkCustom
      ? '#E2E8F0'
      : openOnLightCustom
      ? '#334155'
      : isUnboxedOpen
      ? subColor
      : blkSub;
    const isSoloFocus = activeBlocks.length <= 2;

    const maxChars = Math.max(
      (blk.line1 || '').length,
      (blk.line2 || '').length,
      (blk.line3 || '').length,
      6
    );
    const baseDisplayPx = isSoloFocus
      ? isWide
        ? maxChars <= 9
          ? 84
          : maxChars <= 13
          ? 68
          : 54
        : maxChars <= 9
        ? 92
        : maxChars <= 13
        ? 72
        : 56
      : isWide
      ? maxChars <= 10
        ? 60
        : 46
      : maxChars <= 10
      ? 64
      : 48;
    const displayPx = Math.max(
      28,
      Math.round(baseDisplayPx * globalHeadScale * (isSoloFocus ? 1 : density))
    );

    const alignItems =
      blk.typoLayout === 'swiss_left' || blk.typoLayout === 'notice_editorial'
        ? 'flex-start'
        : 'center';
    const textAlign =
      blk.typoLayout === 'swiss_left' || blk.typoLayout === 'notice_editorial'
        ? ('left' as const)
        : ('center' as const);

    const pills = String(blk.pillTags || '')
      .split(/[,·|]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const accentFg = ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.3);

    return (
      <section
        key={blk.id}
        data-explain-block="poster_typography"
        style={{
          ...(isUnboxedOpen
            ? {
                background: 'transparent',
                border:
                  blk.typoLayout === 'notice_editorial'
                    ? `3px solid ${headerBg}`
                    : 'none',
                borderRadius: blk.typoLayout === 'notice_editorial' ? '24px' : '0px',
                padding: isSoloFocus
                  ? `${Math.round(28 * density)}px ${Math.round(18 * density)}px`
                  : `${Math.round(14 * density)}px ${Math.round(10 * density)}px`,
              }
            : getCardContainerStyle(ov, true)),
          flex: isSoloFocus ? 1 : undefined,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems,
          textAlign,
          gap: `${Math.round((isSoloFocus ? 22 : 14) * density)}px`,
          borderLeft:
            blk.typoLayout === 'swiss_left'
              ? `10px solid ${blkAccent}`
              : undefined,
          paddingLeft:
            blk.typoLayout === 'swiss_left'
              ? `${Math.round(28 * density)}px`
              : undefined,
          transform:
            blk.typoLayout === 'diagonal_shout' ? 'rotate(-1.8deg)' : undefined,
        }}
      >
        {isMeaningfulPopValue(blk.topStamp) && (
          <span
            data-pop-sector="kicker"
            {...edBlock(blk.id, 'topStamp')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '6px 18px',
              borderRadius: blk.typoLayout === 'swiss_left' ? '6px' : '999px',
              background: headerBg,
              color: headerFg,
              fontSize: `${Math.max(12, Math.round(15 * density))}px`,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            {blk.topStamp}
          </span>
        )}

        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems,
            gap: `${Math.round((isSoloFocus ? 14 : 9) * density)}px`,
          }}
        >
          {isMeaningfulPopValue(blk.line1) && (
            <div
              data-pop-role="headline"
              data-pop-sector="headline"
              data-pop-sized="1"
              {...edBlock(blk.id, 'line1')}
              style={{
                lineHeight: 1.08,
                letterSpacing: '-0.04em',
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'title',
                  Math.round(displayPx * 0.92),
                  effectiveInk,
                  headlineFontFamily,
                  900
                ),
              }}
            >
              {blk.line1}
            </div>
          )}

          {isMeaningfulPopValue(blk.line2) && (
            <div
              data-pop-role="headline"
              data-pop-sector="headline"
              data-pop-sized="1"
              {...edBlock(blk.id, 'line2')}
              style={
                blk.accentStyle === 'highlight_box'
                  ? {
                      display: 'inline-block',
                      padding: `${Math.round(8 * density)}px ${Math.round(24 * density)}px`,
                      borderRadius: blk.typoLayout === 'swiss_left' ? '12px' : '20px',
                      background: blkAccent,
                      lineHeight: 1.1,
                      letterSpacing: '-0.04em',
                      wordBreak: 'keep-all',
                      boxShadow: '0 12px 28px rgba(15,23,42,0.15)',
                      ...resolveBlockTextStyle(
                        { ...ov, textHex: ov?.textHex || accentFg },
                        'title',
                        displayPx,
                        accentFg,
                        headlineFontFamily,
                        900
                      ),
                    }
                  : blk.accentStyle === 'brush_underline'
                  ? {
                      display: 'inline-block',
                      padding: '0 8px',
                      background: `linear-gradient(180deg, transparent 58%, ${mixHexColors(
                        blkAccent,
                        '#FEF08A',
                        0.45
                      )} 58%)`,
                      lineHeight: 1.1,
                      letterSpacing: '-0.04em',
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        ov,
                        'title',
                        displayPx,
                        effectiveInk,
                        headlineFontFamily,
                        900
                      ),
                    }
                  : blk.accentStyle === 'outline_pop'
                  ? {
                      lineHeight: 1.1,
                      letterSpacing: '-0.035em',
                      wordBreak: 'keep-all',
                      textShadow: `3px 4px 0 ${headerBg}`,
                      ...resolveBlockTextStyle(
                        { ...ov, textHex: ov?.textHex || blkAccent },
                        'title',
                        Math.round(displayPx * 1.04),
                        blkAccent,
                        headlineFontFamily,
                        900
                      ),
                    }
                  : {
                      lineHeight: 1.1,
                      letterSpacing: '-0.04em',
                      wordBreak: 'keep-all',
                      ...resolveBlockTextStyle(
                        { ...ov, textHex: ov?.textHex || blkAccent },
                        'title',
                        displayPx,
                        blkAccent,
                        headlineFontFamily,
                        900
                      ),
                    }
              }
            >
              {blk.line2}
            </div>
          )}

          {isMeaningfulPopValue(blk.line3) && (
            <div
              data-pop-role="headline"
              data-pop-sector="headline"
              data-pop-sized="1"
              {...edBlock(blk.id, 'line3')}
              style={{
                lineHeight: 1.1,
                letterSpacing: '-0.04em',
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'title',
                  Math.round(displayPx * 0.9),
                  effectiveInk,
                  headlineFontFamily,
                  900
                ),
              }}
            >
              {blk.line3}
            </div>
          )}
        </div>

        {pills.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: alignItems === 'center' ? 'center' : 'flex-start',
              gap: '10px',
              paddingTop: '4px',
            }}
          >
            {pills.map((pt, pIdx) => (
              <span
                key={pIdx}
                style={{
                  padding: `${Math.round(7 * density)}px ${Math.round(18 * density)}px`,
                  borderRadius: '999px',
                  background: theme.surfaceTint,
                  border: `1.5px solid ${blkLine}`,
                  color: ensureReadableTextOnBg(effectiveInk, theme.surfaceTint, 4.5),
                  fontSize: `${Math.max(13, Math.round(16.5 * density * globalBodyScale))}px`,
                  fontWeight: 850,
                }}
              >
                ✓ {pt}
              </span>
            ))}
          </div>
        )}

        {isMeaningfulPopValue(blk.bodyCopy) && (
          <p
            data-pop-sector="body"
            data-pop-sized="1"
            {...edBlock(blk.id, 'bodyCopy')}
            style={{
              margin: 0,
              maxWidth: '92%',
              paddingTop: `${Math.round(10 * density)}px`,
              borderTop: `1.5px solid ${blkLine}`,
              lineHeight: 1.5,
              wordBreak: 'keep-all',
              whiteSpace: 'pre-line',
              ...resolveBlockTextStyle(
                ov,
                'body',
                Math.max(14, Math.round((isSoloFocus ? 21 : 17.5) * density * globalBodyScale)),
                effectiveSub,
                undefined,
                750
              ),
            }}
          >
            {blk.bodyCopy}
          </p>
        )}
      </section>
    );
  };

  const renderFreeVisualMediaBlock = (blk: ExplainFreeVisualMediaBlock) => {
    const ov = blk.styleOverride;
    const { blkCardBg, blkCardDark, blkInk, blkSub, blkAccent, blkLine } =
      getBlockPalette(ov);
    const pills = String(blk.specPills || '')
      .split(/[,·|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const isSideBySide =
      blk.visualLayout === 'split_showcase' ||
      blk.visualLayout === 'polaroid_collage' ||
      (isWide && blk.visualLayout !== 'hero_banner');
    const isSoloVisual = activeBlocks.length <= 2;

    const visualStageNode = (
      <div
        style={{
          position: 'relative',
          minHeight: `${Math.round((isSoloVisual ? 330 : 215) * density)}px`,
          borderRadius: blk.visualLayout === 'polaroid_collage' ? '14px' : '18px',
          background: blkCardDark
            ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.14), rgba(15,23,42,0.5) 75%)'
            : `radial-gradient(circle at 50% 45%, #FFFFFF 0%, ${theme.surfaceTint} 85%)`,
          border:
            blk.visualLayout === 'polaroid_collage'
              ? '10px solid #FFFFFF'
              : `1.5px solid ${blkLine}`,
          boxShadow:
            blk.visualLayout === 'polaroid_collage'
              ? '0 16px 32px rgba(15,23,42,0.18)'
              : 'inset 0 0 24px rgba(255,255,255,0.35)',
          transform:
            blk.visualLayout === 'polaroid_collage' ? 'rotate(-1.6deg)' : undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: blk.imageUrl ? '10px' : '18px',
        }}
      >
        {blk.imageUrl ? (
          <img
            src={blk.imageUrl}
            alt={blk.headline || blk.modelCode || '비주얼 이미지'}
            style={{
              width: '100%',
              height: '100%',
              maxHeight: `${Math.round((isSoloVisual ? 380 : 250) * density)}px`,
              objectFit:
                blk.visualLayout === 'full_visual_card' ? 'cover' : 'contain',
              filter: 'drop-shadow(0 14px 22px rgba(15,23,42,0.18))',
            }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              textAlign: 'center',
            }}
          >
            <ExplainVectorGraphic
              iconId="sparkles"
              accent={blkAccent}
              ink={blkInk}
              dark={blkCardDark}
              sizePx={Math.round(64 * density)}
            />
            {isMeaningfulPopValue(blk.modelCode) && (
              <span
                style={{
                  fontSize: `${Math.round(13 * density)}px`,
                  fontWeight: 900,
                  color: blkAccent,
                  letterSpacing: '0.05em',
                }}
              >
                {blk.modelCode}
              </span>
            )}
          </div>
        )}
      </div>
    );

    return (
      <section
        key={blk.id}
        data-explain-block="free_visual_media"
        style={{
          ...getCardContainerStyle(ov, frame === 'J'),
          background: frame === 'J' ? blkCardBg : getCardContainerStyle(ov).background,
          flex: isSoloVisual ? 1 : undefined,
          display: 'grid',
          gridTemplateColumns: isSideBySide ? '0.96fr 1.04fr' : '1fr',
          alignItems: 'center',
          gap: `${Math.round(22 * density)}px`,
        }}
      >
        {visualStageNode}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: `${Math.round(11 * density)}px`,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isMeaningfulPopValue(blk.badgeText) && (
              <span
                {...edBlock(blk.id, 'badgeText')}
                style={{
                  padding: '4px 13px',
                  borderRadius: '999px',
                  background: blkAccent,
                  color: ensureReadableTextOnBg('#FFFFFF', blkAccent, 4.2),
                  fontSize: `${Math.round(12.5 * density)}px`,
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                }}
              >
                {blk.badgeText}
              </span>
            )}
            {isMeaningfulPopValue(blk.modelCode) && (
              <span
                {...edBlock(blk.id, 'modelCode')}
                style={{
                  fontSize: `${Math.round(13 * density)}px`,
                  fontWeight: 800,
                  color: blkSub,
                  fontFamily: numberFontFamily,
                }}
              >
                {blk.modelCode}
              </span>
            )}
          </div>

          {isMeaningfulPopValue(blk.headline) && (
            <h2
              data-pop-role="headline"
              data-pop-sector="headline"
              data-pop-sized="1"
              {...edBlock(blk.id, 'headline')}
              style={{
                margin: 0,
                lineHeight: 1.18,
                letterSpacing: '-0.035em',
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'title',
                  Math.round((isSoloVisual ? 36 : 28) * density * globalHeadScale),
                  blkInk,
                  headlineFontFamily,
                  900
                ),
              }}
            >
              {blk.headline}
            </h2>
          )}

          {isMeaningfulPopValue(blk.caption) && (
            <p
              data-pop-sector="body"
              data-pop-sized="1"
              {...edBlock(blk.id, 'caption')}
              style={{
                margin: 0,
                lineHeight: 1.44,
                wordBreak: 'keep-all',
                ...resolveBlockTextStyle(
                  ov,
                  'body',
                  Math.round(16 * density * globalBodyScale),
                  blkSub,
                  undefined,
                  700
                ),
              }}
            >
              {blk.caption}
            </p>
          )}

          {pills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '2px' }}>
              {pills.map((sp, sIdx) => (
                <span
                  key={sIdx}
                  style={{
                    padding: '5px 13px',
                    borderRadius: '10px',
                    background: theme.surfaceTint,
                    border: `1px solid ${blkLine}`,
                    color: ensureReadableTextOnBg(blkInk, theme.surfaceTint, 4.4),
                    fontSize: `${Math.round(13.5 * density)}px`,
                    fontWeight: 850,
                  }}
                >
                  • {sp}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderAnyBlock = (
    blk: ExplainModularBlock,
    opts?: { inBannerHeader?: boolean; compactColumn?: boolean }
  ) => {
    switch (blk.kind) {
      case 'poster_typography':
        return renderPosterTypographyBlock(blk);
      case 'free_visual_media':
        return renderFreeVisualMediaBlock(blk);
      case 'hero_header':
        return renderHeroBlock(
          blk,
          Boolean(opts?.inBannerHeader),
          Boolean(opts?.compactColumn)
        );
      case 'big_metric':
        return renderBigMetricBlock(blk);
      case 'vs_compare':
        return renderVsCompareBlock(blk);
      case 'feature_grid':
        return renderFeatureGridBlock(blk);
      case 'step_flow':
        return renderStepFlowBlock(blk);
      case 'visual_spotlight':
        return renderVisualSpotlightBlock(blk);
      case 'checklist_qa':
        return renderChecklistQaBlock(blk);
      case 'footer_wayfinding':
        return renderFooterWayfindingBlock(blk);
    }
  };

  // 상단 브랜드 마스트헤드 바 (여백최대 스위치 ON이거나 지점명이 비어있고 모든 블록이 비어있을 때 깔끔 제어)
  const showMasthead =
    !sl.hideTopMasthead &&
    (activeBlocks.length > 0 || isMeaningfulPopValue(spec.store.branchName));

  // 골격 B(인포그래픽 배너) 상단 풀컬러 헤더 적용 여부
  const bannerHero =
    frame === 'B' &&
    !useGoldenSplitInWide &&
    activeBlocks[0]?.kind === 'hero_header'
      ? (activeBlocks[0] as ExplainHeroHeaderBlock)
      : null;

  const remainingTopDownBlocks = bannerHero
    ? activeBlocks.slice(1)
    : activeBlocks;

  // 자유형 다이컷·팝아트 조형(E~H) 전용 블록 틸트 및 5패스 벡터 실루엣 렌더러
  const tiltLevel: ExplainFreeformTiltLevel = sl.freeformTiltLevel || 'dynamic';
  const tiltMul =
    tiltLevel === 'subtle' ? 0.32 : tiltLevel === 'extreme' ? 1.55 : 1.0;
  const showDieCutLine = sl.showDieCutLine !== false;
  const freeformScale = Math.max(
    0.65,
    Math.min(1.25, (Number(sl.freeformScalePct) || 100) / 100)
  );
  const bubbleTailDir: ExplainBubbleTailDir = sl.bubbleTailDir || 'bottom_left';

  const wrapFreeformBlock = (
    node: React.ReactNode,
    key: string,
    idx: number
  ): React.ReactNode => {
    if (!isFreeform) return node;
    const baseAngles =
      frame === 'E'
        ? [-1.65, 1.35, -1.15, 1.45, -0.95]
        : frame === 'F'
        ? [-0.8, 0.7, -0.6, 0.65]
        : frame === 'H'
        ? [-0.85, 0.75, -0.65, 0.7]
        : tiltLevel === 'extreme'
        ? [-0.85, 0.85]
        : [0];
    const deg = Number((baseAngles[idx % baseAngles.length] * tiltMul).toFixed(2));
    return (
      <div
        key={`ff_wrap_${key}`}
        style={{
          transform: deg !== 0 ? `rotate(${deg}deg)` : undefined,
          transformOrigin: 'center center',

        }}
      >
        {node}
      </div>
    );
  };

  const explainBoardRef = React.useRef<HTMLElement | null>(null);
  const explainDragRef = React.useRef<{
    slotIndex: number;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  if (customTemplate && (customTemplate.renderKind === 'explain_canvas' || customTemplate.tpl === 'solution_exp')) {
    const eMeta = customTemplate.explainMeta;
    const isDieCutBoard = Boolean(eMeta?.isDieCutCanvas);
    const cardMode: CustomExplainCardStyle = eMeta?.defaultCardStyle || 'glass_light';
    const showDieCutLine = sl.showDieCutLine !== false;
    const freeformScale = Math.max(
      0.68,
      Math.min(1.18, Number(sl.freeformScalePct ?? 100) / 100)
    );
    const tiltLv: ExplainFreeformTiltLevel = sl.freeformTiltLevel || 'dynamic';
    const tiltFactor = tiltLv === 'extreme' ? 1.8 : tiltLv === 'subtle' ? 0.25 : 1.0;

    const fallbackZones = buildDefaultExplainCanvasZones(
      Math.max(1, activeBlocks.length),
      isDieCutBoard,
      cardMode
    );
    const savedZones = Array.isArray(eMeta?.blockZones) ? eMeta!.blockZones : [];

    const resolveZoneForIdx = (idx: number): CustomExplainCanvasZone => {
      const saved = savedZones.find((z) => z.slotIndex === idx);
      const fb = fallbackZones[idx] || {
        slotIndex: idx,
        x: 0.06,
        y: Math.min(0.84, 0.08 + idx * 0.2),
        w: 0.88,
        h: 0.18,
        rotateDeg: 0,
        cardStyle: cardMode,
      };
      const base = saved ? { ...fb, ...saved, cardStyle: cardMode } : fb;
      // 가로 와이드형 출력 시 세로 원본 좌표이고 사용자가 아직 직접 옮기지 않은 경우 가로 2열 황금비율로 자동 배치
      const tplIsPortrait = (customTemplate.aspect || 0.75) < 1.05;
      if (isWide && tplIsPortrait && activeBlocks.length >= 3 && !saved) {
        if (idx === 0) {
          return { ...base, x: 0.045, y: 0.06, w: 0.35, h: 0.86 };
        }
        const remCnt = activeBlocks.length - 1;
        const rIdx = idx - 1;
        const gap = 0.025;
        const availH = 0.86 - gap * Math.max(0, remCnt - 1);
        const unitH = Number((availH / remCnt).toFixed(4));
        return {
          ...base,
          x: 0.42,
          y: Number((0.06 + rIdx * (unitH + gap)).toFixed(4)),
          w: 0.535,
          h: unitH,
        };
      }
      return base;
    };

    const handleExplainZoneDown = (
      e: React.PointerEvent<HTMLSpanElement>,
      z: CustomExplainCanvasZone,
      mode: 'move' | 'resize'
    ) => {
      if (!ctx.interactive || !onUpdateCustomExplainZone) return;
      e.stopPropagation();
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      explainDragRef.current = {
        slotIndex: z.slotIndex,
        mode,
        startX: e.clientX,
        startY: e.clientY,
        origX: z.x,
        origY: z.y,
        origW: z.w,
        origH: z.h,
      };
    };

    const handleExplainZoneMove = (e: React.PointerEvent<HTMLSpanElement>) => {
      const ds = explainDragRef.current;
      if (!ds || !explainBoardRef.current || !onUpdateCustomExplainZone) return;
      const rect = explainBoardRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = (e.clientX - ds.startX) / rect.width;
      const dy = (e.clientY - ds.startY) / rect.height;

      if (ds.mode === 'move') {
        const nx = Math.max(0.01, Math.min(0.98 - ds.origW, ds.origX + dx));
        const ny = Math.max(0.01, Math.min(0.98 - ds.origH, ds.origY + dy));
        onUpdateCustomExplainZone(customTemplate.id, ds.slotIndex, {
          x: Number(nx.toFixed(4)),
          y: Number(ny.toFixed(4)),
        });
      } else {
        const nw = Math.max(0.24, Math.min(0.98 - ds.origX, ds.origW + dx));
        const nh = Math.max(0.08, Math.min(0.98 - ds.origY, ds.origH + dy));
        onUpdateCustomExplainZone(customTemplate.id, ds.slotIndex, {
          w: Number(nw.toFixed(4)),
          h: Number(nh.toFixed(4)),
        });
      }
    };

    const handleExplainZoneUp = (e: React.PointerEvent<HTMLSpanElement>) => {
      if (!explainDragRef.current) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      explainDragRef.current = null;
    };

    const getWrapperSurfaceStyle = (mode: CustomExplainCardStyle): React.CSSProperties => {
      if (mode === 'pure_transparent') {
        return {
          background: 'transparent',
          border: 'none',
          borderRadius: '0px',
          boxShadow: 'none',
          padding: '4px 8px',
        };
      }
      if (mode === 'sticker_white') {
        return {
          background: '#FFFFFF',
          border: '3px solid #111827',
          borderRadius: '22px',
          boxShadow: '6px 7px 0px rgba(15,23,42,0.88)',
          padding: '8px 12px',
        };
      }
      if (mode === 'glass_dark') {
        return {
          background: 'rgba(15, 23, 42, 0.84)',
          backdropFilter: 'blur(10px)',
          border: `1.5px solid ${mixHexColors(theme.gold, '#38BDF8', 0.45)}`,
          borderRadius: '20px',
          boxShadow: '0 14px 32px rgba(0,0,0,0.34)',
          padding: '8px 12px',
          color: '#F8FAFC',
        };
      }
      if (mode === 'floating_clean') {
        return {
          background: 'rgba(255, 255, 255, 0.94)',
          border: '1px solid rgba(15,23,42,0.1)',
          borderRadius: '18px',
          boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
          padding: '8px 12px',
        };
      }
      return {
        background: 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(10px)',
        border: '1.5px solid rgba(255,255,255,0.92)',
        borderRadius: '20px',
        boxShadow: '0 12px 30px rgba(15,23,42,0.16)',
        padding: '8px 12px',
      };
    };

    const manual = spec.colorConfig?.manualSlots || {};
    const dieCutStickerMargin = manual.cardColor ? surfaceBg : '#FFFFFF';

    return (
      <article
        ref={(el) => {
          explainBoardRef.current = el;
        }}
        className="store-pop-artboard"
        data-explain-frame={customTemplate.id}
        data-explain-custom-canvas="true"
        style={{
          ...baseBoardStyle,
          background: '#FFFFFF',
          border: 'none',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            transform:
              isDieCutBoard && freeformScale !== 1 ? `scale(${freeformScale})` : undefined,
            transformOrigin: 'center center',
          }}
        >
          {isDieCutBoard && eMeta?.outerCutlinePath1000 && (
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 0,
              }}
            >
              <defs>
                <filter id={customExpDiecutShId} x="-10%" y="-10%" width="120%" height="122%" colorInterpolationFilters="sRGB">
                  <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#0F172A" floodOpacity="0.18" />
                </filter>
              </defs>
              {showDieCutLine && (
                <path
                  d={eMeta.outerCutlinePath1000}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth={18}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray="12 9"
                />
              )}
              <path
                d={eMeta.outerCutlinePath1000}
                fill={dieCutStickerMargin}
                stroke={dieCutStickerMargin}
                strokeWidth={12}
                strokeLinejoin="round"
                className="cutting-print-no-filter" filter={`url(#${customExpDiecutShId})`}
              />
            </svg>
          )}

          <img
            src={customTemplate.bgImageDataUrl}
            alt={customTemplate.title}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: isDieCutBoard ? 'contain' : 'cover',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {!sl.hideTopMasthead && isMeaningfulPopValue(spec.store.branchName) && (
            <div
              style={{
                position: 'absolute',
                top: isDieCutBoard ? '5.5%' : '2.2%',
                left: isDieCutBoard ? '11%' : '5.5%',
                zIndex: 6,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 12px',
                borderRadius: '99px',
                background:
                  cardMode === 'glass_dark'
                    ? 'rgba(15,23,42,0.85)'
                    : 'rgba(255,255,255,0.9)',
                boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
              }}
            >
              <HimartOfficialCiSvg white={cardMode === 'glass_dark'} heightPx={17} />
              <span
                {...makeEdProps('store', 'branchName')}
                style={{
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: cardMode === 'glass_dark' ? '#F8FAFC' : '#0F172A',
                }}
              >
                {spec.store.branchName}
              </span>
            </div>
          )}

          {activeBlocks.map((blk, idx) => {
            const z = resolveZoneForIdx(idx);
            const defaultTilt =
              z.rotateDeg != null
                ? z.rotateDeg
                : idx % 2 === 0
                ? -0.9
                : 1.0;
            const effRot =
              cardMode === 'sticker_white' || isDieCutBoard
                ? Number((defaultTilt * tiltFactor).toFixed(2))
                : Number(((z.rotateDeg || 0) * tiltFactor).toFixed(2));

            return (
              <div
                key={blk.id}
                style={{
                  position: 'absolute',
                  left: `${(z.x * 100).toFixed(2)}%`,
                  top: `${(z.y * 100).toFixed(2)}%`,
                  width: `${(z.w * 100).toFixed(2)}%`,
                  minHeight: `${(z.h * 100).toFixed(2)}%`,
                  transform: effRot !== 0 ? `rotate(${effRot}deg)` : undefined,
                  transformOrigin: 'center center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  zIndex: 4 + idx,
                  ...getWrapperSurfaceStyle(cardMode),
                }}
              >
                {ctx.interactive && onUpdateCustomExplainZone && (
                  <>
                    <span
                      className="no-print"
                      title="드래그하여 이 설명 블록 위치 이동"
                      onPointerDown={(e) => handleExplainZoneDown(e, z, 'move')}
                      onPointerMove={handleExplainZoneMove}
                      onPointerUp={handleExplainZoneUp}
                      style={{
                        position: 'absolute',
                        top: '-11px',
                        right: '10px',
                        padding: '1px 7px',
                        borderRadius: '6px',
                        background: 'rgba(15,23,42,0.82)',
                        color: '#FACC15',
                        fontSize: '10px',
                        fontWeight: 900,
                        cursor: 'grab',
                        userSelect: 'none',
                        touchAction: 'none',
                        zIndex: 12,
                      }}
                    >
                      ✥ 블록 이동
                    </span>
                    <span
                      className="no-print"
                      title="드래그하여 이 설명 블록 크기 조절"
                      onPointerDown={(e) => handleExplainZoneDown(e, z, 'resize')}
                      onPointerMove={handleExplainZoneMove}
                      onPointerUp={handleExplainZoneUp}
                      style={{
                        position: 'absolute',
                        right: '-8px',
                        bottom: '-8px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '99px',
                        background: '#2563EB',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontWeight: 900,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'nwse-resize',
                        userSelect: 'none',
                        touchAction: 'none',
                        zIndex: 12,
                      }}
                    >
                      ↘
                    </span>
                  </>
                )}
                {renderAnyBlock(blk, {
                  inBannerHeader: cardMode === 'glass_dark' && blk.kind === 'hero_header',
                })}
              </div>
            );
          })}
        </div>
      </article>
    );
  }

  if (isFreeform) {
    const natW = isWide ? (spec.fmt === 'TV_16_9' ? 1280 : 1188) : 840;
    const natH = isWide ? (spec.fmt === 'TV_16_9' ? 720 : 840) : 1188;
    const hasAnyVisibleContent =
      activeBlocks.length > 0 || isMeaningfulPopValue(spec.store.branchName);

    const keylineCol = isDarkHexColor(headerBg)
      ? headerBg
      : mixHexColors(headerBg, '#0F172A', 0.42);
    const extrudeCol = mixHexColors(keylineCol, '#000000', 0.42);
    const bodyFill = theme.bg;
    const ornamentGold = theme.gold;
    const ornamentAccent = priceColor;

    const mainPath =
      frame === 'E'
        ? buildPopArtBurstPath(natW, natH)
        : frame === 'F'
        ? buildCloudBubblePath(natW, natH, bubbleTailDir)
        : frame === 'G'
        ? buildRoyalShieldPath(natW, natH)
        : buildBroadwayMarqueePath(natW, natH);

    const renderFreeformPass = (pass: FreeformContourPass) => {
      const isFg = pass === 'foreground';
      const strokeProps =
        pass === 'cutline'
          ? {
              fill: 'none',
              stroke: '#64748B',
              strokeWidth: 44,
              strokeLinejoin: 'round' as const,
              strokeLinecap: 'round' as const,
              strokeDasharray: '14 10',
            }
          : pass === 'sticker_margin'
          ? {
              fill: '#FFFFFF',
              stroke: '#FFFFFF',
              strokeWidth: 36,
              strokeLinejoin: 'round' as const,
              strokeLinecap: 'round' as const,
            }
          : pass === 'extrude_3d'
          ? {
              fill: extrudeCol,
              stroke: extrudeCol,
              strokeWidth: 18,
              strokeLinejoin: 'round' as const,
              strokeLinecap: 'round' as const,
            }
          : pass === 'keyline'
          ? {
              fill: keylineCol,
              stroke: keylineCol,
              strokeWidth: 16,
              strokeLinejoin: 'round' as const,
              strokeLinecap: 'round' as const,
            }
          : {
              fill: bodyFill,
              stroke: keylineCol,
              strokeWidth: frame === 'E' ? 9 : 7,
              strokeLinejoin: 'round' as const,
              strokeLinecap: 'round' as const,
            };

      return (
        <g
          transform={
            pass === 'extrude_3d' ? 'translate(9, 13)' : undefined
          }
        >
          <path d={mainPath} {...strokeProps} />

          {/* 조형 E: 팝아트 폭발 스타버스트 + 좌우 번개 윙 + 스파클 */}
          {frame === 'E' && (
            <>
              <polygon
                points={buildStarPolygonPoints(natW - 86, 76, 14, 48, 30)}
                {...strokeProps}
                fill={isFg ? ornamentGold : strokeProps.fill}
              />
              <polygon
                points={`44,${Math.round(natH * 0.24)} 10,${Math.round(natH * 0.21)} 28,${Math.round(natH * 0.27)} 6,${Math.round(natH * 0.29)} 48,${Math.round(natH * 0.33)}`}
                {...strokeProps}
                fill={isFg ? ornamentAccent : strokeProps.fill}
              />
              <polygon
                points={`${natW - 44},${Math.round(natH * 0.68)} ${natW - 8},${Math.round(natH * 0.65)} ${natW - 26},${Math.round(natH * 0.71)} ${natW - 6},${Math.round(natH * 0.74)} ${natW - 48},${Math.round(natH * 0.77)}`}
                {...strokeProps}
                fill={isFg ? ornamentAccent : strokeProps.fill}
              />
              <polygon
                points={buildStarPolygonPoints(76, natH - 72, 4, 26, 10)}
                {...strokeProps}
                fill={isFg ? ornamentGold : strokeProps.fill}
              />
            </>
          )}

          {/* 조형 F: 자이언트 구름 말풍선 상단 따옴표 벌룬 + 우측 외침 광선 */}
          {frame === 'F' && (
            <>
              <circle
                cx={84}
                cy={76}
                r={30}
                {...strokeProps}
                fill={isFg ? ornamentAccent : strokeProps.fill}
              />
              {isFg && (
                <path
                  d="M 74 71 q 0 -10 8 -12 l 2 4 q -4 2 -4 6 h 4 v 10 h -10 z M 88 71 q 0 -10 8 -12 l 2 4 q -4 2 -4 6 h 4 v 10 h -10 z"
                  fill="#FFFFFF"
                />
              )}
              <polygon
                points={buildStarPolygonPoints(natW - 82, 74, 8, 32, 16)}
                {...strokeProps}
                fill={isFg ? ornamentGold : strokeProps.fill}
              />
            </>
          )}

          {/* 조형 G: 로얄 크라운 실드 상단 5봉 황금 왕관 + 좌우 월계수 날개 */}
          {frame === 'G' && (
            <>
              <g transform={`translate(${Math.round(natW * 0.5)}, 66) scale(0.86)`}>
                <path
                  d="M -46 18 L -56 -20 L -22 -4 L 0 -34 L 22 -4 L 56 -20 L 46 18 Z"
                  {...strokeProps}
                  fill={isFg ? `url(#${expRoyalGoldId})` : strokeProps.fill}
                />
                <circle cx="-56" cy="-23" r="6" {...strokeProps} fill={isFg ? '#FFFFFF' : strokeProps.fill} />
                <circle cx="0" cy="-38" r="7.5" {...strokeProps} fill={isFg ? '#FFFFFF' : strokeProps.fill} />
                <circle cx="56" cy="-23" r="6" {...strokeProps} fill={isFg ? '#FFFFFF' : strokeProps.fill} />
              </g>
              {[-54, -18, 18, 54].map((dy, i) => (
                <React.Fragment key={`laurel_${i}`}>
                  <ellipse
                    cx={48}
                    cy={Math.round(natH * 0.36) + dy}
                    rx="18"
                    ry="8.5"
                    transform={`rotate(-32 48 ${Math.round(natH * 0.36) + dy})`}
                    {...strokeProps}
                    fill={isFg ? `url(#${expRoyalGoldId})` : strokeProps.fill}
                  />
                  <ellipse
                    cx={natW - 48}
                    cy={Math.round(natH * 0.36) + dy}
                    rx="18"
                    ry="8.5"
                    transform={`rotate(32 ${natW - 48} ${Math.round(natH * 0.36) + dy})`}
                    {...strokeProps}
                    fill={isFg ? `url(#${expRoyalGoldId})` : strokeProps.fill}
                  />
                </React.Fragment>
              ))}
            </>
          )}

          {/* 조형 H: 브로드웨이 전구 마키 아치 15구 전구 + 좌우 쇼타임 스타 */}
          {frame === 'H' && (
            <>
              {[-0.84, -0.7, -0.56, -0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map(
                (t, idx) => {
                  const mx = Math.round(natW * 0.058);
                  const halfSpan = natW / 2 - mx - 18;
                  const bx = natW / 2 + t * halfSpan;
                  const archBaseY = Math.round(natH * 0.128);
                  const archApexY = Math.round(natH * 0.024);
                  const curveTop = (archBaseY + archApexY) / 2 - (archBaseY - archApexY) * 0.02;
                  const by = curveTop + t * t * (archBaseY - curveTop) + 8;
                  return (
                    <circle
                      key={`bulb_${idx}`}
                      cx={bx}
                      cy={by}
                      r={isFg ? 9.5 : 10.5}
                      {...strokeProps}
                      fill={
                        isFg
                          ? idx % 2 === 0
                            ? '#FEF08A'
                            : '#FFFFFF'
                          : strokeProps.fill
                      }
                      stroke={isFg ? '#B45309' : strokeProps.stroke}
                      strokeWidth={isFg ? 3 : strokeProps.strokeWidth}
                    />
                  );
                }
              )}
              <polygon
                points={buildStarPolygonPoints(58, Math.round(natH * 0.16), 4, 24, 9)}
                {...strokeProps}
                fill={isFg ? ornamentGold : strokeProps.fill}
              />
              <polygon
                points={buildStarPolygonPoints(natW - 58, Math.round(natH * 0.16), 4, 24, 9)}
                {...strokeProps}
                fill={isFg ? ornamentAccent : strokeProps.fill}
              />
            </>
          )}

          {/* 전경(foreground) 내부 디테일: 팝아트 망점 / 로얄 이중 인그레이빙 / 브로드웨이 핀조명 */}
          {isFg && frame === 'E' && (
            <>
              <rect
                x={Math.round(natW * 0.06)}
                y={Math.round(natH * 0.05)}
                width={220}
                height={180}
                fill={`url(#${expHalftoneDotsId})`}
                opacity={0.22}
              />
              <rect
                x={natW - Math.round(natW * 0.06) - 220}
                y={natH - Math.round(natH * 0.05) - 180}
                width={220}
                height={180}
                fill={`url(#${expHalftoneDotsId})`}
                opacity={0.22}
              />
            </>
          )}
          {isFg && frame === 'G' && (
            <g transform={`translate(${natW * 0.026}, ${natH * 0.024}) scale(0.948, 0.952)`}>
              <path
                d={mainPath}
                fill="none"
                stroke={ornamentGold}
                strokeWidth="2.4"
                strokeDasharray="none"
                opacity={0.78}
              />
            </g>
          )}
          {isFg && frame === 'H' && (
            <ellipse
              cx={natW / 2}
              cy={Math.round(natH * 0.22)}
              rx={Math.round(natW * 0.36)}
              ry={Math.round(natH * 0.16)}
              fill={`url(#${expStageGlowId})`}
            />
          )}
        </g>
      );
    };

    const padTop = isWide
      ? frame === 'H'
        ? 82
        : frame === 'G'
        ? 78
        : frame === 'F'
        ? 58
        : 50
      : frame === 'G'
      ? 106
      : frame === 'H'
      ? 98
      : frame === 'F'
      ? 72
      : 62;

    const padSide = isWide
      ? frame === 'F' || frame === 'G'
        ? 94
        : 84
      : frame === 'G'
      ? 86
      : frame === 'F'
      ? 82
      : 72;

    const padBot = isWide
      ? frame === 'F' && bubbleTailDir !== 'none'
        ? 76
        : frame === 'G'
        ? 78
        : 54
      : frame === 'G'
      ? 112
      : frame === 'F' && bubbleTailDir !== 'none'
      ? 106
      : 72;

    return (
      <article
        className="store-pop-artboard"
        data-explain-frame={frame}
        data-explain-freeform="true"
        style={{
          ...baseBoardStyle,
          background: '#FFFFFF',
          border: 'none',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {hasAnyVisibleContent && (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transform: freeformScale !== 1 ? `scale(${freeformScale})` : undefined,
              transformOrigin: 'center center',
            }}
          >
            {/* 5-Pass 다이컷 외곽 조형 실루엣 벡터 레이어 (고정 텍스트 0건 · 순수 기하학 SVG) */}
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${natW} ${natH}`}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 1,
                overflow: 'visible',
              }}
            >
              <defs>
                <linearGradient id={expRoyalGoldId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop
                    offset="0%"
                    stopColor={mixHexColors(
                      isDarkHexColor(ornamentGold) ? '#D4A84B' : ornamentGold,
                      '#FFFFFF',
                      0.45
                    )}
                  />
                  <stop
                    offset="55%"
                    stopColor={isDarkHexColor(ornamentGold) ? '#D4A84B' : ornamentGold}
                  />
                  <stop
                    offset="100%"
                    stopColor={mixHexColors(
                      isDarkHexColor(ornamentGold) ? '#D4A84B' : ornamentGold,
                      '#78350F',
                      0.38
                    )}
                  />
                </linearGradient>
                <radialGradient id={expStageGlowId} cx="50%" cy="30%" r="70%">
                  <stop offset="0%" stopColor={ornamentGold} stopOpacity="0.24" />
                  <stop offset="100%" stopColor={ornamentGold} stopOpacity="0" />
                </radialGradient>
                <pattern
                  id={expHalftoneDotsId}
                  width="16"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="5" cy="5" r="3" fill={ornamentAccent} />
                </pattern>
                <filter id={expDiecutShadowId} x="-12%" y="-12%" width="124%" height="126%" colorInterpolationFilters="sRGB">
                  <feDropShadow
                    dx="0"
                    dy="10"
                    stdDeviation="9"
                    floodColor="#0F172A"
                    floodOpacity="0.16"
                  />
                </filter>
              </defs>

              {showDieCutLine && renderFreeformPass('cutline')}
              <g className="cutting-print-no-filter" filter={`url(#${expDiecutShadowId})`}>
                {renderFreeformPass('sticker_margin')}
              </g>
              {renderFreeformPass('extrude_3d')}
              {renderFreeformPass('keyline')}
              {renderFreeformPass('foreground')}
            </svg>

            {/* 자유 조형 내부 안전 스테이지 */}
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                flex: 1,
                minHeight: 0,
                padding: `${padTop}px ${padSide}px ${padBot}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: `${Math.round(11 * density)}px`,
              }}
            >
              {showMasthead && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '5px 16px',
                      borderRadius: '999px',
                      background: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.88)',
                      border: `1.5px solid ${lineColor}`,
                    }}
                  >
                    <HimartOfficialCiSvg white={isDark} heightPx={19} />
                    {isMeaningfulPopValue(spec.store.branchName) && (
                      <span
                        {...makeEdProps('store', 'branchName')}
                        style={{
                          fontSize: '14.5px',
                          fontWeight: 900,
                          color: titleColor,
                          paddingLeft: '10px',
                          borderLeft: `1.5px solid ${lineColor}`,
                        }}
                      >
                        {spec.store.branchName}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {useGoldenSplitInWide ? (
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: `${Math.round(12 * density)}px`,
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      minHeight: 0,
                      display: 'grid',
                      gridTemplateColumns: '0.382fr 0.618fr',
                      gap: `${Math.round(20 * density)}px`,
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: `${Math.round(14 * density)}px`,
                      }}
                    >
                      {heroBlocks.map((hb, idx) =>
                        wrapFreeformBlock(
                          renderAnyBlock(hb, { compactColumn: true }),
                          hb.id,
                          idx
                        )
                      )}
                      {leftAnchorExtras.map((eb, idx) =>
                        wrapFreeformBlock(renderAnyBlock(eb), eb.id, idx + 1)
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: `${Math.round(12 * density)}px`,
                        minWidth: 0,
                      }}
                    >
                      {rightDetailBlocks.map((rb, idx) =>
                        wrapFreeformBlock(renderAnyBlock(rb), rb.id, idx + 2)
                      )}
                    </div>
                  </div>
                  {footerBlocks.map((fb, idx) =>
                    wrapFreeformBlock(renderAnyBlock(fb), fb.id, idx + 5)
                  )}
                </div>
              ) : (
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: `${Math.round(12 * density)}px`,
                  }}
                >
                  {activeBlocks.map((blk, idx) =>
                    wrapFreeformBlock(renderAnyBlock(blk), blk.id, idx)
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </article>
    );
  }

  return (
    <article
      className="store-pop-artboard"
      data-explain-frame={frame}
      style={{
        ...baseBoardStyle,
        border:
          frame === 'D'
            ? `10px solid ${headerBg}`
            : frame === 'C'
            ? `3px solid ${headerBg}`
            : 'none',
        boxSizing: 'border-box',
      }}
    >
      {ornamentLayer}

      {/* 골격 C 전용 건축 도면 코너 키라인 장식 */}
      {frame === 'C' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '12px',
            border: `1px solid ${lineColor}`,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}

      {/* 상단 마스트헤드 또는 골격 B 풀컬러 배너 헤더 */}
      {bannerHero ? (
        <header
          style={{
            position: 'relative',
            zIndex: 2,
            background: headerBg,
            color: headerFg,
            padding: isWide
              ? `${Math.round(20 * density)}px 44px ${Math.round(22 * density)}px`
              : `${Math.round(26 * density)}px 44px ${Math.round(26 * density)}px`,
            borderBottom: `4px solid ${theme.gold}`,
            display: 'flex',
            flexDirection: 'column',
            gap: `${Math.round(12 * density)}px`,
          }}
        >
          {showMasthead && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <HimartOfficialCiSvg
                  white={isDarkHexColor(headerBg)}
                  heightPx={22}
                />
                {isMeaningfulPopValue(spec.store.branchName) && (
                  <span
                    {...makeEdProps('store', 'branchName')}
                    style={{
                      fontSize: '16px',
                      fontWeight: 900,
                      paddingLeft: '12px',
                      borderLeft: '1.5px solid rgba(255,255,255,0.35)',
                    }}
                  >
                    {spec.store.branchName}
                  </span>
                )}
              </div>
            </div>
          )}
          {renderHeroBlock(bannerHero, true, false)}
        </header>
      ) : (
        showMasthead && (
          <header
            style={{
              position: 'relative',
              zIndex: 2,
              padding: isWide ? '18px 44px 10px' : '24px 44px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom:
                frame === 'C' ? `1.5px solid ${lineColor}` : 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <HimartOfficialCiSvg white={isDark} heightPx={23} />
              {isMeaningfulPopValue(spec.store.branchName) && (
                <span
                  {...makeEdProps('store', 'branchName')}
                  style={{
                    fontSize: '16.5px',
                    fontWeight: 900,
                    color: titleColor,
                    paddingLeft: '12px',
                    borderLeft: `1.5px solid ${lineColor}`,
                  }}
                >
                  {spec.store.branchName}
                </span>
              )}
            </div>
          </header>
        )
      )}

      {/* 메인 황금비율 블록 스테이지 */}
      {useGoldenSplitInWide ? (
        <main
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: `${Math.round(18 * density)}px 44px ${Math.round(
              18 * density
            )}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: `${Math.round(16 * density)}px`,
          }}
        >
          {/* 38.2% : 61.8% 황금비율 좌·우 2컬럼 그리드 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: '0.382fr 0.618fr',
              gap: `${Math.round(24 * density)}px`,
              alignItems: 'stretch',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent:
                  leftAnchorExtras.length > 0 ? 'space-between' : 'center',
                gap: `${Math.round(16 * density)}px`,
                padding: frame === 'B' ? '22px' : '6px 4px',
                borderRadius: frame === 'B' ? '24px' : undefined,
                background: frame === 'B' ? headerBg : undefined,
                color: frame === 'B' ? headerFg : undefined,
              }}
            >
              {heroBlocks.map((hb) =>
                renderAnyBlock(hb, {
                  inBannerHeader: frame === 'B',
                  compactColumn: true,
                })
              )}
              {leftAnchorExtras.map((eb) => renderAnyBlock(eb))}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: `${Math.round(14 * density)}px`,
                minWidth: 0,
              }}
            >
              {rightDetailBlocks.map((rb) => renderAnyBlock(rb))}
            </div>
          </div>

          {footerBlocks.map((fb) => renderAnyBlock(fb))}
        </main>
      ) : (
        <main
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide
              ? `${Math.round(16 * density)}px 44px ${Math.round(18 * density)}px`
              : `${Math.round(20 * density)}px 44px ${Math.round(22 * density)}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: `${Math.round(15 * density)}px`,
          }}
        >
          {remainingTopDownBlocks.map((blk) => renderAnyBlock(blk))}
        </main>
      )}

      {!sl.hideTopMasthead && activeBlocks.length > 0 && renderFooter('')}
    </article>
  );
};

export default StorePopArtboardSolution;
