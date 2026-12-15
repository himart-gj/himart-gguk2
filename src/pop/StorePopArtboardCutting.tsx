import React, { useRef } from 'react';
import {
  CuttingContourPass,
  parseRankGiantTokens,
  renderApplianceStickerVectorSvg,
  renderHimartCrownSvg,
  resolveApplianceIconKind,
} from './StorePopCuttingApplianceIcons';
import {
  buildCuttingSequentialPages,
  CUTTING_LAYER_LABELS,
  CuttingBadgeItem,
  CuttingLayerKey,
  CuttingLayerOffset,
  CuttingPopStyleCode,
  CuttingSheetGridKind,
  resolveCuttingBadgeMetrics,
  resolveCuttingSlotCount,
  SelectedCuttingLayerTarget,
} from './storePopIspConfig';
import {
  ensureReadableTextOnBg,
  getContrastRatio,
  getPopFontMetaById,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
import { getCachedCustomTemplates } from './storePopCustomTemplateEngine';
import { CustomPopTemplateDef } from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

function splitHeroLines(raw: string, fallback = ''): [string, string] {
  const s = String(raw || '').trim();
  const target = s || fallback;
  if (!target) return ['', ''];
  if (target.includes('\n')) {
    const parts = target
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
    return [parts[0] || target, parts.slice(1).join(' ')];
  }
  if (target.length >= 7 && target.includes(' ')) {
    const words = target.split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  if (target.length >= 8) {
    const mid = Math.ceil(target.length / 2);
    return [target.slice(0, mid), target.slice(mid)];
  }
  return [target, ''];
}

interface GlueAnchor {
  x: number;
  y: number;
  r: number;
}

function renderSilhouetteGlueBridges(
  anchors: GlueAnchor[],
  strokeCol: string,
  extraW: number,
  dashed = false
): React.ReactNode {
  if (anchors.length < 2) return null;
  const hub = anchors[0];
  return (
    <g aria-hidden="true">
      {anchors.slice(1).map((pt, idx) => {
        const w = Math.max(24, Math.min(hub.r, pt.r) + extraW);
        return (
          <line
            key={`glue_${idx}`}
            x1={hub.x}
            y1={hub.y}
            x2={pt.x}
            y2={pt.y}
            stroke={strokeCol}
            strokeWidth={w}
            strokeLinecap="round"
            strokeDasharray={dashed ? '10 8' : undefined}
          />
        );
      })}
    </g>
  );
}

export interface StorePopArtboardCuttingProps {
  ctx: ArtboardSharedCtx;
  customTemplates?: CustomPopTemplateDef[];
  selectedCuttingTarget?: SelectedCuttingLayerTarget | null;
  onSelectCuttingTarget?: (target: SelectedCuttingLayerTarget | null) => void;
  onUpdateCuttingLayerOffset?: (
    badgeIndex: number,
    layer: CuttingLayerKey,
    offset: CuttingLayerOffset
  ) => void;
  onUpdateCuttingBadgeScale?: (badgeIndex: number, nextBadgeScale: number) => void;
}

interface LayerDragSession {
  mode: 'layer_move' | 'badge_resize';
  pointerId: number;
  origBadgeIdx: number;
  layer: CuttingLayerKey;
  svgEl: SVGSVGElement | null;
  cellEl: HTMLElement | null;
  viewBoxW: number;
  viewBoxH: number;
  tiltDeg: number;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origBadgeScale: number;
}

export const StorePopArtboardCutting: React.FC<StorePopArtboardCuttingProps> = ({
  ctx,
  customTemplates,
  selectedCuttingTarget,
  onSelectCuttingTarget,
  onUpdateCuttingLayerOffset,
  onUpdateCuttingBadgeScale,
}) => {
  const rawSvgUid = React.useId();
  const svgUid = rawSvgUid.replace(/[^a-zA-Z0-9_-]/g, '') || 'cut';
  const dragSessionRef = useRef<LayerDragSession | null>(null);

  const {
    spec,
    theme,
    isWide,
    surfaceBg,
    titleColor,
    priceColor,
    headlineFontFamily,
    titleScale,
    thumbnailMode,
    baseBoardStyle,
    interactive,
  } = ctx;

  const isInteractive = Boolean(interactive && !thumbnailMode);
  const sheetVariant = ((spec.cuttingVariant as CuttingPopStyleCode) || 'A') as CuttingPopStyleCode;
  const ct = spec.cutting;

  const slotCount = resolveCuttingSlotCount(spec.fmt, ct.sheetGrid);
  const resolvedGrid: CuttingSheetGridKind =
    slotCount === 1 ? '1up' : slotCount === 2 ? '2up' : slotCount === 4 ? '4up' : '6up';

  const sequentialPages = buildCuttingSequentialPages(ct, spec.fmt);
  const safePageIdx = Math.min(
    Math.max(0, Number(ct.previewPageIndex) || 0),
    Math.max(0, sequentialPages.length - 1)
  );
  const activePage = sequentialPages[safePageIdx] || sequentialPages[0];
  const rawBadges: CuttingBadgeItem[] =
    activePage && activePage.badges.length > 0
      ? activePage.badges
      : thumbnailMode && ct.badges[0]
      ? [ct.badges[0]]
      : [];

  const cols =
    resolvedGrid === '1up'
      ? 1
      : resolvedGrid === '2up'
      ? isWide
        ? 2
        : 1
      : resolvedGrid === '4up'
      ? 2
      : isWide
      ? 3
      : 2;
  const rows =
    resolvedGrid === '1up'
      ? 1
      : resolvedGrid === '2up'
      ? isWide
        ? 1
        : 2
      : resolvedGrid === '4up'
      ? 2
      : isWide
      ? 2
      : 3;

  const globalMasterScale = Math.max(0.45, Math.min(1.65, (ct.badgeScalePct ?? 100) / 100));
  const showHeaderGuide = !ct.hideSheetHeader && resolvedGrid !== '1up';

  const cc = spec.colorConfig;
  const manual = cc?.manualSlots || {};

  const defaultHeadlineFont =
    spec.typoConfig?.fontId && spec.typoConfig.fontId !== 'pretendard'
      ? headlineFontFamily
      : "'Cafe24Ssurround', 'GmarketSans', 'Pretendard Variable', sans-serif";

  const startLayerDrag = (
    e: React.PointerEvent<SVGGElement>,
    origBadgeIdx: number,
    layer: CuttingLayerKey,
    curOff: CuttingLayerOffset,
    tiltDeg: number,
    viewBoxW: number,
    viewBoxH: number
  ) => {
    if (!isInteractive) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onSelectCuttingTarget?.({ badgeIndex: origBadgeIdx, layer });
    dragSessionRef.current = {
      mode: 'layer_move',
      pointerId: e.pointerId,
      origBadgeIdx,
      layer,
      svgEl: e.currentTarget.ownerSVGElement,
      cellEl: null,
      viewBoxW,
      viewBoxH,
      tiltDeg,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: curOff.x,
      origY: curOff.y,
      origBadgeScale: 1,
    };
  };

  const handleLayerPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    const ds = dragSessionRef.current;
    if (!ds || ds.mode !== 'layer_move' || !ds.svgEl || !onUpdateCuttingLayerOffset) return;
    const rect = ds.svgEl.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return;
    const pxPerUnit = Math.min(rect.width / ds.viewBoxW, rect.height / ds.viewBoxH);
    if (pxPerUnit <= 0.0001) return;

    const svgDx = (e.clientX - ds.startClientX) / pxPerUnit;
    const svgDy = (e.clientY - ds.startClientY) / pxPerUnit;
    const rad = (ds.tiltDeg * Math.PI) / 180;
    const localDx = svgDx * Math.cos(rad) + svgDy * Math.sin(rad);
    const localDy = -svgDx * Math.sin(rad) + svgDy * Math.cos(rad);

    const nextX = Math.max(-180, Math.min(180, Math.round(ds.origX + localDx)));
    const nextY = Math.max(-140, Math.min(140, Math.round(ds.origY + localDy)));
    onUpdateCuttingLayerOffset(ds.origBadgeIdx, ds.layer, { x: nextX, y: nextY });
  };

  const endPointerDrag = (e: React.PointerEvent<Element>) => {
    if (!dragSessionRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragSessionRef.current = null;
  };

  const startBadgeResizeDrag = (
    e: React.PointerEvent<HTMLElement>,
    origBadgeIdx: number,
    curBadgeScale: number
  ) => {
    if (!isInteractive || !onUpdateCuttingBadgeScale) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onSelectCuttingTarget?.({
      badgeIndex: origBadgeIdx,
      layer: selectedCuttingTarget?.badgeIndex === origBadgeIdx ? selectedCuttingTarget.layer : 'main',
    });
    dragSessionRef.current = {
      mode: 'badge_resize',
      pointerId: e.pointerId,
      origBadgeIdx,
      layer: 'main',
      svgEl: null,
      cellEl: e.currentTarget.parentElement,
      viewBoxW: 508,
      viewBoxH: 368,
      tiltDeg: 0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: 0,
      origY: 0,
      origBadgeScale: curBadgeScale,
    };
  };

  const handleBadgeResizeMove = (e: React.PointerEvent<HTMLElement>) => {
    const ds = dragSessionRef.current;
    if (!ds || ds.mode !== 'badge_resize' || !onUpdateCuttingBadgeScale) return;
    const basePx = ds.cellEl ? Math.max(120, ds.cellEl.getBoundingClientRect().width) : 220;
    const delta = ((e.clientX - ds.startClientX) + (e.clientY - ds.startClientY)) / basePx;
    const next = Math.max(0.55, Math.min(1.55, Number((ds.origBadgeScale + delta * 0.85).toFixed(2))));
    onUpdateCuttingBadgeScale(ds.origBadgeIdx, next);
  };

  const renderCellWrapper = (params: {
    b: CuttingBadgeItem;
    cellIdx: number;
    origBadgeIdx: number;
    badgeScale: number;
    effectiveScale: number;
    dataCuttingMode?: string;
    svgNode: React.ReactNode;
  }) => {
    const {
      b,
      cellIdx,
      origBadgeIdx,
      badgeScale,
      effectiveScale,
      dataCuttingMode,
      svgNode,
    } = params;
    const isBadgeSelected =
      isInteractive && selectedCuttingTarget?.badgeIndex === origBadgeIdx;
    const activeLayerLabel =
      isBadgeSelected && selectedCuttingTarget
        ? CUTTING_LAYER_LABELS[selectedCuttingTarget.layer]
        : '';

    return (
      <div
        key={`${b.id}_${cellIdx}`}
        data-cutting-mode={dataCuttingMode}
        data-cutting-slot={origBadgeIdx}
        onClick={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          onSelectCuttingTarget?.({
            badgeIndex: origBadgeIdx,
            layer:
              selectedCuttingTarget?.badgeIndex === origBadgeIdx
                ? selectedCuttingTarget.layer
                : 'main',
          });
        }}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: isBadgeSelected ? 25 : Math.max(1, Math.round(effectiveScale * 10)),
          borderRadius: '18px',
          outline: isBadgeSelected ? '2.5px dashed #2563EB' : 'none',
          outlineOffset: '-3px',
          background: isBadgeSelected ? 'rgba(37, 99, 235, 0.035)' : 'transparent',
          cursor: isInteractive ? 'pointer' : undefined,
        }}
      >
        {isBadgeSelected && (
          <div
            className="no-print"
            style={{
              position: 'absolute',
              top: '4px',
              left: '6px',
              zIndex: 30,
              padding: '2px 8px',
              borderRadius: '99px',
              background: '#1D4ED8',
              color: '#FFFFFF',
              fontSize: '10.5px',
              fontWeight: 900,
              boxShadow: '0 3px 10px rgba(29,78,216,0.28)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            #{origBadgeIdx + 1}번 배지 ({Math.round(badgeScale * 100)}%) · {activeLayerLabel} 드래그
          </div>
        )}

        <div
          style={{
            width: resolvedGrid === '1up' ? '94%' : resolvedGrid === '2up' ? '92%' : '88%',
            height: resolvedGrid === '1up' ? '92%' : resolvedGrid === '2up' ? '89%' : '85%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
            transformOrigin: 'center center',
          }}
        >
          {svgNode}

          {ct.showFoldGuide && (
            <div
              style={{
                marginTop: '-6px',
                padding: '3px 14px',
                borderRadius: '99px',
                border: '1.5px dashed #94A3B8',
                background: 'rgba(248,250,252,0.94)',
                fontSize: '10.5px',
                fontWeight: 800,
                color: '#475569',
                whiteSpace: 'nowrap',
              }}
            >
              ▲ 모서리 돌출선 · 아래쪽 테이프 부착
            </div>
          )}
        </div>

        {isBadgeSelected && onUpdateCuttingBadgeScale && (
          <span
            className="no-print"
            title="드래그하여 이 배지 1개만 독립 크기 조절"
            onPointerDown={(e) => startBadgeResizeDrag(e, origBadgeIdx, badgeScale)}
            onPointerMove={handleBadgeResizeMove}
            onPointerUp={endPointerDrag}
            onPointerCancel={endPointerDrag}
            style={{
              position: 'absolute',
              right: '4px',
              bottom: '4px',
              zIndex: 32,
              width: '26px',
              height: '26px',
              borderRadius: '99px',
              background: '#2563EB',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'nwse-resize',
              touchAction: 'none',
              boxShadow: '0 4px 12px rgba(37,99,235,0.38)',
            }}
          >
            ↘
          </span>
        )}
      </div>
    );
  };

  const renderDieCutStickerSvg = (b: CuttingBadgeItem, cellIdx: number) => {
    const origBadgeIdx =
      ct.fillMode === 'duplicate_first'
        ? 0
        : activePage?.sourceIndices?.[cellIdx] ?? cellIdx;

    const styleCode: CuttingPopStyleCode =
      ct.fillMode === 'duplicate_first'
        ? sheetVariant
        : b.styleOverride || sheetVariant || 'A';

    const [line1, line2] = splitHeroLines(
      b.mainTitle,
      thumbnailMode ? '판매 1위' : ''
    );
    const hasKicker = isMeaningfulPopValue(b.topKicker);
    const hasCategory = isMeaningfulPopValue(b.categoryLabel);
    const hasSub = isMeaningfulPopValue(b.subCopy);
    const hasCustomImg = Boolean(b.customImg && String(b.customImg).trim());

    if (!line1 && !hasCategory && !hasKicker && !hasSub && !hasCustomImg) {
      return <div key={`${b.id}_${cellIdx}`} style={{ width: '100%', height: '100%' }} />;
    }

    const m = resolveCuttingBadgeMetrics(b, ct);
    const effectiveBadgeScale = Math.max(
      0.45,
      Math.min(1.65, Number((globalMasterScale * m.badgeScale).toFixed(3)))
    );

    const badgeMainFont = b.mainFontId
      ? getPopFontMetaById(b.mainFontId).cssFamily
      : defaultHeadlineFont;
    const badgeMainWeight = b.mainWeight || spec.typoConfig?.headlineWeight || 900;
    const badgeTopFont = b.topSubFontId
      ? getPopFontMetaById(b.topSubFontId).cssFamily
      : "'GmarketSans', 'Pretendard Variable', sans-serif";
    const badgeBotFont = b.bottomSubFontId
      ? getPopFontMetaById(b.bottomSubFontId).cssFamily
      : "'GmarketSans', 'Pretendard Variable', sans-serif";

    const layerTransform = (k: CuttingLayerKey, extraScale = 1, pivotX = 230, pivotY = 192) => {
      const off = m.offsets[k];
      const parts: string[] = [];
      if (off.x !== 0 || off.y !== 0) {
        parts.push(`translate(${off.x}, ${off.y})`);
      }
      if (extraScale !== 1) {
        parts.push(
          `translate(${pivotX}, ${pivotY}) scale(${extraScale}) translate(${-pivotX}, ${-pivotY})`
        );
      }
      return parts.length > 0 ? parts.join(' ') : undefined;
    };

    const customPool = customTemplates || getCachedCustomTemplates();
    const matchedCustomCut = String(styleCode).startsWith('custom_')
      ? customPool.find((c) => c.id === styleCode)
      : undefined;

    /* ═══════════════════════════════════════════════════════════════════════
       분기 1: AI 순수 글자 벡터 다이컷 (typo_only) — 5-Stage 칼선 고정 + 동적 Z-Order
       ═══════════════════════════════════════════════════════════════════════ */
    if (
      matchedCustomCut &&
      matchedCustomCut.cuttingMeta?.cuttingMode === 'typo_only' &&
      matchedCustomCut.cuttingMeta.typoRecipe
    ) {
      const rec = matchedCustomCut.cuttingMeta.typoRecipe;
      const recFontCss = b.mainFontId
        ? getPopFontMetaById(b.mainFontId).cssFamily
        : getPopFontMetaById(rec.fontId).cssFamily;

      const tMarginCol = manual.cardColor ? surfaceBg : rec.stickerMarginColor || '#FFFFFF';
      const tKeylineCol = manual.headerColor ? theme.primary : rec.keylineColor || '#0F172A';
      const tExtrudeCol = manual.headerColor
        ? mixHexColors(theme.primary, '#000000', 0.4)
        : rec.extrudeColor || '#090D16';
      const tBaseFill =
        b.mainColor ||
        (manual.priceColor
          ? priceColor
          : b.rankNum === 2
          ? '#2563EB'
          : b.rankNum === 3
          ? '#EA580C'
          : rec.heroFillStart || '#E60012');
      const tEndFill =
        b.mainColor || manual.priceColor || b.rankNum === 2 || b.rankNum === 3
          ? mixHexColors(tBaseFill, '#FFFFFF', 0.26)
          : rec.heroFillEnd || mixHexColors(tBaseFill, '#FFFFFF', 0.24);
      const tInnerStroke = rec.innerStrokeColor || '#FFFFFF';
      const tAccentCol = manual.accentColor ? theme.gold : rec.accentColor || '#FACC15';
      const tRibbonBg = manual.headerColor ? theme.primary : rec.ribbonBgColor || tKeylineCol;
      const tTopFg =
        b.topSubColor ||
        ensureReadableTextOnBg(
          manual.titleColor ? titleColor : rec.ribbonTextColor || '#FFFFFF',
          tRibbonBg,
          4.5
        );
      const tBotFg =
        b.bottomSubColor ||
        ensureReadableTextOnBg(
          manual.titleColor ? titleColor : rec.ribbonTextColor || '#FFFFFF',
          tRibbonBg,
          4.5
        );

      const tMaxLen = Math.max(line1.length, line2.length, 3);
      const tBasePx = line2
        ? tMaxLen <= 4
          ? 70
          : tMaxLen <= 6
          ? 58
          : 47
        : tMaxLen <= 4
        ? 86
        : tMaxLen <= 5
        ? 74
        : tMaxLen <= 6
        ? 62
        : 50;
      const tHeroPx = Math.max(20, Math.round(tBasePx * titleScale * m.mainFontScale));
      const tSpanHalf = Math.min(256, Math.max(92, Math.round((tMaxLen * tHeroPx * 0.84) / 2)));
      const isDefaultBadgeTilt =
        b.tiltDeg == null || b.tiltDeg === -6 || b.tiltDeg === -5 || b.tiltDeg === -4 || b.tiltDeg === -3;
      const tTilt = !isDefaultBadgeTilt ? (b.tiltDeg as number) : rec.defaultTiltDeg ?? -3;

      const tGradId = `typo_cut_grad_${svgUid}_${cellIdx}`;
      const tShadowId = `typo_cut_sh_${svgUid}_${cellIdx}`;
      const tArc1Id = `typo_arc1_${svgUid}_${cellIdx}`;
      const tArc2Id = `typo_arc2_${svgUid}_${cellIdx}`;

      const tHeroMidY = line2 ? 192 : 198;
      const tLine1Y = line2
        ? tHeroMidY - Math.round(tHeroPx * 0.46)
        : tHeroMidY + Math.round(tHeroPx * 0.3);
      const tLine2Y = tHeroMidY + Math.round(tHeroPx * 0.64);

      const topTxt = hasCategory ? b.categoryLabel : hasKicker ? b.topKicker : '';
      const topFontPx = Math.round(17.5 * m.topSubFontScale);
      const botFontPx = Math.round(16.5 * m.bottomSubFontScale);
      const topH = Math.round(35 * m.topSubFontScale);
      const botH = Math.round(35 * m.bottomSubFontScale);
      const topW = Math.min(430, Math.max(146 * m.topSubFontScale, topTxt.length * topFontPx * 1.04 + 44 * m.topSubFontScale));
      const subW = Math.min(450, Math.max(170 * m.bottomSubFontScale, (b.subCopy || '').length * botFontPx * 1.02 + 48 * m.bottomSubFontScale));

      const tTopY =
        (line2 ? tLine1Y - Math.round(tHeroPx * 0.96) - 8 : tLine1Y - Math.round(tHeroPx * 0.92)) -
        Math.max(0, Math.round((topH - 35) / 2));
      const tBotY = (line2 ? tLine2Y : tLine1Y) + 36 + Math.max(0, Math.round((botH - 35) / 2));

      const isArch = rec.kineticStyle === 'arch_wave';
      const isBounce = rec.kineticStyle === 'step_bounce';
      const line1X = isBounce && line2 ? 216 : 230;
      const line2X = isBounce && line2 ? 244 : 230;

      const marginW = rec.stickerMarginPx || 38;
      const keyW = rec.outerKeylinePx || 15;
      const exDx = rec.extrudeStyle === 'flat_kisscut' ? 0 : rec.extrudeDx ?? 5;
      const exDy = rec.extrudeStyle === 'flat_kisscut' ? 0 : rec.extrudeDy ?? 8;

      const maxAbsDx = Math.max(
        Math.abs(m.offsets.main.x),
        Math.abs(m.offsets.topSub.x),
        Math.abs(m.offsets.bottomSub.x),
        Math.abs(m.offsets.decor.x)
      );
      const maxAbsDy = Math.max(
        Math.abs(m.offsets.main.y),
        Math.abs(m.offsets.topSub.y),
        Math.abs(m.offsets.bottomSub.y),
        Math.abs(m.offsets.decor.y)
      );
      const vbHalfW = Math.max(254, tSpanHalf + 68 + maxAbsDx);
      const vbHalfH = Math.max(184, Math.round(tHeroPx * (line2 ? 1.45 : 1.05)) + 96 + maxAbsDy);
      const vbX = Math.round(230 - vbHalfW);
      const vbY = Math.round(188 - vbHalfH);
      const vbW = Math.round(vbHalfW * 2);
      const vbH = Math.round(vbHalfH * 2);
      const arcSpan = Math.max(192, tSpanHalf + 38);

      const passProps = (pass: CuttingContourPass, fgW = keyW) => {
        if (pass === 'cutline') {
          return {
            fill: 'none',
            stroke: '#64748B',
            strokeWidth: marginW + 9,
            strokeLinejoin: 'round' as const,
            strokeLinecap: 'round' as const,
            strokeDasharray: '10 8',
          };
        }
        if (pass === 'sticker_margin') {
          return {
            fill: tMarginCol,
            stroke: tMarginCol,
            strokeWidth: marginW,
            strokeLinejoin: 'round' as const,
            strokeLinecap: 'round' as const,
          };
        }
        if (pass === 'extrude_3d') {
          return {
            fill: tExtrudeCol,
            stroke: tExtrudeCol,
            strokeWidth: keyW + 4,
            strokeLinejoin: 'round' as const,
            strokeLinecap: 'round' as const,
          };
        }
        if (pass === 'keyline') {
          return {
            fill: tKeylineCol,
            stroke: tKeylineCol,
            strokeWidth: keyW + 2,
            strokeLinejoin: 'round' as const,
            strokeLinecap: 'round' as const,
          };
        }
        return {
          paintOrder: 'stroke fill' as const,
          stroke: tKeylineCol,
          strokeWidth: fgW,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      };

      const renderTypoLayer = (layerKey: CuttingLayerKey, pass: CuttingContourPass) => {
        const isFg = pass === 'foreground';
        if (layerKey === 'decor') {
          const resolvedIcon =
            b.applianceIcon && b.applianceIcon !== 'auto'
              ? b.applianceIcon
              : rec.applianceIcon && rec.applianceIcon !== 'auto'
              ? rec.applianceIcon
              : rec.applianceIcon === 'auto'
              ? resolveApplianceIconKind('auto', b.categoryLabel, b.mainTitle, b.subCopy)
              : 'none';
          const hasMicro = rec.microOrnament && rec.microOrnament !== 'none';
          if (!hasMicro && resolvedIcon === 'none') return null;
          const sp = passProps(pass, 7);
          return (
            <g transform={layerTransform('decor', m.decorScale, 230, tHeroMidY)}>
              {resolvedIcon !== 'none' && (
                <g transform={`translate(${230 - tSpanHalf - 44}, ${tHeroMidY - 8}) scale(0.76)`}>
                  {renderApplianceStickerVectorSvg({
                    iconKind: resolvedIcon,
                    pass,
                    sp,
                    keylineCol: tKeylineCol,
                    accentCol: tAccentCol,
                    primaryCol: tBaseFill,
                  })}
                </g>
              )}
              {rec.microOrnament === 'underline_swoosh' && (
                <path
                  d={`M ${230 - tSpanHalf * 0.88} ${(line2 ? tLine2Y : tLine1Y) + 18} Q 230 ${(line2 ? tLine2Y : tLine1Y) + 4} ${230 + tSpanHalf * 0.88} ${(line2 ? tLine2Y : tLine1Y) + 16}`}
                  {...sp}
                  fill="none"
                  stroke={isFg ? tAccentCol : sp.stroke}
                  strokeWidth={isFg ? 11 : sp.strokeWidth}
                />
              )}
              {rec.microOrnament === 'quote_marks' && (
                <g>
                  <path
                    d={`M ${230 - tSpanHalf - 16} ${tLine1Y - 38} l -8 -18 M ${230 - tSpanHalf - 28} ${tLine1Y - 28} l -14 -10`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? tAccentCol : sp.stroke}
                    strokeWidth={isFg ? 8 : sp.strokeWidth}
                  />
                  <path
                    d={`M ${230 + tSpanHalf + 16} ${tLine1Y - 38} l 8 -18 M ${230 + tSpanHalf + 28} ${tLine1Y - 28} l 14 -10`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? tAccentCol : sp.stroke}
                    strokeWidth={isFg ? 8 : sp.strokeWidth}
                  />
                </g>
              )}
              {rec.microOrnament === 'sparkle_clean' && (
                <g>
                  <path
                    d={`M ${230 + tSpanHalf + 12} ${tHeroMidY - 20} l 5 -14 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 Z`}
                    {...sp}
                    fill={isFg ? tAccentCol : sp.fill}
                  />
                  <path
                    d={`M ${230 - tSpanHalf - 18} ${tHeroMidY + 14} l 4 -11 l 4 11 l 11 4 l -11 4 l -4 11 l -4 -11 l -11 -4 Z`}
                    {...sp}
                    fill={isFg ? '#FFFFFF' : sp.fill}
                  />
                </g>
              )}
              {rec.microOrnament === 'crown_tip' && (
                <g
                  transform={`translate(${Math.min(350, 230 + tSpanHalf * 0.56)}, ${tTopY - (topTxt && rec.ribbonStyle !== 'none' ? 18 : 2)}) rotate(12) scale(0.84)`}
                >
                  {renderHimartCrownSvg({
                    pass,
                    sp,
                    goldCol: tAccentCol,
                    keylineCol: tKeylineCol,
                    jewelCol: tBaseFill,
                  })}
                </g>
              )}
              {rec.microOrnament === 'thunder_sparks' && (
                <g>
                  <polygon
                    points={`${230 - tSpanHalf - 12},${tHeroMidY - 18} ${230 - tSpanHalf - 40},${tHeroMidY - 34} ${230 - tSpanHalf - 28},${tHeroMidY - 6} ${230 - tSpanHalf - 46},${tHeroMidY + 4} ${230 - tSpanHalf - 18},${tHeroMidY + 16}`}
                    {...sp}
                    fill={isFg ? tAccentCol : sp.fill}
                  />
                  <polygon
                    points={`${230 + tSpanHalf + 12},${tHeroMidY - 18} ${230 + tSpanHalf + 40},${tHeroMidY - 34} ${230 + tSpanHalf + 28},${tHeroMidY - 6} ${230 + tSpanHalf + 46},${tHeroMidY + 4} ${230 + tSpanHalf + 18},${tHeroMidY + 16}`}
                    {...sp}
                    fill={isFg ? tAccentCol : sp.fill}
                  />
                </g>
              )}
            </g>
          );
        }

        if (layerKey === 'topSub' || layerKey === 'bottomSub') {
          const isBot = layerKey === 'bottomSub';
          const txt = isBot ? (hasSub ? b.subCopy : '') : topTxt;
          if (!txt || rec.ribbonStyle === 'none') return null;
          const yPos = isBot ? tBotY + (isArch ? 8 : 2) : tTopY - (isArch ? 18 : 6);
          const wPx = isBot ? subW : topW;
          const hPx = isBot ? botH : topH;
          const fPx = isBot ? botFontPx : topFontPx;
          const fontFam = isBot ? badgeBotFont : badgeTopFont;
          const fgCol = isBot ? tBotFg : tTopFg;
          const rp = passProps(pass, 6);

          if (rec.ribbonStyle === 'minimal_underline') {
            return (
              <g transform={layerTransform(layerKey)}>
                <g transform={`translate(230, ${yPos})`}>
                  <text
                    x="0"
                    y="5"
                    textAnchor="middle"
                    {...passProps(pass, 9)}
                    fill={isFg ? (isBot ? b.bottomSubColor || tKeylineCol : b.topSubColor || tKeylineCol) : rp.fill}
                    stroke={isFg ? '#FFFFFF' : rp.stroke}
                    style={{
                      fontFamily: fontFam,
                      fontSize: `${fPx + 1}px`,
                      fontWeight: 900,
                    }}
                  >
                    {txt}
                  </text>
                </g>
              </g>
            );
          }

          const isSlanted = rec.ribbonStyle === 'slanted_tape';
          const isOutline = rec.ribbonStyle === 'outline_tag';
          const boxFill = isFg ? (isOutline ? '#FFFFFF' : tRibbonBg) : rp.fill;
          const txtFill = isOutline
            ? (isBot ? b.bottomSubColor : b.topSubColor) || tKeylineCol
            : fgCol;

          return (
            <g transform={layerTransform(layerKey)}>
              <g transform={`translate(230, ${yPos}) ${isSlanted ? 'skewX(-10)' : ''}`}>
                <rect
                  x={-wPx / 2}
                  y={-hPx / 2}
                  width={wPx}
                  height={hPx}
                  rx={isSlanted ? 5 : Math.round(hPx / 2)}
                  {...rp}
                  fill={boxFill}
                  stroke={isFg ? tKeylineCol : rp.stroke}
                  strokeWidth={isFg ? (isOutline ? 3.5 : 2.5) : rp.strokeWidth}
                />
                {isFg && (
                  <text
                    x="0"
                    y={Math.round(fPx * 0.34)}
                    textAnchor="middle"
                    fill={txtFill}
                    style={{
                      fontFamily: fontFam,
                      fontSize: `${fPx}px`,
                      fontWeight: 900,
                    }}
                  >
                    {txt}
                  </text>
                )}
              </g>
            </g>
          );
        }

        // layerKey === 'main'
        if (!line1) return null;
        const txP = passProps(pass, keyW);
        const renderSingleLine = (
          str: string,
          xPos: number,
          yPos: number,
          arcId: string,
          sizePx: number
        ) => {
          if (!str) return null;
          if (isArch) {
            return (
              <>
                <text
                  {...txP}
                  fill={isFg ? tBaseFill : txP.fill}
                  style={{
                    fontFamily: recFontCss,
                    fontSize: `${Math.round(sizePx * 0.94)}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.02em',
                  }}
                >
                  <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
                    {str}
                  </textPath>
                </text>
                {isFg && rec.innerHighlightStrokePx > 0 && (
                  <text
                    fill={tBaseFill}
                    stroke={tInnerStroke}
                    strokeWidth={rec.innerHighlightStrokePx}
                    paintOrder="stroke fill"
                    strokeLinejoin="round"
                    style={{
                      fontFamily: recFontCss,
                      fontSize: `${Math.round(sizePx * 0.94)}px`,
                      fontWeight: badgeMainWeight,
                      letterSpacing: '-0.02em',
                      pointerEvents: 'none',
                    }}
                  >
                    <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
                      {str}
                    </textPath>
                  </text>
                )}
                {isFg && (
                  <text
                    className="cutting-print-grad-text"
                    fill={`url(#${tGradId})`}
                    stroke="none"
                    style={{
                      fontFamily: recFontCss,
                      fontSize: `${Math.round(sizePx * 0.94)}px`,
                      fontWeight: badgeMainWeight,
                      letterSpacing: '-0.02em',
                      pointerEvents: 'none',
                    }}
                  >
                    <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
                      {str}
                    </textPath>
                  </text>
                )}
              </>
            );
          }
          return (
            <>
              <text
                x={xPos}
                y={yPos}
                textAnchor="middle"
                {...txP}
                fill={isFg ? tBaseFill : txP.fill}
                style={{
                  fontFamily: recFontCss,
                  fontSize: `${sizePx}px`,
                  fontWeight: badgeMainWeight,
                  letterSpacing: '-0.03em',
                }}
              >
                {str}
              </text>
              {isFg && rec.innerHighlightStrokePx > 0 && (
                <text
                  x={xPos}
                  y={yPos}
                  textAnchor="middle"
                  fill={tBaseFill}
                  stroke={tInnerStroke}
                  strokeWidth={rec.innerHighlightStrokePx}
                  paintOrder="stroke fill"
                  strokeLinejoin="round"
                  style={{
                    fontFamily: recFontCss,
                    fontSize: `${sizePx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.03em',
                    pointerEvents: 'none',
                  }}
                >
                  {str}
                </text>
              )}
              {isFg && (
                <text
                  className="cutting-print-grad-text"
                  x={xPos}
                  y={yPos}
                  textAnchor="middle"
                  fill={`url(#${tGradId})`}
                  stroke="none"
                  style={{
                    fontFamily: recFontCss,
                    fontSize: `${sizePx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.03em',
                    pointerEvents: 'none',
                  }}
                >
                  {str}
                </text>
              )}
            </>
          );
        };

        return (
          <g transform={layerTransform('main')}>
            {renderSingleLine(line1, line1X, tLine1Y, tArc1Id, tHeroPx)}
            {line2 && renderSingleLine(line2, line2X, tLine2Y, tArc2Id, tHeroPx)}
          </g>
        );
      };

      const typoAnchors: GlueAnchor[] = [
        { x: 230 + m.offsets.main.x, y: tHeroMidY + m.offsets.main.y, r: Math.max(44, Math.round(tHeroPx * 0.65)) },
      ];
      if (topTxt && rec.ribbonStyle !== 'none') {
        typoAnchors.push({ x: 230 + m.offsets.topSub.x, y: tTopY + m.offsets.topSub.y, r: Math.round(topH * 0.85) });
      }
      if (hasSub && rec.ribbonStyle !== 'none') {
        typoAnchors.push({ x: 230 + m.offsets.bottomSub.x, y: tBotY + m.offsets.bottomSub.y, r: Math.round(botH * 0.85) });
      }

      const renderTypoBackgroundPass = (pass: Exclude<CuttingContourPass, 'foreground'>) => {
        if (pass === 'extrude_3d' && exDx === 0 && exDy === 0) return null;
        const transformStr =
          pass === 'extrude_3d'
            ? `translate(${exDx}, ${exDy}) rotate(${tTilt} 230 192)`
            : `rotate(${tTilt} 230 192)`;
        return (
          <g transform={transformStr} style={{ pointerEvents: 'none' }}>
            {pass === 'cutline' && renderSilhouetteGlueBridges(typoAnchors, '#64748B', marginW + 14, true)}
            {pass === 'sticker_margin' && renderSilhouetteGlueBridges(typoAnchors, tMarginCol, marginW + 6, false)}
            {renderTypoLayer('decor', pass)}
            {renderTypoLayer('bottomSub', pass)}
            {renderTypoLayer('topSub', pass)}
            {renderTypoLayer('main', pass)}
          </g>
        );
      };

      const svgNode = (
        <svg
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id={tGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={tEndFill} />
              <stop offset="62%" stopColor={tBaseFill} />
              <stop offset="100%" stopColor={mixHexColors(tBaseFill, '#000000', 0.16)} />
            </linearGradient>
            <filter id={tShadowId} x="-35%" y="-35%" width="170%" height="175%" colorInterpolationFilters="sRGB">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.18" />
            </filter>
            <path
              id={tArc1Id}
              d={`M ${230 - arcSpan} ${tLine1Y + 26} Q 230 ${tLine1Y - 46} ${230 + arcSpan} ${tLine1Y + 26}`}
              fill="none"
            />
            <path
              id={tArc2Id}
              d={`M ${230 - arcSpan} ${tLine2Y + 26} Q 230 ${tLine2Y - 42} ${230 + arcSpan} ${tLine2Y + 26}`}
              fill="none"
            />
          </defs>

          {ct.showCutLine && renderTypoBackgroundPass('cutline')}
          <g className="cutting-print-no-filter" filter={`url(#${tShadowId})`} style={{ pointerEvents: 'none' }}>
            {renderTypoBackgroundPass('sticker_margin')}
          </g>
          {renderTypoBackgroundPass('extrude_3d')}
          {renderTypoBackgroundPass('keyline')}

          {/* Stage 4: 동적 Z-Order 전경 (맨뒤 -> 맨앞 순서) */}
          <g transform={`rotate(${tTilt} 230 192)`}>
            {m.layerOrder.map((lk) => {
              const content = renderTypoLayer(lk, 'foreground');
              if (!content) return null;
              return (
                <g
                  key={`fg_${lk}`}
                  data-cut-layer={lk}
                  style={{
                    cursor: isInteractive ? 'grab' : undefined,
                    touchAction: isInteractive ? 'none' : undefined,
                  }}
                  onPointerDown={(e) =>
                    startLayerDrag(e, origBadgeIdx, lk, m.offsets[lk], tTilt, vbW, vbH)
                  }
                  onPointerMove={handleLayerPointerMove}
                  onPointerUp={endPointerDrag}
                  onPointerCancel={endPointerDrag}
                >
                  {content}
                </g>
              );
            })}
          </g>
        </svg>
      );

      return renderCellWrapper({
        b,
        cellIdx,
        origBadgeIdx,
        badgeScale: m.badgeScale,
        effectiveScale: effectiveBadgeScale,
        dataCuttingMode: 'typo_only',
        svgNode,
      });
    }

    /* ═══════════════════════════════════════════════════════════════════════
       분기 2: AI 아트워크 엠블럼 커팅 (matchedCustomCut artwork_emblem)
       ═══════════════════════════════════════════════════════════════════════ */
    if (matchedCustomCut) {
      const cMeta = matchedCustomCut.cuttingMeta;
      const cutPath =
        cMeta?.cutlineSvgPath ||
        'M 56 42 L 404 42 Q 432 42 432 70 L 432 298 Q 432 326 404 326 L 56 326 Q 28 326 28 298 L 28 70 Q 28 42 56 42 Z';
      const customMarginCol = manual.cardColor ? surfaceBg : '#FFFFFF';
      const customStrokeCol = manual.headerColor
        ? theme.primary
        : cMeta?.heroStrokeColor || '#0F172A';
      const baseCustomHeroCol =
        b.mainColor ||
        (manual.priceColor
          ? priceColor
          : b.rankNum === 2
          ? '#38BDF8'
          : b.rankNum === 3
          ? '#FB923C'
          : cMeta?.heroTextColor || '#FFE600');
      const customHeroEndCol = mixHexColors(baseCustomHeroCol, '#FFFFFF', 0.24);
      const customRibbonBg = manual.headerColor
        ? theme.primary
        : cMeta?.ribbonBgColor || '#0F172A';
      const customTopFg =
        b.topSubColor ||
        ensureReadableTextOnBg(
          manual.titleColor ? titleColor : cMeta?.ribbonTextColor || '#FFFFFF',
          customRibbonBg,
          4.5
        );
      const customBotFg =
        b.bottomSubColor ||
        ensureReadableTextOnBg(
          manual.titleColor ? titleColor : cMeta?.ribbonTextColor || '#FFFFFF',
          customRibbonBg,
          4.5
        );

      const cMaxLen = Math.max(line1.length, line2.length, 3);
      const cBaseHeroPx = line2
        ? cMaxLen <= 4
          ? 64
          : cMaxLen <= 6
          ? 52
          : 44
        : cMaxLen <= 4
        ? 78
        : cMaxLen <= 5
        ? 66
        : cMaxLen <= 6
        ? 56
        : 46;
      const cHeroPx = Math.max(20, Math.round(cBaseHeroPx * titleScale * m.mainFontScale));
      const cTilt = b.tiltDeg != null ? b.tiltDeg : -3;

      const cGradId = `custom_cut_grad_${svgUid}_${cellIdx}`;
      const cShadowId = `custom_cut_sh_${svgUid}_${cellIdx}`;
      const normY368 = (val: number | undefined, fbRatio: number) =>
        val == null ? Math.round(fbRatio * 368) : val <= 2 ? Math.round(val * 368) : Math.round(val);
      const heroMidY = normY368(cMeta?.heroCenterY, 0.54);
      const cLine1Y = line2
        ? heroMidY - Math.round(cHeroPx * 0.22)
        : heroMidY + Math.round(cHeroPx * 0.32);
      const cLine2Y = heroMidY + Math.round(cHeroPx * 0.74);
      const kickerY = normY368(cMeta?.kickerCenterY, 0.21);
      const subY = normY368(cMeta?.subCenterY, 0.85);
      const topLabelText = hasCategory ? b.categoryLabel : hasKicker ? b.topKicker : '';
      const topFontPx = Math.round(18 * m.topSubFontScale);
      const botFontPx = Math.round(16.5 * m.bottomSubFontScale);
      const topPillH = Math.round(36 * m.topSubFontScale);
      const subPillH = Math.round(34 * m.bottomSubFontScale);
      const topPillW = Math.min(430, Math.max(150 * m.topSubFontScale, topLabelText.length * topFontPx * 1.04 + 46 * m.topSubFontScale));
      const subPillW = Math.min(440, Math.max(170 * m.bottomSubFontScale, b.subCopy.length * botFontPx * 1.02 + 62 * m.bottomSubFontScale));

      const renderCustomForegroundLayer = (lk: CuttingLayerKey) => {
        if (lk === 'decor') {
          if (!b.customImg) return null;
          return (
            <g transform={layerTransform('decor', m.decorScale, 381, 83)}>
              <image
                href={b.customImg}
                x="332"
                y="34"
                width="98"
                height="98"
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          );
        }
        if (lk === 'topSub') {
          if (!topLabelText) return null;
          return (
            <g transform={layerTransform('topSub')}>
              <g transform={`translate(230, ${kickerY})`}>
                <rect
                  x={-topPillW / 2}
                  y={-topPillH / 2}
                  width={topPillW}
                  height={topPillH}
                  rx={Math.round(topPillH / 2)}
                  fill={customRibbonBg}
                  stroke="#FFFFFF"
                  strokeWidth={3}
                />
                <text
                  x="0"
                  y={Math.round(topFontPx * 0.34)}
                  textAnchor="middle"
                  fill={customTopFg}
                  style={{
                    fontFamily: badgeTopFont,
                    fontSize: `${topFontPx}px`,
                    fontWeight: 800,
                  }}
                >
                  {topLabelText}
                </text>
              </g>
            </g>
          );
        }
        if (lk === 'bottomSub') {
          if (!hasSub) return null;
          return (
            <g transform={layerTransform('bottomSub')}>
              <g transform={`translate(230, ${subY})`}>
                <rect
                  x={-subPillW / 2}
                  y={-subPillH / 2}
                  width={subPillW}
                  height={subPillH}
                  rx={Math.round(subPillH * 0.42)}
                  fill={customRibbonBg}
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
                <text
                  x="0"
                  y={Math.round(botFontPx * 0.35)}
                  textAnchor="middle"
                  fill={customBotFg}
                  style={{
                    fontFamily: badgeBotFont,
                    fontSize: `${botFontPx}px`,
                    fontWeight: 800,
                  }}
                >
                  ★ {b.subCopy} ★
                </text>
              </g>
            </g>
          );
        }
        // main
        if (!line1) return null;
        return (
          <g transform={layerTransform('main')}>
            {[
              { str: line1, yy: cLine1Y },
              ...(line2 ? [{ str: line2, yy: cLine2Y }] : []),
            ].map((ln, lIdx) => (
              <g key={lIdx}>
                <text
                  x="230"
                  y={ln.yy + 5}
                  textAnchor="middle"
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${cHeroPx}px`,
                    fontWeight: badgeMainWeight,
                    fill: customStrokeCol,
                    stroke: customStrokeCol,
                    strokeWidth: 18,
                    strokeLinejoin: 'round',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {ln.str}
                </text>
                <text
                  x="230"
                  y={ln.yy}
                  textAnchor="middle"
                  fill={baseCustomHeroCol}
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${cHeroPx}px`,
                    fontWeight: badgeMainWeight,
                    fill: baseCustomHeroCol,
                    stroke: customStrokeCol,
                    strokeWidth: 11,
                    strokeLinejoin: 'round',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {ln.str}
                </text>
                <text
                  className="cutting-print-grad-text"
                  x="230"
                  y={ln.yy}
                  textAnchor="middle"
                  fill={`url(#${cGradId})`}
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${cHeroPx}px`,
                    fontWeight: badgeMainWeight,
                    fill: `url(#${cGradId})`,
                    stroke: 'none',
                    pointerEvents: 'none',
                  }}
                >
                  {ln.str}
                </text>
              </g>
            ))}
          </g>
        );
      };

      const plateShift = !b.customImg ? layerTransform('decor', m.decorScale, 230, 184) : undefined;

      const svgNode = (
        <svg viewBox="-36 -18 532 404" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id={cGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={customHeroEndCol} />
              <stop offset="60%" stopColor={baseCustomHeroCol} />
              <stop offset="100%" stopColor={mixHexColors(baseCustomHeroCol, '#000000', 0.14)} />
            </linearGradient>
            <filter id={cShadowId} x="-35%" y="-35%" width="170%" height="175%" colorInterpolationFilters="sRGB">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.2" />
            </filter>
          </defs>

          {ct.showCutLine && (
            <g transform={plateShift} style={{ pointerEvents: 'none' }}>
              <path
                d={cutPath}
                fill="none"
                stroke="#64748B"
                strokeWidth={22}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray="10 8"
              />
            </g>
          )}
          <g transform={plateShift} style={{ pointerEvents: 'none' }}>
            <path
              className="cutting-print-no-filter"
              d={cutPath}
              fill={customMarginCol}
              stroke={customMarginCol}
              strokeWidth={16}
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#${cShadowId})`}
            />
            <image
              href={matchedCustomCut.bgImageDataUrl}
              x="0"
              y="0"
              width="460"
              height="368"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>

          <g transform={`rotate(${cTilt}, 230, 184)`}>
            {m.layerOrder.map((lk) => {
              const content = renderCustomForegroundLayer(lk);
              if (!content) return null;
              return (
                <g
                  key={`cfg_${lk}`}
                  data-cut-layer={lk}
                  style={{
                    cursor: isInteractive ? 'grab' : undefined,
                    touchAction: isInteractive ? 'none' : undefined,
                  }}
                  onPointerDown={(e) =>
                    startLayerDrag(e, origBadgeIdx, lk, m.offsets[lk], cTilt, 532, 404)
                  }
                  onPointerMove={handleLayerPointerMove}
                  onPointerUp={endPointerDrag}
                  onPointerCancel={endPointerDrag}
                >
                  {content}
                </g>
              );
            })}
          </g>
        </svg>
      );

      return renderCellWrapper({
        b,
        cellIdx,
        origBadgeIdx,
        badgeScale: m.badgeScale,
        effectiveScale: effectiveBadgeScale,
        svgNode,
      });
    }

    /* ═══════════════════════════════════════════════════════════════════════
       분기 3: 하이마트 실물 다이컷 스티커 10대 기본 스타일 (A ~ J 전면 리마스터!)
       - 참고 이미지(image_26bf31.jpg)의 일체형 화이트 스티커 여백 + 왕관 자이언트 순위 +
         품목별 입체 가전 일러스트 + 숨은추천 3단 캡슐리본 + 5-Stage 칼선 보호 + Z-Order 완벽 구현
       ═══════════════════════════════════════════════════════════════════════ */
    const stickerMarginCol = manual.cardColor ? surfaceBg : '#FFFFFF';
    const keylineCol = manual.headerColor
      ? theme.primary
      : styleCode === 'B'
      ? '#0B291E'
      : isDarkHexColor(theme.primary)
      ? theme.primary
      : '#111827';
    const extrudeCol =
      styleCode === 'B'
        ? b.rankNum === 2
          ? '#2563EB'
          : b.rankNum === 3
          ? '#EA580C'
          : '#059669'
        : mixHexColors(keylineCol, '#000000', 0.42);

    const rankOrnamentCol =
      manual.accentColor || cc?.lockedSlots?.accentColor
        ? theme.gold
        : b.rankNum === 2
        ? '#38BDF8'
        : b.rankNum === 3
        ? '#FB923C'
        : '#FACC15';

    const rawAutoFill =
      b.rankNum === 2
        ? '#2563EB'
        : b.rankNum === 3
        ? '#EA580C'
        : styleCode === 'B'
        ? '#064E3B'
        : styleCode === 'D'
        ? '#FFE600'
        : styleCode === 'E' || styleCode === 'F' || styleCode === 'G'
        ? '#FACC15'
        : styleCode === 'I'
        ? '#FFFBEB'
        : manual.priceColor
        ? priceColor
        : getContrastRatio(priceColor, keylineCol) >= 3.2
        ? priceColor
        : '#E60012';

    const mainFillStart = b.mainColor || (manual.priceColor ? priceColor : rawAutoFill);
    const mainFillEnd =
      b.rankNum === 2
        ? '#38BDF8'
        : b.rankNum === 3
        ? '#FB923C'
        : mixHexColors(mainFillStart, '#FFFFFF', 0.24);

    const giantNumCol =
      b.mainColor ||
      (b.rankNum === 2
        ? '#38BDF8'
        : b.rankNum === 3
        ? '#FB923C'
        : styleCode === 'B'
        ? '#065F46'
        : '#F59E0B');

    const subBannerBg =
      manual.bgColor && cc?.mood !== 'objet'
        ? theme.bg
        : styleCode === 'D'
        ? '#FFFFFF'
        : styleCode === 'E'
        ? '#DC2626'
        : keylineCol;
    const subBannerFg =
      b.bottomSubColor ||
      ensureReadableTextOnBg(
        manual.titleColor ? titleColor : styleCode === 'D' ? '#0F172A' : '#FFFFFF',
        subBannerBg,
        4.5
      );
    const topBannerBg =
      styleCode === 'D' || styleCode === 'F'
        ? '#FACC15'
        : styleCode === 'E'
        ? '#DC2626'
        : subBannerBg;
    const topBannerFg =
      b.topSubColor ||
      ensureReadableTextOnBg(
        manual.titleColor
          ? titleColor
          : styleCode === 'D' || styleCode === 'F'
          ? '#0F172A'
          : '#FFFFFF',
        topBannerBg,
        4.5
      );

    const rankTokens = parseRankGiantTokens(b.mainTitle);
    const useGiantRankLayout =
      (styleCode === 'A' || styleCode === 'B' || styleCode === 'C') &&
      rankTokens.isRankPattern;

    const maxLen = Math.max(line1.length, line2.length, 3);
    const baseHeroPx = line2
      ? maxLen <= 4
        ? 68
        : maxLen <= 6
        ? 56
        : 46
      : maxLen <= 4
      ? 84
      : maxLen <= 5
      ? 72
      : maxLen <= 6
      ? 60
      : 50;

    const heroPx = Math.max(20, Math.round(baseHeroPx * titleScale * m.mainFontScale));
    const textSpanHalf = useGiantRankLayout
      ? Math.round(148 * m.mainFontScale)
      : Math.min(256, Math.max(96, Math.round((maxLen * heroPx * 0.84) / 2)));

    const defaultStyleTilt =
      styleCode === 'D' || styleCode === 'E'
        ? 0
        : styleCode === 'I' || styleCode === 'J'
        ? -2
        : styleCode === 'G'
        ? -3
        : -6;
    const tilt =
      b.tiltDeg != null && !(styleCode === 'D' && b.tiltDeg === -6)
        ? b.tiltDeg
        : defaultStyleTilt;

    const gradId = `cut_grad_${svgUid}_${cellIdx}_${styleCode}`;
    const numGradId = `cut_num_grad_${svgUid}_${cellIdx}_${styleCode}`;
    const crownGradId = `crown_grad_${svgUid}_${cellIdx}_${styleCode}`;
    const shadowFilterId = `cut_shadow_${svgUid}_${cellIdx}`;
    const arcPathId1 = `cut_arc1_${svgUid}_${cellIdx}`;
    const arcPathId2 = `cut_arc2_${svgUid}_${cellIdx}`;
    const subArcPathId = `cut_sub_arc_${svgUid}_${cellIdx}`;

    const heroCenterY =
      styleCode === 'E' || styleCode === 'G'
        ? 234
        : styleCode === 'C'
        ? 222
        : styleCode === 'D'
        ? 188
        : line2
        ? 194
        : 198;
    const line1Y = line2
      ? heroCenterY - Math.round(heroPx * 0.44)
      : heroCenterY + Math.round(heroPx * 0.3);
    const line2Y = heroCenterY + Math.round(heroPx * 0.64);

    const topText =
      styleCode === 'D'
        ? hasKicker
          ? b.topKicker
          : b.categoryLabel
        : styleCode === 'E'
        ? hasKicker
          ? b.topKicker
          : b.metricBig || (b.rankNum > 0 ? `BEST ${b.rankNum}` : b.categoryLabel)
        : hasCategory
        ? b.categoryLabel
        : b.topKicker;

    const topFontPx = Math.round(
      (styleCode === 'C' ? 38 : styleCode === 'D' ? 20 : 18.5) * m.topSubFontScale
    );
    const botFontPx = Math.round((styleCode === 'D' ? 15.5 : 17.5) * m.bottomSubFontScale);
    const pillH = Math.round(38 * m.topSubFontScale);
    const subH = Math.round((styleCode === 'D' ? 36 : 38) * m.bottomSubFontScale);
    const pillW = Math.min(
      436,
      Math.max(142 * m.topSubFontScale, topText.length * topFontPx * 1.02 + 44 * m.topSubFontScale)
    );
    const subW = Math.min(
      452,
      Math.max(
        172 * m.bottomSubFontScale,
        (b.subCopy || '').length * botFontPx * 1.0 + 48 * m.bottomSubFontScale
      )
    );

    const topAnchorY =
      styleCode === 'C'
        ? heroCenterY - Math.round(64 * m.mainFontScale)
        : styleCode === 'D'
        ? heroCenterY - Math.round(54 * m.mainFontScale)
        : styleCode === 'E'
        ? 112
        : styleCode === 'F'
        ? 98
        : (line2 ? line1Y - Math.round(heroPx * 0.96) - 8 : line1Y - Math.round(heroPx * 0.92)) -
          Math.max(0, Math.round((pillH - 38) / 2));

    const bottomAnchorY =
      styleCode === 'D'
        ? heroCenterY + Math.round(54 * m.mainFontScale)
        : styleCode === 'E'
        ? 304
        : styleCode === 'F'
        ? 294
        : (line2 ? line2Y : useGiantRankLayout ? heroCenterY + Math.round(42 * m.mainFontScale) : line1Y) +
          32 +
          Math.max(0, Math.round((subH - 38) / 2));

    const strokeForPass = (pass: CuttingContourPass, fgStrokeWidth = 14) => {
      if (pass === 'cutline') {
        return {
          fill: 'none',
          stroke: '#64748B',
          strokeWidth: 52,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
          strokeDasharray: '10 8',
        };
      }
      if (pass === 'sticker_margin') {
        return {
          fill: stickerMarginCol,
          stroke: stickerMarginCol,
          strokeWidth: 44,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'extrude_3d') {
        return {
          fill: extrudeCol,
          stroke: extrudeCol,
          strokeWidth: 22,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'keyline') {
        return {
          fill: keylineCol,
          stroke: keylineCol,
          strokeWidth: 20,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      return {
        paintOrder: 'stroke fill' as const,
        stroke: keylineCol,
        strokeWidth: fgStrokeWidth,
        strokeLinejoin: 'round' as const,
        strokeLinecap: 'round' as const,
      };
    };

    const resolvedApplianceKind = resolveApplianceIconKind(
      b.applianceIcon,
      b.categoryLabel,
      b.mainTitle,
      b.subCopy
    );

    const renderBuiltinLayer = (layerKey: CuttingLayerKey, pass: CuttingContourPass) => {
      const isFg = pass === 'foreground';
      const sp = strokeForPass(pass, 7.5);

      /* ────────────── 1) DECOR (왕관 · 가전 일러스트 · 번개 · 스피드선) ────────────── */
      if (layerKey === 'decor') {
        if (b.applianceIcon === 'none') return null;

        // 스타일 A / B / C: 자이언트 숫자 정수리 위 황금 왕관 + 본사 스피드선/번개
        if (styleCode === 'A' || styleCode === 'B' || styleCode === 'C') {
          const crownCx = useGiantRankLayout
            ? styleCode === 'C'
              ? 316
              : 304
            : Math.min(344, 230 + textSpanHalf * 0.54);
          const crownCy = useGiantRankLayout
            ? heroCenterY - Math.round((styleCode === 'C' ? 76 : 86) * m.mainFontScale)
            : topAnchorY - (isMeaningfulPopValue(topText) ? 18 : 4);

          return (
            <g transform={layerTransform('decor', m.decorScale, crownCx, crownCy)}>
              <g transform={`translate(${crownCx}, ${crownCy}) rotate(14) scale(${styleCode === 'C' ? 0.78 : 0.96})`}>
                {renderHimartCrownSvg({
                  pass,
                  sp,
                  crownGradId,
                  goldCol: styleCode === 'B' ? '#F59E0B' : rankOrnamentCol,
                  keylineCol,
                  jewelCol: mainFillStart,
                })}
              </g>

              {/* 좌하단/양측 본사 스타일 스피드 강조선 & 번개 */}
              {styleCode === 'A' && (
                <>
                  <path
                    d={`M ${230 - textSpanHalf + 8} ${heroCenterY + 38} l 46 -8 M ${230 - textSpanHalf + 18} ${heroCenterY + 50} l 38 -7`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? rankOrnamentCol : sp.stroke}
                    strokeWidth={isFg ? 9 : sp.strokeWidth}
                  />
                  <polygon
                    points={`${230 - textSpanHalf - 4},${heroCenterY + 18} ${230 - textSpanHalf - 28},${heroCenterY + 34} ${230 - textSpanHalf - 12},${heroCenterY + 34} ${230 - textSpanHalf - 24},${heroCenterY + 54} ${230 - textSpanHalf + 6},${heroCenterY + 32} ${230 - textSpanHalf - 8},${heroCenterY + 32}`}
                    {...sp}
                    fill={isFg ? '#FACC15' : sp.fill}
                  />
                  <path
                    d={`M ${230 - textSpanHalf * 0.55} ${heroCenterY - 58} Q ${230 - 16} ${heroCenterY - 92} ${crownCx - 42} ${crownCy + 4}`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? '#38BDF8' : sp.stroke}
                    strokeWidth={isFg ? 7 : sp.strokeWidth}
                  />
                </>
              )}

              {styleCode === 'B' && (
                <>
                  <path
                    d={`M ${230 - textSpanHalf - 6} ${heroCenterY - 26} l -22 -14
                        M ${230 - textSpanHalf - 10} ${heroCenterY - 6} l -26 -2
                        M ${230 - textSpanHalf - 6} ${heroCenterY + 14} l -20 12`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? '#F59E0B' : sp.stroke}
                    strokeWidth={isFg ? 8 : sp.strokeWidth}
                  />
                  <path
                    d={`M ${230 + textSpanHalf + 14} ${heroCenterY - 12} l 22 -10
                        M ${230 + textSpanHalf + 16} ${heroCenterY + 8} l 24 4`}
                    {...sp}
                    fill="none"
                    stroke={isFg ? '#10B981' : sp.stroke}
                    strokeWidth={isFg ? 8 : sp.strokeWidth}
                  />
                </>
              )}

              {styleCode === 'C' && (
                <path
                  d={`M 96 ${heroCenterY + 6} l 44 0 M 84 ${heroCenterY + 20} l 56 0 M 102 ${heroCenterY + 34} l 38 0`}
                  {...sp}
                  fill="none"
                  stroke={isFg ? '#F59E0B' : sp.stroke}
                  strokeWidth={isFg ? 7.5 : sp.strokeWidth}
                />
              )}
            </g>
          );
        }

        // 스타일 D (무판매 숨은 추천 3단 캡슐 태그): 깔끔한 양옆 포인트 스파클
        if (styleCode === 'D') {
          return (
            <g transform={layerTransform('decor', m.decorScale, 230, heroCenterY)}>
              <path
                d={`M ${230 - textSpanHalf - 30} ${heroCenterY - 6} l 5 -13 l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 Z`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
              <path
                d={`M ${230 + textSpanHalf + 30} ${heroCenterY - 6} l 5 -13 l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 Z`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
            </g>
          );
        }

        // 스타일 E (냉장고 판매 1위 / 김치냉장고 꾸준한 인기): 우상단 입체 가전 일러스트(또는 실사)
        if (styleCode === 'E') {
          const iconX = 286;
          const iconY = 128;
          return (
            <g transform={layerTransform('decor', m.decorScale, iconX, iconY)}>
              {hasCustomImg ? (
                <>
                  <rect
                    x={iconX - 54}
                    y={iconY - 56}
                    width="108"
                    height="112"
                    rx="18"
                    {...sp}
                    fill={isFg ? '#FFFFFF' : sp.fill}
                  />
                  {isFg && (
                    <image
                      href={b.customImg}
                      x={iconX - 48}
                      y={iconY - 50}
                      width="96"
                      height="100"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  )}
                </>
              ) : (
                <g transform={`translate(${iconX}, ${iconY}) scale(1.06)`}>
                  {renderApplianceStickerVectorSvg({
                    iconKind: resolvedApplianceKind,
                    pass,
                    sp,
                    keylineCol,
                    accentCol: rankOrnamentCol,
                    primaryCol: '#DC2626',
                  })}
                </g>
              )}
              <path
                d={`M 358 84 l 5 -14 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 Z`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
            </g>
          );
        }

        // 스타일 F (프리미엄 에어컨 컷팅 POP 스타일): 좌측 길쭉한 입체 가전/실사 + 반짝이 별
        if (styleCode === 'F') {
          const appX = 126;
          const appY = 188;
          return (
            <g transform={layerTransform('decor', m.decorScale, appX, appY)}>
              {hasCustomImg ? (
                <>
                  <rect
                    x={appX - 56}
                    y={appY - 76}
                    width="112"
                    height="152"
                    rx="22"
                    {...sp}
                    fill={isFg ? '#FFFFFF' : sp.fill}
                  />
                  {isFg && (
                    <image
                      href={b.customImg}
                      x={appX - 50}
                      y={appY - 70}
                      width="100"
                      height="140"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  )}
                </>
              ) : (
                <g transform={`translate(${appX}, ${appY}) scale(1.22)`}>
                  {renderApplianceStickerVectorSvg({
                    iconKind:
                      b.applianceIcon && b.applianceIcon !== 'auto'
                        ? resolvedApplianceKind
                        : /에어컨|냉장|세탁|청정|정수/.test(`${b.categoryLabel} ${b.mainTitle}`)
                        ? resolvedApplianceKind
                        : 'aircon_tower',
                    pass,
                    sp,
                    keylineCol,
                    accentCol: rankOrnamentCol,
                    primaryCol: '#0284C7',
                  })}
                </g>
              )}
              <path
                d={`M 378 158 l 5 -14 l 5 14 l 14 5 l -14 5 l -5 14 l -5 -14 l -14 -5 Z`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
            </g>
          );
        }

        // 스타일 G (Mini LED 컷팅 POP 스타일): 상단 중앙 귀여운 캐릭터 TV/가전 스크린 + 반짝이 별
        if (styleCode === 'G') {
          const charX = 230;
          const charY = 104;
          const gIcon =
            b.applianceIcon && b.applianceIcon !== 'auto'
              ? resolvedApplianceKind
              : /냉장|김치|에어컨|밥솥|청정|청소|세탁|정수|음식물/.test(
                  `${b.categoryLabel} ${b.mainTitle}`
                )
              ? resolvedApplianceKind
              : 'tv_miniled';
          return (
            <g transform={layerTransform('decor', m.decorScale, charX, charY)}>
              <g transform={`translate(${charX}, ${charY}) scale(1.06)`}>
                {renderApplianceStickerVectorSvg({
                  iconKind: gIcon,
                  pass,
                  sp,
                  keylineCol,
                  accentCol: '#FACC15',
                  primaryCol: '#EC4899',
                })}
              </g>
              <path
                d={`M ${230 - textSpanHalf - 18} 178 l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
              <path
                d={`M ${230 + textSpanHalf + 18} 166 l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
                {...sp}
                fill={isFg ? '#38BDF8' : sp.fill}
              />
            </g>
          );
        }

        // 스타일 H: 네모 판 없는 좌우 번개 날개 (썬더 폭발 특가)
        if (styleCode === 'H') {
          const lx = 230 - textSpanHalf - 10;
          const rx = 230 + textSpanHalf + 10;
          return (
            <g transform={layerTransform('decor', m.decorScale, 230, heroCenterY)}>
              <polygon
                points={`${lx},${heroCenterY - 26} ${lx - 48},${heroCenterY - 48} ${lx - 26},${heroCenterY - 8} ${lx - 54},${heroCenterY + 6} ${lx - 8},${heroCenterY + 26}`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
              <polygon
                points={`${rx},${heroCenterY - 26} ${rx + 48},${heroCenterY - 48} ${rx + 26},${heroCenterY - 8} ${rx + 54},${heroCenterY + 6} ${rx + 8},${heroCenterY + 26}`}
                {...sp}
                fill={isFg ? '#FACC15' : sp.fill}
              />
            </g>
          );
        }

        // 스타일 I: 배경 원판 없이 좌우를 우아하게 감싸는 황금 월계수 + 상단 왕관
        if (styleCode === 'I') {
          const lx = 230 - textSpanHalf - 18;
          const rx = 230 + textSpanHalf + 18;
          return (
            <g transform={layerTransform('decor', m.decorScale, 230, heroCenterY)}>
              <g transform={`translate(230, ${topAnchorY - 28}) scale(0.72)`}>
                {renderHimartCrownSvg({
                  pass,
                  sp,
                  crownGradId,
                  goldCol: rankOrnamentCol,
                  keylineCol,
                })}
              </g>
              <path
                d={`M ${lx + 18} ${heroCenterY + 50} Q ${lx - 22} ${heroCenterY} ${lx + 16} ${heroCenterY - 54}`}
                {...sp}
                fill="none"
                stroke={isFg ? rankOrnamentCol : sp.stroke}
                strokeWidth={isFg ? 7 : sp.strokeWidth}
              />
              {[-34, -11, 12, 34].map((dy, i) => (
                <ellipse
                  key={`il_${i}`}
                  cx={lx - 2}
                  cy={heroCenterY + dy}
                  rx="14"
                  ry="7"
                  transform={`rotate(-28 ${lx - 2} ${heroCenterY + dy})`}
                  {...sp}
                  fill={isFg ? `url(#${crownGradId})` : sp.fill}
                />
              ))}
              <path
                d={`M ${rx - 18} ${heroCenterY + 50} Q ${rx + 22} ${heroCenterY} ${rx - 16} ${heroCenterY - 54}`}
                {...sp}
                fill="none"
                stroke={isFg ? rankOrnamentCol : sp.stroke}
                strokeWidth={isFg ? 7 : sp.strokeWidth}
              />
              {[-34, -11, 12, 34].map((dy, i) => (
                <ellipse
                  key={`ir_${i}`}
                  cx={rx + 2}
                  cy={heroCenterY + dy}
                  rx="14"
                  ry="7"
                  transform={`rotate(28 ${rx + 2} ${heroCenterY + dy})`}
                  {...sp}
                  fill={isFg ? `url(#${crownGradId})` : sp.fill}
                />
              ))}
            </g>
          );
        }

        // 스타일 J: 아치 커브 좌측 입체 확성기 + 우측 스파클
        const aw = Math.min(186, textSpanHalf + 14);
        const megX = Math.max(54, 230 - aw - 12);
        const megY = heroCenterY - 12;
        return (
          <g transform={layerTransform('decor', m.decorScale, 230, heroCenterY)}>
            <g transform={`translate(${megX}, ${megY}) rotate(-18) scale(1.12)`}>
              <polygon
                points="-16,-9 20,-25 20,21 -16,7"
                {...sp}
                fill={isFg ? '#EF4444' : sp.fill}
              />
              <rect x="-25" y="-7" width="10" height="15" rx="3" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <rect x="-13" y="7" width="8" height="15" rx="3" {...sp} fill={isFg ? '#FACC15' : sp.fill} />
            </g>
            <path
              d={`M ${230 + aw + 14} ${heroCenterY - 22} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
              {...sp}
              fill={isFg ? '#FACC15' : sp.fill}
            />
          </g>
        );
      }

      /* ────────────── 2) TOP SUB (상단 알약 / 품목 빅타이틀 / BEST 왕관 인장 / 말풍선) ────────────── */
      if (layerKey === 'topSub') {
        if (!isMeaningfulPopValue(topText)) return null;
        const pillProps = strokeForPass(pass, 7.5);

        // 스타일 C: 본사 '전기밥솥 판매 1위' 감성 — 알약 박스 없이 좌상단 화이트 볼드 입체 품목명!
        if (styleCode === 'C') {
          const catTxProps = strokeForPass(pass, 13);
          return (
            <g transform={layerTransform('topSub')}>
              <text
                x="184"
                y={topAnchorY}
                textAnchor="middle"
                {...catTxProps}
                fill={isFg ? b.topSubColor || '#FFFFFF' : catTxProps.fill}
                style={{
                  fontFamily: badgeTopFont,
                  fontSize: `${topFontPx}px`,
                  fontWeight: 900,
                  letterSpacing: '-0.03em',
                }}
              >
                {topText}
              </text>
            </g>
          );
        }

        // 스타일 E: 좌상단 왕관 얹힌 'BEST 1' 원형/방패 크레스트 인장 ('냉장고 판매 1위' 실사 재현!)
        if (styleCode === 'E') {
          const bx = 156;
          const by = 114;
          const rBadge = Math.round(44 * m.topSubFontScale);
          return (
            <g transform={layerTransform('topSub')}>
              <g transform={`translate(${bx}, ${by}) rotate(-6)`}>
                <g transform={`translate(0, ${-rBadge - 8}) scale(${0.66 * m.topSubFontScale})`}>
                  {renderHimartCrownSvg({
                    pass,
                    sp: pillProps,
                    crownGradId,
                    goldCol: '#FACC15',
                    keylineCol,
                  })}
                </g>
                <circle
                  cx="0"
                  cy="0"
                  r={rBadge}
                  {...pillProps}
                  fill={isFg ? '#DC2626' : pillProps.fill}
                  stroke={isFg ? keylineCol : pillProps.stroke}
                  strokeWidth={isFg ? 7 : pillProps.strokeWidth}
                />
                {isFg && (
                  <>
                    <circle
                      cx="0"
                      cy="0"
                      r={Math.max(12, rBadge - 6)}
                      fill="none"
                      stroke="#FDE047"
                      strokeWidth="2.5"
                    />
                    <text
                      x="0"
                      y={Math.round(topFontPx * 0.36)}
                      textAnchor="middle"
                      fill={b.topSubColor || '#FFFFFF'}
                      style={{
                        fontFamily: badgeTopFont,
                        fontSize: `${Math.round(topFontPx * 1.05)}px`,
                        fontWeight: 900,
                      }}
                    >
                      {topText.slice(0, 8)}
                    </text>
                  </>
                )}
              </g>
            </g>
          );
        }

        // 스타일 F: 우상단 말풍선 ('강력바람! 시원함!' 에어컨 컷팅 실사 재현!)
        if (styleCode === 'F') {
          const fPillW = Math.min(280, Math.max(138, topText.length * topFontPx * 0.96 + 36));
          return (
            <g transform={layerTransform('topSub')}>
              <g transform={`translate(278, ${topAnchorY}) rotate(-3)`}>
                <rect
                  x={-fPillW / 2}
                  y={-pillH / 2}
                  width={fPillW}
                  height={pillH}
                  rx={Math.round(pillH / 2)}
                  {...pillProps}
                  fill={isFg ? '#FEF08A' : pillProps.fill}
                />
                <polygon
                  points={`${-fPillW * 0.24},${pillH / 2 - 2} ${-fPillW * 0.36},${pillH / 2 + 14} ${-fPillW * 0.1},${pillH / 2 - 2}`}
                  {...pillProps}
                  fill={isFg ? '#FEF08A' : pillProps.fill}
                />
                {isFg && (
                  <text
                    x="0"
                    y={Math.round(topFontPx * 0.34)}
                    textAnchor="middle"
                    fill={b.topSubColor || '#0F172A'}
                    style={{
                      fontFamily: badgeTopFont,
                      fontSize: `${Math.round(topFontPx * 0.94)}px`,
                      fontWeight: 900,
                    }}
                  >
                    {topText}
                  </text>
                )}
              </g>
            </g>
          );
        }

        // 기본 & 스타일 D(노란 타원 알약 '놓치기 아쉬운'): 중앙 상단 밀착 알약
        return (
          <g transform={layerTransform('topSub')}>
            <g transform={`translate(230, ${topAnchorY})`}>
              <rect
                x={-pillW / 2}
                y={-pillH / 2}
                width={pillW}
                height={pillH}
                rx={Math.round(pillH / 2)}
                {...pillProps}
                fill={isFg ? topBannerBg : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y={Math.round(topFontPx * 0.34)}
                  textAnchor="middle"
                  fill={topBannerFg}
                  style={{
                    fontFamily: badgeTopFont,
                    fontSize: `${topFontPx}px`,
                    fontWeight: 900,
                  }}
                >
                  {topText}
                </text>
              )}
            </g>
          </g>
        );
      }

      /* ────────────── 3) BOTTOM SUB (하단 곡선 화이트 리본 / 레드 리본 / 별 리본) ────────────── */
      if (layerKey === 'bottomSub') {
        if (!hasSub) return null;
        const pillProps = strokeForPass(pass, 7.5);

        // 스타일 D ('무판매 태그 w140'): 완만한 아치형 화이트 리본 ('알아보면 더 좋은 가성비·기능·혜택')
        if (styleCode === 'D') {
          const archW = Math.min(410, Math.max(220, subW));
          return (
            <g transform={layerTransform('bottomSub')}>
              <path
                d={`M ${230 - archW / 2} ${bottomAnchorY + 8} Q 230 ${bottomAnchorY - 14} ${230 + archW / 2} ${bottomAnchorY + 8}`}
                {...pillProps}
                fill="none"
                stroke={isFg ? '#FFFFFF' : pillProps.stroke}
                strokeWidth={isFg ? subH : (pillProps.strokeWidth || 40) + subH * 0.7}
                strokeLinecap="round"
              />
              {isFg && (
                <>
                  <path
                    d={`M ${230 - archW / 2} ${bottomAnchorY + 8} Q 230 ${bottomAnchorY - 14} ${230 + archW / 2} ${bottomAnchorY + 8}`}
                    fill="none"
                    stroke={keylineCol}
                    strokeWidth={subH + 6}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${230 - archW / 2} ${bottomAnchorY + 8} Q 230 ${bottomAnchorY - 14} ${230 + archW / 2} ${bottomAnchorY + 8}`}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={subH}
                    strokeLinecap="round"
                  />
                  <text
                    fill={b.bottomSubColor || '#0F172A'}
                    style={{
                      fontFamily: badgeBotFont,
                      fontSize: `${botFontPx}px`,
                      fontWeight: 900,
                    }}
                  >
                    <textPath href={`#${subArcPathId}`} startOffset="50%" textAnchor="middle">
                      {b.subCopy}
                    </textPath>
                  </text>
                </>
              )}
            </g>
          );
        }

        const subCenterX = styleCode === 'F' ? 276 : 230;
        const effSubW = styleCode === 'F' ? Math.min(290, subW) : subW;

        return (
          <g transform={layerTransform('bottomSub')}>
            <g transform={`translate(${subCenterX}, ${bottomAnchorY})`}>
              {styleCode !== 'E' && styleCode !== 'F' && (
                <>
                  <polygon
                    points={`${-effSubW / 2 - 14},6 ${-effSubW / 2 + 4},${-subH * 0.34} ${-effSubW / 2 + 4},${subH * 0.52}`}
                    {...pillProps}
                    fill={isFg ? rankOrnamentCol : pillProps.fill}
                  />
                  <polygon
                    points={`${effSubW / 2 + 14},6 ${effSubW / 2 - 4},${-subH * 0.34} ${effSubW / 2 - 4},${subH * 0.52}`}
                    {...pillProps}
                    fill={isFg ? rankOrnamentCol : pillProps.fill}
                  />
                </>
              )}
              <rect
                x={-effSubW / 2}
                y={-subH / 2}
                width={effSubW}
                height={subH}
                rx={styleCode === 'E' || styleCode === 'F' ? Math.round(subH / 2) : 13}
                {...pillProps}
                fill={isFg ? (styleCode === 'F' ? '#065F46' : subBannerBg) : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y={Math.round(botFontPx * 0.34)}
                  textAnchor="middle"
                  fill={styleCode === 'F' ? b.bottomSubColor || '#FEF08A' : subBannerFg}
                  style={{
                    fontFamily: badgeBotFont,
                    fontSize: `${botFontPx}px`,
                    fontWeight: 800,
                  }}
                >
                  {styleCode === 'E' || styleCode === 'F' ? b.subCopy : `★ ${b.subCopy} ★`}
                </text>
              )}
            </g>
          </g>
        );
      }

      /* ────────────── 4) MAIN (메인 빅타이포: 자이언트 순위 1·2·3위 / 캡슐 / 아치 / 2단 블록) ────────────── */
      if (!line1) return null;
      const txProps = strokeForPass(pass, Math.max(8, Math.round(heroPx * 0.16)));

      // (4-A) 본사 시그니처 '판매 1·2·3위' 비대칭 자이언트 순위 조형 (스타일 A, B, C)
      if (useGiantRankLayout) {
        const pfxPx = Math.round((styleCode === 'C' ? 58 : 66) * titleScale * m.mainFontScale);
        const numPx = Math.round((styleCode === 'C' ? 124 : 144) * titleScale * m.mainFontScale);
        const sfxPx = Math.round((styleCode === 'C' ? 48 : 54) * titleScale * m.mainFontScale);

        const baseX = styleCode === 'C' ? 248 : 230;
        const pfxX = rankTokens.prefix ? baseX - Math.round(64 * m.mainFontScale) : baseX;
        const numX = rankTokens.prefix ? baseX + Math.round(68 * m.mainFontScale) : baseX - 18;
        const sfxX = numX + Math.round(58 * m.mainFontScale);

        const pfxY = heroCenterY + Math.round(16 * m.mainFontScale);
        const numY = heroCenterY + Math.round(36 * m.mainFontScale);
        const sfxY = heroCenterY + Math.round(32 * m.mainFontScale);

        const numTxProps = strokeForPass(pass, Math.max(11, Math.round(numPx * 0.14)));

        return (
          <g transform={layerTransform('main')} aria-label={b.mainTitle}>
            {rankTokens.prefix && (
              <>
                <text
                  x={pfxX}
                  y={pfxY}
                  textAnchor="middle"
                  {...txProps}
                  fill={isFg ? mainFillStart : txProps.fill}
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${pfxPx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.04em',
                  }}
                >
                  {rankTokens.prefix}
                </text>
                {isFg && (
                  <>
                    <text
                      x={pfxX}
                      y={pfxY}
                      textAnchor="middle"
                      fill={mainFillStart}
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      paintOrder="stroke fill"
                      strokeLinejoin="round"
                      style={{
                        fontFamily: badgeMainFont,
                        fontSize: `${pfxPx}px`,
                        fontWeight: badgeMainWeight,
                        letterSpacing: '-0.04em',
                        pointerEvents: 'none',
                      }}
                    >
                      {rankTokens.prefix}
                    </text>
                    <text
                      className="cutting-print-grad-text"
                      x={pfxX}
                      y={pfxY}
                      textAnchor="middle"
                      fill={`url(#${gradId})`}
                      stroke="none"
                      style={{
                        fontFamily: badgeMainFont,
                        fontSize: `${pfxPx}px`,
                        fontWeight: badgeMainWeight,
                        letterSpacing: '-0.04em',
                        pointerEvents: 'none',
                      }}
                    >
                      {rankTokens.prefix}
                    </text>
                  </>
                )}
              </>
            )}

            {/* 1.9x 압도적 자이언트 입체 숫자 (1, 2, 3) */}
            <text
              x={numX}
              y={numY}
              textAnchor="middle"
              {...numTxProps}
              fill={isFg ? giantNumCol : numTxProps.fill}
              style={{
                fontFamily: "'GmarketSans', 'Black Han Sans', sans-serif",
                fontSize: `${numPx}px`,
                fontWeight: 900,
                letterSpacing: '-0.05em',
              }}
            >
              {rankTokens.giantNum}
            </text>
            {isFg && (
              <>
                <text
                  x={numX}
                  y={numY}
                  textAnchor="middle"
                  fill={giantNumCol}
                  stroke="#FFFFFF"
                  strokeWidth="5"
                  paintOrder="stroke fill"
                  strokeLinejoin="round"
                  style={{
                    fontFamily: "'GmarketSans', 'Black Han Sans', sans-serif",
                    fontSize: `${numPx}px`,
                    fontWeight: 900,
                    letterSpacing: '-0.05em',
                    pointerEvents: 'none',
                  }}
                >
                  {rankTokens.giantNum}
                </text>
                <text
                  className="cutting-print-grad-text"
                  x={numX}
                  y={numY}
                  textAnchor="middle"
                  fill={`url(#${numGradId})`}
                  stroke="none"
                  style={{
                    fontFamily: "'GmarketSans', 'Black Han Sans', sans-serif",
                    fontSize: `${numPx}px`,
                    fontWeight: 900,
                    letterSpacing: '-0.05em',
                    pointerEvents: 'none',
                  }}
                >
                  {rankTokens.giantNum}
                </text>
              </>
            )}

            {rankTokens.suffix && (
              <>
                <text
                  x={sfxX}
                  y={sfxY}
                  textAnchor="middle"
                  {...txProps}
                  fill={isFg ? mainFillStart : txProps.fill}
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${sfxPx}px`,
                    fontWeight: badgeMainWeight,
                  }}
                >
                  {rankTokens.suffix}
                </text>
                {isFg && (
                  <text
                    x={sfxX}
                    y={sfxY}
                    textAnchor="middle"
                    fill={mainFillStart}
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    paintOrder="stroke fill"
                    strokeLinejoin="round"
                    style={{
                      fontFamily: badgeMainFont,
                      fontSize: `${sfxPx}px`,
                      fontWeight: badgeMainWeight,
                      pointerEvents: 'none',
                    }}
                  >
                    {rankTokens.suffix}
                  </text>
                )}
              </>
            )}
          </g>
        );
      }

      // (4-B) 스타일 D ('무판매 태그 w140' 중앙 다크보더 레드 캡슐 + 노란 볼드 글씨)
      if (styleCode === 'D') {
        const capW = Math.min(436, Math.max(244, textSpanHalf * 2 + 48));
        const capH = Math.round((line2 ? heroPx * 2.15 : heroPx * 1.38) + 18);
        const capProps = strokeForPass(pass, 11);
        return (
          <g transform={layerTransform('main')}>
            <rect
              x={230 - capW / 2}
              y={heroCenterY - capH / 2}
              width={capW}
              height={capH}
              rx={Math.round(capH / 2)}
              {...capProps}
              fill={isFg ? '#DC2626' : capProps.fill}
            />
            {isFg && (
              <>
                <rect
                  x={230 - capW / 2 + 5}
                  y={heroCenterY - capH / 2 + 5}
                  width={capW - 10}
                  height={capH - 10}
                  rx={Math.round((capH - 10) / 2)}
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="2.5"
                />
                <text
                  x="230"
                  y={line2 ? heroCenterY - Math.round(heroPx * 0.22) : heroCenterY + Math.round(heroPx * 0.34)}
                  textAnchor="middle"
                  fill={b.mainColor || '#FEF08A'}
                  stroke={keylineCol}
                  strokeWidth="6"
                  paintOrder="stroke fill"
                  strokeLinejoin="round"
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${Math.round(heroPx * 0.88)}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {line1}
                </text>
                {line2 && (
                  <text
                    x="230"
                    y={heroCenterY + Math.round(heroPx * 0.72)}
                    textAnchor="middle"
                    fill={b.mainColor || '#FEF08A'}
                    stroke={keylineCol}
                    strokeWidth="6"
                    paintOrder="stroke fill"
                    strokeLinejoin="round"
                    style={{
                      fontFamily: badgeMainFont,
                      fontSize: `${Math.round(heroPx * 0.88)}px`,
                      fontWeight: badgeMainWeight,
                      letterSpacing: '-0.03em',
                    }}
                  >
                    {line2}
                  </text>
                )}
              </>
            )}
          </g>
        );
      }

      // (4-C) 스타일 E ('냉장고' 아치 커브 레터링) & 스타일 J (3D 아치 커브 레터링)
      if (styleCode === 'E' || styleCode === 'J') {
        const archPx = Math.round(heroPx * (styleCode === 'E' ? 0.92 : 0.94));
        return (
          <g transform={layerTransform('main')}>
            <text
              {...txProps}
              fill={isFg ? mainFillStart : txProps.fill}
              style={{
                fontFamily: badgeMainFont,
                fontSize: `${archPx}px`,
                fontWeight: badgeMainWeight,
                letterSpacing: '-0.02em',
              }}
            >
              <textPath href={`#${arcPathId1}`} startOffset="50%" textAnchor="middle">
                {line1}
              </textPath>
            </text>
            {isFg && (
              <>
                <text
                  fill={mainFillStart}
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  paintOrder="stroke fill"
                  strokeLinejoin="round"
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${archPx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.02em',
                    pointerEvents: 'none',
                  }}
                >
                  <textPath href={`#${arcPathId1}`} startOffset="50%" textAnchor="middle">
                    {line1}
                  </textPath>
                </text>
                <text
                  className="cutting-print-grad-text"
                  fill={`url(#${gradId})`}
                  stroke="none"
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${archPx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.02em',
                    pointerEvents: 'none',
                  }}
                >
                  <textPath href={`#${arcPathId1}`} startOffset="50%" textAnchor="middle">
                    {line1}
                  </textPath>
                </text>
              </>
            )}
            {line2 && (
              <>
                <text
                  {...txProps}
                  fill={isFg ? mainFillStart : txProps.fill}
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${Math.round(archPx * 0.92)}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.02em',
                  }}
                >
                  <textPath href={`#${arcPathId2}`} startOffset="50%" textAnchor="middle">
                    {line2}
                  </textPath>
                </text>
                {isFg && (
                  <text
                    className="cutting-print-grad-text"
                    fill={`url(#${gradId})`}
                    stroke="none"
                    style={{
                      fontFamily: badgeMainFont,
                      fontSize: `${Math.round(archPx * 0.92)}px`,
                      fontWeight: badgeMainWeight,
                      letterSpacing: '-0.02em',
                      pointerEvents: 'none',
                    }}
                  >
                    <textPath href={`#${arcPathId2}`} startOffset="50%" textAnchor="middle">
                      {line2}
                    </textPath>
                  </text>
                )}
              </>
            )}
          </g>
        );
      }

      // (4-D) 스타일 F(우측 2단 입체 블록) / 스타일 G(Mini 화이트 + LED 골드옐로우 2단 빅레터링) / 기본 3D 블록
      const mainX = styleCode === 'F' ? 278 : 230;
      const effHeroPx = styleCode === 'F' ? Math.round(heroPx * 0.86) : heroPx;
      const line1Col =
        styleCode === 'G' && line2 && !b.mainColor
          ? '#FFFFFF'
          : styleCode === 'F' && line2 && !b.mainColor
          ? '#FACC15'
          : mainFillStart;
      const line2Col =
        styleCode === 'G' && !b.mainColor
          ? '#FACC15'
          : styleCode === 'F' && !b.mainColor
          ? '#38BDF8'
          : mainFillStart;

      return (
        <g transform={layerTransform('main')}>
          <text
            x={mainX}
            y={line1Y}
            textAnchor="middle"
            {...txProps}
            fill={isFg ? line1Col : txProps.fill}
            style={{
              fontFamily: badgeMainFont,
              fontSize: `${styleCode === 'G' && line2 ? Math.round(effHeroPx * 0.86) : effHeroPx}px`,
              fontWeight: badgeMainWeight,
              letterSpacing: '-0.03em',
            }}
          >
            {line1}
          </text>
          {isFg && (
            <>
              <text
                x={mainX}
                y={line1Y}
                textAnchor="middle"
                fill={line1Col}
                stroke={styleCode === 'G' && line2 ? '#EC4899' : '#FFFFFF'}
                strokeWidth="3.2"
                paintOrder="stroke fill"
                strokeLinejoin="round"
                style={{
                  fontFamily: badgeMainFont,
                  fontSize: `${styleCode === 'G' && line2 ? Math.round(effHeroPx * 0.86) : effHeroPx}px`,
                  fontWeight: badgeMainWeight,
                  letterSpacing: '-0.03em',
                  pointerEvents: 'none',
                }}
              >
                {line1}
              </text>
              {!(styleCode === 'G' && line2) && !(styleCode === 'F' && line2) && (
                <text
                  className="cutting-print-grad-text"
                  x={mainX}
                  y={line1Y}
                  textAnchor="middle"
                  fill={`url(#${gradId})`}
                  stroke="none"
                  style={{
                    fontFamily: badgeMainFont,
                    fontSize: `${effHeroPx}px`,
                    fontWeight: badgeMainWeight,
                    letterSpacing: '-0.03em',
                    pointerEvents: 'none',
                  }}
                >
                  {line1}
                </text>
              )}
            </>
          )}

          {line2 && (
            <>
              <text
                x={mainX}
                y={line2Y}
                textAnchor="middle"
                {...txProps}
                fill={isFg ? line2Col : txProps.fill}
                style={{
                  fontFamily: badgeMainFont,
                  fontSize: `${styleCode === 'G' ? Math.round(effHeroPx * 1.14) : effHeroPx}px`,
                  fontWeight: badgeMainWeight,
                  letterSpacing: '-0.03em',
                }}
              >
                {line2}
              </text>
              {isFg && (
                <>
                  <text
                    x={mainX}
                    y={line2Y}
                    textAnchor="middle"
                    fill={line2Col}
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    paintOrder="stroke fill"
                    strokeLinejoin="round"
                    style={{
                      fontFamily: badgeMainFont,
                      fontSize: `${styleCode === 'G' ? Math.round(effHeroPx * 1.14) : effHeroPx}px`,
                      fontWeight: badgeMainWeight,
                      letterSpacing: '-0.03em',
                      pointerEvents: 'none',
                    }}
                  >
                    {line2}
                  </text>
                  {styleCode !== 'F' && styleCode !== 'G' && (
                    <text
                      className="cutting-print-grad-text"
                      x={mainX}
                      y={line2Y}
                      textAnchor="middle"
                      fill={`url(#${gradId})`}
                      stroke="none"
                      style={{
                        fontFamily: badgeMainFont,
                        fontSize: `${effHeroPx}px`,
                        fontWeight: badgeMainWeight,
                        letterSpacing: '-0.03em',
                        pointerEvents: 'none',
                      }}
                    >
                      {line2}
                    </text>
                  )}
                </>
              )}
            </>
          )}
        </g>
      );
    };

    // 일체형 스티커 실루엣 브릿지 앵커 (부품 사이 잔구멍 0% 보장)
    const glueAnchors: GlueAnchor[] = [
      {
        x: (styleCode === 'F' ? 278 : 230) + m.offsets.main.x,
        y: heroCenterY + m.offsets.main.y,
        r: Math.max(52, Math.round(heroPx * 0.72)),
      },
    ];
    if (isMeaningfulPopValue(topText)) {
      const tx = styleCode === 'E' ? 156 : styleCode === 'F' ? 278 : styleCode === 'C' ? 184 : 230;
      glueAnchors.push({
        x: tx + m.offsets.topSub.x,
        y: topAnchorY + m.offsets.topSub.y,
        r: Math.round(pillH * 0.95),
      });
    }
    if (hasSub) {
      const bx = styleCode === 'F' ? 276 : 230;
      glueAnchors.push({
        x: bx + m.offsets.bottomSub.x,
        y: bottomAnchorY + m.offsets.bottomSub.y,
        r: Math.round(subH * 0.95),
      });
    }
    if (b.applianceIcon !== 'none') {
      if (styleCode === 'E') {
        glueAnchors.push({ x: 286 + m.offsets.decor.x, y: 128 + m.offsets.decor.y, r: 58 });
      } else if (styleCode === 'F') {
        glueAnchors.push({ x: 126 + m.offsets.decor.x, y: 188 + m.offsets.decor.y, r: 62 });
      } else if (styleCode === 'G') {
        glueAnchors.push({ x: 230 + m.offsets.decor.x, y: 108 + m.offsets.decor.y, r: 56 });
      }
    }

    const renderBackgroundPass = (pass: Exclude<CuttingContourPass, 'foreground'>) => {
      const rotStr =
        pass === 'extrude_3d'
          ? `translate(6, 10) rotate(${tilt} 230 195)`
          : `rotate(${tilt} 230 195)`;
      return (
        <g transform={rotStr} style={{ pointerEvents: 'none' }}>
          {pass === 'cutline' && renderSilhouetteGlueBridges(glueAnchors, '#64748B', 54, true)}
          {pass === 'sticker_margin' &&
            renderSilhouetteGlueBridges(glueAnchors, stickerMarginCol, 46, false)}
          {pass === 'keyline' && renderSilhouetteGlueBridges(glueAnchors, keylineCol, 16, false)}
          {renderBuiltinLayer('decor', pass)}
          {renderBuiltinLayer('bottomSub', pass)}
          {renderBuiltinLayer('topSub', pass)}
          {renderBuiltinLayer('main', pass)}
        </g>
      );
    };

    const arcSpan = Math.max(166, textSpanHalf + 38);
    const subArcW = Math.min(410, Math.max(220, subW));

    const maxAbsDx = Math.max(
      Math.abs(m.offsets.main.x),
      Math.abs(m.offsets.topSub.x),
      Math.abs(m.offsets.bottomSub.x),
      Math.abs(m.offsets.decor.x)
    );
    const maxAbsDy = Math.max(
      Math.abs(m.offsets.main.y),
      Math.abs(m.offsets.topSub.y),
      Math.abs(m.offsets.bottomSub.y),
      Math.abs(m.offsets.decor.y)
    );
    const vbHalfW = Math.max(262, textSpanHalf + 82 + maxAbsDx);
    const vbHalfH = Math.max(194, Math.round(heroPx * (line2 ? 1.5 : 1.15)) + 104 + maxAbsDy);
    const vbX = Math.round(230 - vbHalfW);
    const vbY = Math.round(192 - vbHalfH);
    const vbW = Math.round(vbHalfW * 2);
    const vbH = Math.round(vbHalfH * 2);

    const svgNode = (
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={mixHexColors(mainFillStart, '#FFFFFF', 0.22)} />
            <stop offset="55%" stopColor={mainFillStart} />
            <stop offset="100%" stopColor={mainFillEnd} />
          </linearGradient>
          <linearGradient id={numGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={mixHexColors(giantNumCol, '#FEF08A', 0.42)} />
            <stop offset="55%" stopColor={giantNumCol} />
            <stop offset="100%" stopColor={mixHexColors(giantNumCol, '#000000', 0.16)} />
          </linearGradient>
          <linearGradient id={crownGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor={rankOrnamentCol} />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <filter
            id={shadowFilterId}
            x="-35%"
            y="-35%"
            width="170%"
            height="175%"
            colorInterpolationFilters="sRGB"
          >
            <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.18" />
          </filter>
          <path
            id={arcPathId1}
            d={`M ${230 - arcSpan} ${line1Y + 20} Q 230 ${line1Y - 46} ${230 + arcSpan} ${line1Y + 20}`}
            fill="none"
          />
          <path
            id={arcPathId2}
            d={`M ${230 - arcSpan} ${line2Y + 18} Q 230 ${line2Y - 40} ${230 + arcSpan} ${line2Y + 18}`}
            fill="none"
          />
          <path
            id={subArcPathId}
            d={`M ${230 - subArcW / 2} ${bottomAnchorY + 13} Q 230 ${bottomAnchorY - 9} ${230 + subArcW / 2} ${bottomAnchorY + 13}`}
            fill="none"
          />
        </defs>

        {/* Stage 0~3: 항상 최하단에 고정되는 재단 점선(✂) + 순백 다이컷 스티커 여백 + 3D 입체 블록 + 다크 코어 */}
        {ct.showCutLine && renderBackgroundPass('cutline')}
        <g
          className="cutting-print-no-filter"
          filter={`url(#${shadowFilterId})`}
          style={{ pointerEvents: 'none' }}
        >
          {renderBackgroundPass('sticker_margin')}
        </g>
        {renderBackgroundPass('extrude_3d')}
        {renderBackgroundPass('keyline')}

        {/* Stage 4: 동적 Z-Order 전경 (맨뒤 index 0 -> 맨앞 index 3 순서대로 마운트 & 직접 드래그 지원) */}
        <g transform={`rotate(${tilt} 230 195)`}>
          {m.layerOrder.map((lk) => {
            const content = renderBuiltinLayer(lk, 'foreground');
            if (!content) return null;
            return (
              <g
                key={`bfg_${lk}`}
                data-cut-layer={lk}
                style={{
                  cursor: isInteractive ? 'grab' : undefined,
                  touchAction: isInteractive ? 'none' : undefined,
                }}
                onPointerDown={(e) =>
                  startLayerDrag(e, origBadgeIdx, lk, m.offsets[lk], tilt, vbW, vbH)
                }
                onPointerMove={handleLayerPointerMove}
                onPointerUp={endPointerDrag}
                onPointerCancel={endPointerDrag}
              >
                {content}
              </g>
            );
          })}
        </g>
      </svg>
    );

    return renderCellWrapper({
      b,
      cellIdx,
      origBadgeIdx,
      badgeScale: m.badgeScale,
      effectiveScale: effectiveBadgeScale,
      svgNode,
    });
  };

  return (
    <div
      style={{
        ...baseBoardStyle,
        background: '#FFFFFF',
        color: '#0F172A',
        padding: isWide ? '18px 26px' : '22px 26px',
      }}
    >
      {showHeaderGuide && (
        <div
          className="cutting-sheet-guide-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '10px',
            borderBottom: '1.5px dashed #CBD5E1',
            marginBottom: '6px',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <HimartOfficialCiSvg heightPx={19} />
            <span
              style={{
                fontSize: '13.5px',
                fontWeight: 900,
                color: '#0F172A',
                whiteSpace: 'nowrap',
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {spec.store.branchName ? `${spec.store.branchName} · ` : ''}팝아트 다이컷 커팅 시트 (
              {slotCount === 1 ? '풀사이즈 1구' : `${slotCount}분할`}
              {activePage && activePage.totalPages > 1
                ? ` · 연속 ${activePage.pageIndex + 1}/${activePage.totalPages}장`
                : ''}
              )
            </span>
          </div>
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 800,
              color: '#475569',
              background: '#F1F5F9',
              padding: '4px 12px',
              borderRadius: '99px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            ✂ 코팅 후 글자 바깥 흰 테두리(점선)를 따라 오려 상품 모서리 밖으로 튀어나오게 부착
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          gap:
            resolvedGrid === '1up'
              ? '0px'
              : resolvedGrid === '2up' || resolvedGrid === '4up'
              ? '22px'
              : '14px',
          alignItems: 'center',
          justifyItems: 'center',
        }}
      >
        {rawBadges.map((b, idx) => renderDieCutStickerSvg(b, idx))}
      </div>
    </div>
  );
};

export default StorePopArtboardCutting;
