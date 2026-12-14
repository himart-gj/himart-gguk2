import React from 'react';
import {
  buildCuttingSequentialPages,
  CuttingBadgeItem,
  CuttingPopStyleCode,
  CuttingSheetGridKind,
  resolveCuttingSlotCount,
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

type ContourPass = 'cutline' | 'sticker_margin' | 'extrude_3d' | 'keyline' | 'foreground';

function splitHeroLines(raw: string, fallback = ''): [string, string] {
  const s = String(raw || '').trim();
  const target = s || fallback;
  if (!target) return ['', ''];
  if (target.includes('\n')) {
    const parts = target.split('\n').map((x) => x.trim()).filter(Boolean);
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

export const StorePopArtboardCutting: React.FC<{
  ctx: ArtboardSharedCtx;
  customTemplates?: CustomPopTemplateDef[];
}> = ({ ctx, customTemplates }) => {
  const rawSvgUid = React.useId();
  const svgUid = rawSvgUid.replace(/[^a-zA-Z0-9_-]/g, '') || 'cut';
  const {
    spec,
    theme,
    isWide,
    surfaceBg,
    titleColor,
    priceColor,
    headlineFontFamily,
    titleScale,
    secStyle,
    thumbnailMode,
    baseBoardStyle,
  } = ctx;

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

  const globalBadgeScale = Math.max(0.45, Math.min(1.65, (ct.badgeScalePct ?? 100) / 100));
  const showHeaderGuide = !ct.hideSheetHeader && resolvedGrid !== '1up';

  const cc = spec.colorConfig;
  const manual = cc?.manualSlots || {};

  const sectorHeadlineFont = spec.sectorStyles?.headline?.fontId
    ? getPopFontMetaById(spec.sectorStyles.headline.fontId).cssFamily
    : spec.typoConfig?.fontId && spec.typoConfig.fontId !== 'pretendard'
    ? headlineFontFamily
    : "'Cafe24Ssurround', 'GmarketSans', 'Pretendard Variable', sans-serif";

  const sectorSizeRatio = (spec.sectorStyles?.headline?.sizePct || 100) / 100;
  const sectorWeight = spec.sectorStyles?.headline?.weight || spec.typoConfig?.headlineWeight || 900;
  const sectorHeadlineColor = spec.sectorStyles?.headline?.color || '';

  const renderDieCutStickerSvg = (b: CuttingBadgeItem, cellIdx: number) => {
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

    if (!line1 && !hasCategory && !hasKicker && !hasSub) {
      return <div key={`${b.id}_${cellIdx}`} style={{ width: '100%', height: '100%' }} />;
    }

    const customPool = customTemplates || getCachedCustomTemplates();
    const matchedCustomCut = String(styleCode).startsWith('custom_')
      ? customPool.find((c) => c.id === styleCode)
      : undefined;

    if (matchedCustomCut && matchedCustomCut.cuttingMeta?.cuttingMode === 'typo_only' && matchedCustomCut.cuttingMeta.typoRecipe) {
      const rec = matchedCustomCut.cuttingMeta.typoRecipe;
      const recFontCss = spec.sectorStyles?.headline?.fontId
        ? getPopFontMetaById(spec.sectorStyles.headline.fontId).cssFamily
        : getPopFontMetaById(rec.fontId).cssFamily;

      const tMarginCol = manual.cardColor ? surfaceBg : rec.stickerMarginColor || '#FFFFFF';
      const tKeylineCol = manual.headerColor ? theme.primary : rec.keylineColor || '#0F172A';
      const tExtrudeCol = manual.headerColor
        ? mixHexColors(theme.primary, '#000000', 0.4)
        : rec.extrudeColor || '#090D16';
      const tBaseFill =
        sectorHeadlineColor ||
        (manual.priceColor
          ? priceColor
          : b.rankNum === 2
          ? '#2563EB'
          : b.rankNum === 3
          ? '#EA580C'
          : rec.heroFillStart || '#E60012');
      const tEndFill = manual.priceColor || b.rankNum === 2 || b.rankNum === 3
        ? mixHexColors(tBaseFill, '#FFFFFF', 0.24)
        : rec.heroFillEnd || mixHexColors(tBaseFill, '#FFFFFF', 0.24);
      const tInnerStroke = rec.innerStrokeColor || '#FFFFFF';
      const tAccentCol = manual.accentColor ? theme.gold : rec.accentColor || '#FACC15';
      const tRibbonBg = manual.headerColor ? theme.primary : rec.ribbonBgColor || tKeylineCol;
      const tRibbonFg = ensureReadableTextOnBg(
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
      const tHeroPx = Math.max(22, Math.round(tBasePx * titleScale * sectorSizeRatio));
      const tSpanHalf = Math.min(188, Math.max(92, Math.round((tMaxLen * tHeroPx * 0.84) / 2)));
      const isDefaultBadgeTilt =
        b.tiltDeg == null || b.tiltDeg === -5 || b.tiltDeg === -4 || b.tiltDeg === -3;
      const tTilt = !isDefaultBadgeTilt
        ? (b.tiltDeg as number)
        : rec.defaultTiltDeg ?? -3;

      const tItemScale = Math.max(0.45, Math.min(1.65, (b.scalePct ?? 100) / 100));
      const tEffectiveScale = Number((globalBadgeScale * tItemScale).toFixed(3));
      const tSvgW = resolvedGrid === '1up' ? '96%' : resolvedGrid === '2up' ? '95%' : '93%';
      const tSvgH = resolvedGrid === '1up' ? '94%' : resolvedGrid === '2up' ? '91%' : '88%';

      const tGradId = `typo_cut_grad_${svgUid}_${cellIdx}`;
      const tShadowId = `typo_cut_sh_${svgUid}_${cellIdx}`;
      const tArc1Id = `typo_arc1_${svgUid}_${cellIdx}`;
      const tArc2Id = `typo_arc2_${svgUid}_${cellIdx}`;

      const tHeroMidY = line2 ? 192 : 198;
      const tLine1Y = line2
        ? tHeroMidY - Math.round(tHeroPx * 0.46)
        : tHeroMidY + Math.round(tHeroPx * 0.3);
      const tLine2Y = tHeroMidY + Math.round(tHeroPx * 0.64);
      const tTopY = line2
        ? tLine1Y - Math.round(tHeroPx * 0.96) - 8
        : tLine1Y - Math.round(tHeroPx * 0.92);
      const tBotY = (line2 ? tLine2Y : tLine1Y) + 36;

      const topTxt = hasCategory ? b.categoryLabel : hasKicker ? b.topKicker : '';
      const topW = Math.min(324, Math.max(146, topTxt.length * 18.5 + 44));
      const subW = Math.min(356, Math.max(170, (b.subCopy || '').length * 16.5 + 48));
      const isArch = rec.kineticStyle === 'arch_wave';
      const isBounce = rec.kineticStyle === 'step_bounce';
      const line1X = isBounce && line2 ? 216 : 230;
      const line2X = isBounce && line2 ? 244 : 230;

      const marginW = rec.stickerMarginPx || 36;
      const keyW = rec.outerKeylinePx || 15;
      const exDx = rec.extrudeStyle === 'flat_kisscut' ? 0 : rec.extrudeDx ?? 5;
      const exDy = rec.extrudeStyle === 'flat_kisscut' ? 0 : rec.extrudeDy ?? 8;

      const passProps = (pass: ContourPass, fgW = keyW) => {
        if (pass === 'cutline') {
          return {
            fill: 'none',
            stroke: '#64748B',
            strokeWidth: marginW + 8,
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

      const renderTypoMicroOrnament = (pass: ContourPass) => {
        if (!rec.microOrnament || rec.microOrnament === 'none') return null;
        const sp = passProps(pass, 7);
        const isFg = pass === 'foreground';

        if (rec.microOrnament === 'underline_swoosh') {
          const uy = (line2 ? tLine2Y : tLine1Y) + 14;
          return (
            <path
              d={`M ${230 - tSpanHalf * 0.88} ${uy + 4} Q 230 ${uy - 10} ${230 + tSpanHalf * 0.88} ${uy + 2}`}
              {...sp}
              fill="none"
              stroke={isFg ? tAccentCol : sp.stroke}
              strokeWidth={isFg ? 11 : sp.strokeWidth}
            />
          );
        }
        if (rec.microOrnament === 'quote_marks') {
          const qxL = 230 - tSpanHalf - 16;
          const qxR = 230 + tSpanHalf + 16;
          return (
            <g>
              <path
                d={`M ${qxL} ${tLine1Y - 38} l -8 -18 M ${qxL - 12} ${tLine1Y - 28} l -14 -10`}
                {...sp}
                fill="none"
                stroke={isFg ? tAccentCol : sp.stroke}
                strokeWidth={isFg ? 8 : sp.strokeWidth}
              />
              <path
                d={`M ${qxR} ${tLine1Y - 38} l 8 -18 M ${qxR + 12} ${tLine1Y - 28} l 14 -10`}
                {...sp}
                fill="none"
                stroke={isFg ? tAccentCol : sp.stroke}
                strokeWidth={isFg ? 8 : sp.strokeWidth}
              />
            </g>
          );
        }
        if (rec.microOrnament === 'sparkle_clean') {
          return (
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
          );
        }
        if (rec.microOrnament === 'crown_tip') {
          const cx = Math.min(340, 230 + tSpanHalf * 0.54);
          const cy = tTopY - (topTxt && rec.ribbonStyle !== 'none' ? 18 : 2);
          return (
            <g transform={`translate(${cx}, ${cy}) rotate(10) scale(0.84)`}>
              <path
                d="M -38 16 L -46 -20 L -18 -4 L 0 -30 L 18 -4 L 46 -20 L 38 16 Z"
                {...sp}
                fill={isFg ? tAccentCol : sp.fill}
              />
            </g>
          );
        }
        if (rec.microOrnament === 'thunder_sparks') {
          const lx = 230 - tSpanHalf - 12;
          const rx = 230 + tSpanHalf + 12;
          return (
            <g>
              <polygon
                points={`${lx},${tHeroMidY - 18} ${lx - 28},${tHeroMidY - 34} ${lx - 16},${tHeroMidY - 6} ${lx - 34},${tHeroMidY + 4} ${lx - 6},${tHeroMidY + 16}`}
                {...sp}
                fill={isFg ? tAccentCol : sp.fill}
              />
              <polygon
                points={`${rx},${tHeroMidY - 18} ${rx + 28},${tHeroMidY - 34} ${rx + 16},${tHeroMidY - 6} ${rx + 34},${tHeroMidY + 4} ${rx + 6},${tHeroMidY + 16}`}
                {...sp}
                fill={isFg ? tAccentCol : sp.fill}
              />
            </g>
          );
        }
        return null;
      };

      const renderTypoRibbon = (
        pass: ContourPass,
        txt: string,
        yPos: number,
        wPx: number,
        isSubRibbon: boolean
      ) => {
        if (!txt || rec.ribbonStyle === 'none') return null;
        const isFg = pass === 'foreground';
        const rp = passProps(pass, 6);

        if (rec.ribbonStyle === 'minimal_underline') {
          return (
            <g transform={`translate(230, ${yPos})`}>
              <text
                x="0"
                y="5"
                textAnchor="middle"
                {...passProps(pass, 9)}
                fill={isFg ? tKeylineCol : rp.fill}
                stroke={isFg ? '#FFFFFF' : rp.stroke}
                data-pop-sector={isSubRibbon ? 'subhead' : 'kicker'}
                style={{
                  fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                  fontSize: isSubRibbon ? '17px' : '18px',
                  fontWeight: 900,
                }}
              >
                {txt}
              </text>
            </g>
          );
        }

        const isSlanted = rec.ribbonStyle === 'slanted_tape';
        const isOutline = rec.ribbonStyle === 'outline_tag';
        const boxFill = isFg ? (isOutline ? '#FFFFFF' : tRibbonBg) : rp.fill;
        const txtFill = isOutline ? tKeylineCol : tRibbonFg;

        return (
          <g transform={`translate(230, ${yPos}) ${isSlanted ? 'skewX(-10)' : ''}`}>
            <rect
              x={-wPx / 2}
              y={-18}
              width={wPx}
              height={35}
              rx={isSlanted ? 4 : 17}
              {...rp}
              fill={boxFill}
              stroke={isFg ? tKeylineCol : rp.stroke}
              strokeWidth={isFg ? (isOutline ? 3.5 : 2.5) : rp.strokeWidth}
            />
            {isFg && (
              <text
                x="0"
                y="6"
                textAnchor="middle"
                data-pop-sector={isSubRibbon ? 'subhead' : 'kicker'}
                style={secStyle(isSubRibbon ? 'subhead' : 'kicker', {
                  fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                  fontSize: isSubRibbon ? '16px' : '17.5px',
                  fontWeight: 900,
                  fill: txtFill,
                })}
              >
                {txt}
              </text>
            )}
          </g>
        );
      };

      const renderTypoCorePass = (pass: ContourPass) => {
        if (pass === 'extrude_3d' && exDx === 0 && exDy === 0) return null;
        const isFg = pass === 'foreground';
        const txP = passProps(pass, keyW);
        const transformStr =
          pass === 'extrude_3d'
            ? `translate(${exDx}, ${exDy}) rotate(${tTilt} 230 192)`
            : `rotate(${tTilt} 230 192)`;

        const renderSingleHeroLine = (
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
                    fontWeight: sectorWeight,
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
                      fontWeight: sectorWeight,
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
                      fontWeight: sectorWeight,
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
                  fontWeight: sectorWeight,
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
                    fontWeight: sectorWeight,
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
                    fontWeight: sectorWeight,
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
          <g transform={transformStr}>
            {renderTypoMicroOrnament(pass)}
            <g data-pop-sector="headline" data-pop-sized="1">
              {renderSingleHeroLine(line1, line1X, tLine1Y, tArc1Id, tHeroPx)}
              {line2 && renderSingleHeroLine(line2, line2X, tLine2Y, tArc2Id, tHeroPx)}
            </g>
            {topTxt && renderTypoRibbon(pass, topTxt, tTopY - (isArch ? 18 : 6), topW, false)}
            {hasSub && renderTypoRibbon(pass, b.subCopy, tBotY + (isArch ? 8 : 2), subW, true)}
          </g>
        );
      };

      return (
        <div
          key={`${b.id}_${cellIdx}`}
          data-cutting-mode="typo_only"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            viewBox="-24 0 508 368"
            style={{
              width: tSvgW,
              height: tSvgH,
              overflow: 'visible',
              transform: tEffectiveScale !== 1 ? `scale(${tEffectiveScale})` : undefined,
              transformOrigin: 'center center',
            }}
          >
            <defs>
              <linearGradient id={tGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={tEndFill} />
                <stop offset="62%" stopColor={tBaseFill} />
                <stop offset="100%" stopColor={mixHexColors(tBaseFill, '#000000', 0.16)} />
              </linearGradient>
              <filter id={tShadowId} x="-22%" y="-22%" width="144%" height="148%" colorInterpolationFilters="sRGB">
                <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.18" />
              </filter>
              <path
                id={tArc1Id}
                d={`M 38 ${tLine1Y + 26} Q 230 ${tLine1Y - 46} 422 ${tLine1Y + 26}`}
                fill="none"
              />
              <path
                id={tArc2Id}
                d={`M 42 ${tLine2Y + 26} Q 230 ${tLine2Y - 42} 418 ${tLine2Y + 26}`}
                fill="none"
              />
            </defs>

            {ct.showCutLine && renderTypoCorePass('cutline')}
            <g className="cutting-print-no-filter" filter={`url(#${tShadowId})`}>
              {renderTypoCorePass('sticker_margin')}
            </g>
            {renderTypoCorePass('extrude_3d')}
            {renderTypoCorePass('keyline')}
            {renderTypoCorePass('foreground')}
          </svg>

          {ct.showFoldGuide && (
            <div
              style={{
                marginTop: '-10px',
                padding: '3px 14px',
                borderRadius: '99px',
                border: '1.5px dashed #94A3B8',
                background: 'rgba(248,250,252,0.92)',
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
      );
    }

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
        sectorHeadlineColor ||
        (manual.priceColor
          ? priceColor
          : b.rankNum === 2
          ? '#38BDF8'
          : b.rankNum === 3
          ? '#FB923C'
          : cMeta?.heroTextColor || '#FFE600');
      const customHeroEndCol = mixHexColors(baseCustomHeroCol, '#FFFFFF', 0.22);
      const customRibbonBg = manual.headerColor
        ? theme.primary
        : cMeta?.ribbonBgColor || '#0F172A';
      const customRibbonFg = ensureReadableTextOnBg(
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
      const cHeroPx = Math.max(22, Math.round(cBaseHeroPx * titleScale * sectorSizeRatio));
      const cTilt = b.tiltDeg != null ? b.tiltDeg : -3;

      const cItemScale = Math.max(0.45, Math.min(1.65, (b.scalePct ?? 100) / 100));
      const cEffectiveScale = Number((globalBadgeScale * cItemScale).toFixed(3));
      const cSvgW = resolvedGrid === '1up' ? '96%' : resolvedGrid === '2up' ? '95%' : '93%';
      const cSvgH = resolvedGrid === '1up' ? '94%' : resolvedGrid === '2up' ? '91%' : '88%';

      const cGradId = `custom_cut_grad_${svgUid}_${cellIdx}`;
      const cShadowId = `custom_cut_sh_${svgUid}_${cellIdx}`;
      const normY368 = (val: number | undefined, fbRatio: number) =>
        val == null ? Math.round(fbRatio * 368) : val <= 2 ? Math.round(val * 368) : Math.round(val);
      const heroMidY = normY368(cMeta?.heroCenterY, 0.54);
      const cLine1Y = line2
        ? heroMidY - Math.round(cHeroPx * 0.20)
        : heroMidY + Math.round(cHeroPx * 0.32);
      const cLine2Y = heroMidY + Math.round(cHeroPx * 0.74);
      const kickerY = normY368(cMeta?.kickerCenterY, 0.21);
      const subY = normY368(cMeta?.subCenterY, 0.85);
      const topLabelText = hasCategory ? b.categoryLabel : hasKicker ? b.topKicker : '';
      const topPillW = Math.min(340, Math.max(150, topLabelText.length * 19 + 46));
      const subPillW = Math.min(360, Math.max(170, b.subCopy.length * 17 + 62));

      return (
        <div
          key={`${b.id}_${cellIdx}`}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            viewBox="-24 0 508 368"
            style={{
              width: cSvgW,
              height: cSvgH,
              overflow: 'visible',
              transform: cEffectiveScale !== 1 ? `scale(${cEffectiveScale})` : undefined,
              transformOrigin: 'center center',
            }}
          >
            <defs>
              <linearGradient id={cGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={customHeroEndCol} />
                <stop offset="60%" stopColor={baseCustomHeroCol} />
                <stop offset="100%" stopColor={mixHexColors(baseCustomHeroCol, '#000000', 0.14)} />
              </linearGradient>
              <filter id={cShadowId} x="-18%" y="-18%" width="136%" height="140%" colorInterpolationFilters="sRGB">
                <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.2" />
              </filter>
            </defs>

            {ct.showCutLine && (
              <path
                d={cutPath}
                fill="none"
                stroke="#64748B"
                strokeWidth={22}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray="10 8"
              />
            )}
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

            {b.customImg && (
              <image
                href={b.customImg}
                x="332"
                y="34"
                width="98"
                height="98"
                preserveAspectRatio="xMidYMid meet"
              />
            )}

            <g transform={`rotate(${cTilt}, 230, 184)`}>
              {topLabelText && (
                <g transform={`translate(230, ${kickerY})`}>
                  <rect
                    x={-topPillW / 2}
                    y={-18}
                    width={topPillW}
                    height={36}
                    rx={18}
                    fill={customRibbonBg}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                  />
                  <text
                    x="0"
                    y="6"
                    textAnchor="middle"
                    data-pop-sector="kicker"
                    style={secStyle('kicker', {
                      fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                      fontSize: '18px',
                      fontWeight: 800,
                      fill: customRibbonFg,
                    })}
                  >
                    {topLabelText}
                  </text>
                </g>
              )}

              {line1 && (
                <g data-pop-sector="headline" data-pop-sized="1">
                  <text
                    x="230"
                    y={cLine1Y + 5}
                    textAnchor="middle"
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: customStrokeCol,
                      stroke: customStrokeCol,
                      strokeWidth: 18,
                      strokeLinejoin: 'round',
                      paintOrder: 'stroke fill',
                    }}
                  >
                    {line1}
                  </text>
                  <text
                    x="230"
                    y={cLine1Y}
                    textAnchor="middle"
                    fill={baseCustomHeroCol}
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: baseCustomHeroCol,
                      stroke: customStrokeCol,
                      strokeWidth: 11,
                      strokeLinejoin: 'round',
                      paintOrder: 'stroke fill',
                    }}
                  >
                    {line1}
                  </text>
                  <text
                    className="cutting-print-grad-text"
                    x="230"
                    y={cLine1Y}
                    textAnchor="middle"
                    fill={`url(#${cGradId})`}
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: `url(#${cGradId})`,
                      stroke: 'none',
                      pointerEvents: 'none',
                    }}
                  >
                    {line1}
                  </text>
                </g>
              )}

              {line2 && (
                <g data-pop-sector="headline" data-pop-sized="1">
                  <text
                    x="230"
                    y={cLine2Y + 5}
                    textAnchor="middle"
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: customStrokeCol,
                      stroke: customStrokeCol,
                      strokeWidth: 18,
                      strokeLinejoin: 'round',
                      paintOrder: 'stroke fill',
                    }}
                  >
                    {line2}
                  </text>
                  <text
                    x="230"
                    y={cLine2Y}
                    textAnchor="middle"
                    fill={baseCustomHeroCol}
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: baseCustomHeroCol,
                      stroke: customStrokeCol,
                      strokeWidth: 11,
                      strokeLinejoin: 'round',
                      paintOrder: 'stroke fill',
                    }}
                  >
                    {line2}
                  </text>
                  <text
                    className="cutting-print-grad-text"
                    x="230"
                    y={cLine2Y}
                    textAnchor="middle"
                    fill={`url(#${cGradId})`}
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${cHeroPx}px`,
                      fontWeight: sectorWeight,
                      fill: `url(#${cGradId})`,
                      stroke: 'none',
                      pointerEvents: 'none',
                    }}
                  >
                    {line2}
                  </text>
                </g>
              )}

              {hasSub && (
                <g transform={`translate(230, ${subY})`}>
                  <rect
                    x={-subPillW / 2}
                    y={-17}
                    width={subPillW}
                    height={34}
                    rx={14}
                    fill={customRibbonBg}
                    stroke="#FFFFFF"
                    strokeWidth={2.5}
                  />
                  <text
                    x="0"
                    y="6"
                    textAnchor="middle"
                    data-pop-sector="subhead"
                    style={secStyle('subhead', {
                      fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                      fontSize: '16.5px',
                      fontWeight: 800,
                      fill: customRibbonFg,
                    })}
                  >
                    ★ {b.subCopy} ★
                  </text>
                </g>
              )}
            </g>
          </svg>

          {ct.showFoldGuide && (
            <div
              style={{
                marginTop: '-10px',
                padding: '3px 14px',
                borderRadius: '99px',
                border: '1.5px dashed #94A3B8',
                background: 'rgba(248,250,252,0.92)',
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
      );
    }

    const stickerMarginCol = manual.cardColor ? surfaceBg : '#FFFFFF';
    const keylineCol = manual.headerColor
      ? theme.primary
      : isDarkHexColor(theme.primary)
      ? theme.primary
      : mixHexColors(theme.primary, '#0F172A', 0.45);
    const extrudeCol = mixHexColors(keylineCol, '#000000', 0.38);

    const rankOrnamentCol =
      manual.accentColor || cc?.lockedSlots?.accentColor
        ? theme.gold
        : b.rankNum === 2
        ? '#93C5FD'
        : b.rankNum === 3
        ? '#FDBA74'
        : cc?.overrideEnabled
        ? isDarkHexColor(theme.gold)
          ? mixHexColors(theme.gold, '#FDE047', 0.65)
          : theme.gold
        : '#FACC15';

    const rawAutoFill =
      b.rankNum === 2
        ? isDarkHexColor(keylineCol)
          ? '#38BDF8'
          : '#2563EB'
        : b.rankNum === 3
        ? isDarkHexColor(keylineCol)
          ? '#FB923C'
          : '#EA580C'
        : styleCode === 'G' && isDarkHexColor(keylineCol)
        ? '#FFE600'
        : styleCode === 'J' && isDarkHexColor(keylineCol)
        ? '#FFFBEB'
        : priceColor;

    const mainFillStart =
      sectorHeadlineColor ||
      (manual.priceColor
        ? priceColor
        : getContrastRatio(rawAutoFill, keylineCol) < 3.6
        ? isDarkHexColor(keylineCol)
          ? '#FFE600'
          : ensureReadableTextOnBg(rawAutoFill, keylineCol, 4.0)
        : rawAutoFill);

    const mainFillEnd = mixHexColors(mainFillStart, rankOrnamentCol, 0.28);
    const subBannerBg = manual.bgColor && cc?.mood !== 'objet' ? theme.bg : keylineCol;
    const subBannerFg = ensureReadableTextOnBg(
      manual.titleColor ? titleColor : '#FFFFFF',
      subBannerBg,
      4.2
    );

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

    const heroPx = Math.max(22, Math.round(baseHeroPx * titleScale * sectorSizeRatio));
    const textSpanHalf = Math.min(188, Math.max(94, Math.round((maxLen * heroPx * 0.84) / 2)));
    const tilt =
      b.tiltDeg != null
        ? b.tiltDeg
        : styleCode === 'C' || styleCode === 'I'
        ? -2
        : styleCode === 'J'
        ? 0
        : -5;

    const gradId = `cut_grad_${svgUid}_${cellIdx}_${styleCode}`;
    const crownGradId = `crown_grad_${svgUid}_${cellIdx}_${styleCode}`;
    const shadowFilterId = `cut_shadow_${svgUid}_${cellIdx}`;
    const arcPathId1 = `cut_arc1_${svgUid}_${cellIdx}`;
    const arcPathId2 = `cut_arc2_${svgUid}_${cellIdx}`;

    const heroCenterY = line2 ? 194 : 198;
    const line1Y = line2
      ? heroCenterY - Math.round(heroPx * 0.46)
      : heroCenterY + Math.round(heroPx * 0.3);
    const line2Y = heroCenterY + Math.round(heroPx * 0.64);
    const topAnchorY = line2
      ? line1Y - Math.round(heroPx * 0.98) - 8
      : line1Y - Math.round(heroPx * 0.92);
    const bottomAnchorY = (line2 ? line2Y : line1Y) + 32;

    const strokeForPass = (pass: ContourPass, fgStrokeWidth = 13) => {
      if (pass === 'cutline') {
        return {
          fill: 'none',
          stroke: '#64748B',
          strokeWidth: 46,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
          strokeDasharray: '10 8',
        };
      }
      if (pass === 'sticker_margin') {
        return {
          fill: stickerMarginCol,
          stroke: stickerMarginCol,
          strokeWidth: 40,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'extrude_3d') {
        return {
          fill: extrudeCol,
          stroke: extrudeCol,
          strokeWidth: 20,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'keyline') {
        return {
          fill: keylineCol,
          stroke: keylineCol,
          strokeWidth: 18,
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

    const renderOrnaments = (pass: ContourPass) => {
      const sp = strokeForPass(pass, 7);
      const isFg = pass === 'foreground';

      if (styleCode === 'A') {
        const cx = Math.min(340, 230 + textSpanHalf * 0.52);
        const cy = topAnchorY - (hasCategory ? 20 : 4);
        return (
          <g>
            <path
              d={`M ${230 - textSpanHalf * 0.72} ${topAnchorY + 8} L ${230 - textSpanHalf * 0.92} ${topAnchorY - 22}
                  M ${230 - textSpanHalf * 0.54} ${topAnchorY - 4} L ${230 - textSpanHalf * 0.66} ${topAnchorY - 38}
                  M ${230 - textSpanHalf * 0.84} ${topAnchorY + 26} L ${230 - textSpanHalf * 1.06} ${topAnchorY + 8}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 8 : sp.strokeWidth}
            />
            <g transform={`translate(${cx}, ${cy}) rotate(12)`}>
              <path
                d="M -42 18 L -50 -22 L -20 -4 L 0 -34 L 20 -4 L 50 -22 L 42 18 Z"
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
              <circle cx="-50" cy="-25" r="6" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <circle cx="0" cy="-38" r="7.5" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <circle cx="50" cy="-25" r="6" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
            </g>
            <path
              d={`M ${230 + textSpanHalf + 14} ${heroCenterY - 12} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
            <path
              d={`M ${230 - textSpanHalf - 24} ${heroCenterY + 18} l 5 -13 l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 Z`}
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
            />
          </g>
        );
      }

      if (styleCode === 'B') {
        const rx = textSpanHalf + 26;
        const ry = line2 ? 104 : 84;
        const pts: string[] = [];
        const spikes = 16;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (Math.PI * i) / spikes;
          const radX = i % 2 === 0 ? rx : rx * 0.72;
          const radY = i % 2 === 0 ? ry : ry * 0.68;
          pts.push(
            `${(230 + Math.cos(ang) * radX).toFixed(1)},${(heroCenterY - 4 + Math.sin(ang) * radY).toFixed(1)}`
          );
        }
        return (
          <g>
            <polygon points={pts.join(' ')} {...sp} fill={isFg ? rankOrnamentCol : sp.fill} />
            <path
              d={`M ${230 + textSpanHalf * 0.62} ${topAnchorY - 42} L ${230 + textSpanHalf * 0.42} ${topAnchorY - 8} L ${230 + textSpanHalf * 0.58} ${topAnchorY - 8} L ${230 + textSpanHalf * 0.44} ${topAnchorY + 22} L ${230 + textSpanHalf * 0.78} ${topAnchorY - 14} L ${230 + textSpanHalf * 0.6} ${topAnchorY - 14} Z`}
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
            />
          </g>
        );
      }

      if (styleCode === 'C') {
        const lx = 230 - textSpanHalf - 16;
        const rx = 230 + textSpanHalf + 16;
        return (
          <g>
            <path
              d={`M 230 ${topAnchorY - 46} l 9 20 l 22 3 l -16 15 l 4 21 l -19 -10 l -19 10 l 4 -21 l -16 -15 l 22 -3 Z`}
              {...sp}
              fill={isFg ? `url(#${crownGradId})` : sp.fill}
            />
            <path
              d={`M ${lx + 18} ${heroCenterY + 52} Q ${lx - 22} ${heroCenterY} ${lx + 16} ${heroCenterY - 56}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 7 : sp.strokeWidth}
            />
            {[-36, -12, 12, 34].map((dy, i) => (
              <ellipse
                key={`ll_${i}`}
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
              d={`M ${rx - 18} ${heroCenterY + 52} Q ${rx + 22} ${heroCenterY} ${rx - 16} ${heroCenterY - 56}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 7 : sp.strokeWidth}
            />
            {[-36, -12, 12, 34].map((dy, i) => (
              <ellipse
                key={`rl_${i}`}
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

      if (styleCode === 'D') {
        const bw = textSpanHalf + 26;
        const bh = line2 ? 84 : 66;
        return (
          <g>
            <path
              d={`M ${230 - bw} ${heroCenterY - bh * 0.7}
                  Q ${230 - bw} ${heroCenterY - bh} ${230 - bw + 28} ${heroCenterY - bh}
                  L ${230 + bw - 28} ${heroCenterY - bh}
                  Q ${230 + bw} ${heroCenterY - bh} ${230 + bw} ${heroCenterY - bh * 0.7}
                  L ${230 + bw} ${heroCenterY + bh * 0.55}
                  Q ${230 + bw} ${heroCenterY + bh * 0.85} ${230 + bw - 28} ${heroCenterY + bh * 0.85}
                  L ${230 - bw * 0.28} ${heroCenterY + bh * 0.85}
                  L ${230 - bw * 0.62} ${heroCenterY + bh * 1.32}
                  L ${230 - bw * 0.52} ${heroCenterY + bh * 0.85}
                  L ${230 - bw + 28} ${heroCenterY + bh * 0.85}
                  Q ${230 - bw} ${heroCenterY + bh * 0.85} ${230 - bw} ${heroCenterY + bh * 0.55} Z`}
              {...sp}
              fill={isFg ? mixHexColors(rankOrnamentCol, '#FFFFFF', 0.72) : sp.fill}
            />
            <path
              d={`M ${230 + bw + 8} ${heroCenterY - bh - 6} L ${230 + bw + 24} ${heroCenterY - bh - 26}
                  M ${230 + bw + 16} ${heroCenterY - bh + 12} L ${230 + bw + 36} ${heroCenterY - bh + 2}`}
              {...sp}
              fill="none"
              stroke={isFg ? mainFillStart : sp.stroke}
              strokeWidth={isFg ? 9 : sp.strokeWidth}
            />
          </g>
        );
      }

      if (styleCode === 'F') {
        const medX = Math.max(76, 230 - textSpanHalf - 16);
        const medY = heroCenterY - 14;
        const crownX = Math.min(348, 230 + textSpanHalf * 0.56);
        const crownY = topAnchorY - (hasCategory ? 18 : 4);
        return (
          <g>
            <circle
              cx={medX}
              cy={medY}
              r="44"
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
              stroke={isFg ? keylineCol : sp.stroke}
              strokeWidth={isFg ? 8 : sp.strokeWidth}
            />
            {isFg && (
              <>
                <circle
                  cx={medX}
                  cy={medY}
                  r="36"
                  fill={mixHexColors(rankOrnamentCol, '#FFFFFF', 0.72)}
                  stroke={rankOrnamentCol}
                  strokeWidth="2.5"
                />
                {b.customImg ? (
                  <image
                    href={b.customImg}
                    x={medX - 31}
                    y={medY - 31}
                    width="62"
                    height="62"
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <g transform={`translate(${medX}, ${medY})`}>
                    <rect x="-20" y="-23" width="40" height="46" rx="7" fill={keylineCol} />
                    <rect x="-15" y="-18" width="30" height="7" rx="2.5" fill={rankOrnamentCol} />
                    <circle cx="0" cy="4" r="12.5" fill="#FFFFFF" />
                    <circle cx="0" cy="4" r="8" fill={mainFillStart} />
                  </g>
                )}
              </>
            )}
            <g transform={`translate(${crownX}, ${crownY}) rotate(12) scale(0.82)`}>
              <path
                d="M -42 18 L -50 -22 L -20 -4 L 0 -34 L 20 -4 L 50 -22 L 42 18 Z"
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
              <circle cx="0" cy="-38" r="7" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
            </g>
            <path
              d={`M ${230 + textSpanHalf + 14} ${heroCenterY + 6} l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 G (NEW): 브로드웨이 아치 전구 마키 & 제비꼬리 페넌트 쇼타임형 */
      if (styleCode === 'G') {
        const mw = textSpanHalf + 24;
        const mh = line2 ? 80 : 64;
        const bulbPositions = [-0.86, -0.64, -0.42, -0.21, 0, 0.21, 0.42, 0.64, 0.86];
        return (
          <g>
            <path
              d={`M ${230 - mw} ${heroCenterY - mh * 0.36}
                  Q ${230} ${heroCenterY - mh * 1.46} ${230 + mw} ${heroCenterY - mh * 0.36}
                  L ${230 + mw + 16} ${heroCenterY}
                  L ${230 + mw} ${heroCenterY + mh * 0.56}
                  Q ${230} ${heroCenterY + mh * 1.06} ${230 - mw} ${heroCenterY + mh * 0.56}
                  L ${230 - mw - 16} ${heroCenterY} Z`}
              {...sp}
              fill={isFg ? mixHexColors(keylineCol, '#0F172A', 0.25) : sp.fill}
              stroke={isFg ? '#FACC15' : sp.stroke}
              strokeWidth={isFg ? 8.5 : sp.strokeWidth}
            />
            {bulbPositions.map((t, idx) => {
              const bx = 230 + t * (mw - 8);
              const by = heroCenterY - mh * (0.94 - t * t * 0.56);
              return (
                <circle
                  key={idx}
                  cx={bx}
                  cy={by}
                  r="6"
                  {...sp}
                  fill={isFg ? (idx % 2 === 0 ? '#FEF08A' : '#FFFFFF') : sp.fill}
                  stroke={isFg ? '#B45309' : sp.stroke}
                  strokeWidth={isFg ? 2.5 : sp.strokeWidth}
                />
              );
            })}
            <path
              d={`M ${230 - mw - 20} ${heroCenterY - 22} l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
            <path
              d={`M ${230 + mw + 20} ${heroCenterY + 18} l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
              {...sp}
              fill={isFg ? mainFillStart : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 H (NEW): 스트리트 대각 아티스트 테이프 & 좌우 썬더 번개 윙 팝아트형 */
      if (styleCode === 'H') {
        const sw = textSpanHalf + 22;
        const sh = line2 ? 66 : 50;
        return (
          <g>
            <polygon
              points={`${230 - sw - 12},${heroCenterY - sh + 10} ${230 + sw + 18},${heroCenterY - sh - 18} ${230 + sw + 8},${heroCenterY + sh - 10} ${230 - sw - 22},${heroCenterY + sh + 16}`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
            <polygon
              points={`${230 - sw - 8},${heroCenterY - 24} ${230 - sw - 46},${heroCenterY - 46} ${230 - sw - 28},${heroCenterY - 8} ${230 - sw - 54},${heroCenterY + 4} ${230 - sw - 12},${heroCenterY + 22}`}
              {...sp}
              fill={isFg ? mainFillStart : sp.fill}
            />
            <polygon
              points={`${230 + sw + 8},${heroCenterY - 22} ${230 + sw + 52},${heroCenterY - 38} ${230 + sw + 30},${heroCenterY - 4} ${230 + sw + 56},${heroCenterY + 14} ${230 + sw + 10},${heroCenterY + 24}`}
              {...sp}
              fill={isFg ? mainFillStart : sp.fill}
            />
            <path
              d={`M ${230 - sw * 0.55} ${topAnchorY - 24} l 12 12 m 0 -12 l -12 12`}
              {...sp}
              fill="none"
              stroke={isFg ? keylineCol : sp.stroke}
              strokeWidth={isFg ? 7 : sp.strokeWidth}
            />
          </g>
        );
      }

      /* 스타일 I (NEW): 로얄 골드 윙(Wing) & 16각 왁스 실링 인장형 */
      if (styleCode === 'I') {
        const wx = textSpanHalf + 10;
        const rosettePts: string[] = [];
        const lobes = 16;
        for (let i = 0; i < lobes * 2; i++) {
          const ang = (Math.PI * i) / lobes;
          const r = i % 2 === 0 ? 78 : 68;
          rosettePts.push(
            `${(230 + Math.cos(ang) * r * 1.15).toFixed(1)},${(heroCenterY - 4 + Math.sin(ang) * r).toFixed(1)}`
          );
        }
        return (
          <g>
            <polygon
              points={rosettePts.join(' ')}
              {...sp}
              fill={isFg ? mixHexColors(rankOrnamentCol, '#FFFFFF', 0.58) : sp.fill}
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 6 : sp.strokeWidth}
            />
            <path
              d={`M ${230 - wx + 12} ${heroCenterY - 22} L ${230 - wx - 46} ${heroCenterY - 48} L ${230 - wx - 28} ${heroCenterY - 14}
                  L ${230 - wx - 52} ${heroCenterY - 6} L ${230 - wx - 26} ${heroCenterY + 10}
                  L ${230 - wx - 40} ${heroCenterY + 26} L ${230 - wx + 14} ${heroCenterY + 20} Z`}
              {...sp}
              fill={isFg ? `url(#${crownGradId})` : sp.fill}
            />
            <path
              d={`M ${230 + wx - 12} ${heroCenterY - 22} L ${230 + wx + 46} ${heroCenterY - 48} L ${230 + wx + 28} ${heroCenterY - 14}
                  L ${230 + wx + 52} ${heroCenterY - 6} L ${230 + wx + 26} ${heroCenterY + 10}
                  L ${230 + wx + 40} ${heroCenterY + 26} L ${230 + wx - 14} ${heroCenterY + 20} Z`}
              {...sp}
              fill={isFg ? `url(#${crownGradId})` : sp.fill}
            />
            <polygon
              points={`230,${topAnchorY - 48} 248,${topAnchorY - 28} 230,${topAnchorY - 8} 212,${topAnchorY - 28}`}
              {...sp}
              fill={isFg ? mainFillStart : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 J (NEW): 3D 무지개 곡선 아치 웨이브 & 입체 메가폰 붐 타이포형 */
      if (styleCode === 'J') {
        const aw = Math.min(168, textSpanHalf + 14);
        const megX = Math.max(58, 230 - aw - 10);
        const megY = heroCenterY - 10;
        return (
          <g>
            <path
              d={`M ${230 - aw} ${heroCenterY + 24} Q 230 ${heroCenterY - 82} ${230 + aw} ${heroCenterY + 24}`}
              {...sp}
              fill="none"
              stroke={isFg ? '#EF4444' : sp.stroke}
              strokeWidth={isFg ? 34 : sp.strokeWidth + 24}
            />
            {isFg && (
              <>
                <path
                  d={`M ${230 - aw} ${heroCenterY + 24} Q 230 ${heroCenterY - 82} ${230 + aw} ${heroCenterY + 24}`}
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="21"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${230 - aw} ${heroCenterY + 24} Q 230 ${heroCenterY - 82} ${230 + aw} ${heroCenterY + 24}`}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </>
            )}
            <g transform={`translate(${megX}, ${megY}) rotate(-18)`}>
              <polygon
                points="-16,-9 18,-24 18,20 -16,7"
                {...sp}
                fill={isFg ? '#EF4444' : sp.fill}
              />
              <rect x="-24" y="-7" width="9" height="14" rx="3" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <rect x="-13" y="7" width="7" height="14" rx="3" {...sp} fill={isFg ? '#FACC15' : sp.fill} />
            </g>
            <path
              d={`M ${230 + aw + 12} ${heroCenterY - 16} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
              {...sp}
              fill={isFg ? '#FACC15' : sp.fill}
            />
          </g>
        );
      }

      return (
        <g>
          <ellipse
            cx="230"
            cy={heroCenterY - 4}
            rx={textSpanHalf + 24}
            ry={line2 ? 68 : 52}
            transform={`rotate(-8 230 ${heroCenterY - 4})`}
            {...sp}
            fill="none"
            stroke={isFg ? rankOrnamentCol : sp.stroke}
            strokeWidth={isFg ? 7 : sp.strokeWidth}
          />
          <path
            d={`M ${230 - textSpanHalf - 16} ${topAnchorY - 4} l 7 -19 l 7 19 l 19 7 l -19 7 l -7 19 l -7 -19 l -19 -7 Z`}
            {...sp}
            fill={isFg ? rankOrnamentCol : sp.fill}
          />
          <path
            d={`M ${230 + textSpanHalf + 14} ${bottomAnchorY - 22} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
            {...sp}
            fill={isFg ? mainFillStart : sp.fill}
          />
        </g>
      );
    };

    const renderCorePass = (pass: ContourPass) => {
      const isFg = pass === 'foreground';
      const txProps = strokeForPass(pass, Math.max(7, Math.round(heroPx * 0.14)));
      const pillProps = strokeForPass(pass, 7);

      const topText = hasCategory ? b.categoryLabel : b.topKicker;
      const pillW = Math.min(320, Math.max(150, topText.length * 19 + 44));
      const subW = Math.min(355, Math.max(176, (b.subCopy || '').length * 16.5 + 46));
      const isCurvedWave = styleCode === 'J';

      return (
        <g
          transform={
            pass === 'extrude_3d'
              ? `translate(6, 10) rotate(${tilt} 230 195)`
              : `rotate(${tilt} 230 195)`
          }
        >
          {renderOrnaments(pass)}

          {line1 &&
            (isCurvedWave ? (
              <>
                <text
                  {...txProps}
                  fill={isFg ? mainFillStart : txProps.fill}
                  style={{
                    fontFamily: sectorHeadlineFont,
                    fontSize: `${Math.round(heroPx * 0.94)}px`,
                    fontWeight: sectorWeight,
                    letterSpacing: '-0.02em',
                  }}
                >
                  <textPath href={`#${arcPathId1}`} startOffset="50%" textAnchor="middle">
                    {line1}
                  </textPath>
                </text>
                {isFg && (
                  <text
                    className="cutting-print-grad-text"
                    fill={`url(#${gradId})`}
                    stroke="none"
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${Math.round(heroPx * 0.94)}px`,
                      fontWeight: sectorWeight,
                      letterSpacing: '-0.02em',
                      pointerEvents: 'none',
                    }}
                  >
                    <textPath href={`#${arcPathId1}`} startOffset="50%" textAnchor="middle">
                      {line1}
                    </textPath>
                  </text>
                )}
                {line2 && (
                  <>
                    <text
                      {...txProps}
                      fill={isFg ? mainFillStart : txProps.fill}
                      style={{
                        fontFamily: sectorHeadlineFont,
                        fontSize: `${Math.round(heroPx * 0.9)}px`,
                        fontWeight: sectorWeight,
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
                          fontFamily: sectorHeadlineFont,
                          fontSize: `${Math.round(heroPx * 0.9)}px`,
                          fontWeight: sectorWeight,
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
              </>
            ) : (
              <>
                <text
                  x="230"
                  y={line1Y}
                  textAnchor="middle"
                  {...txProps}
                  fill={isFg ? mainFillStart : txProps.fill}
                  style={{
                    fontFamily: sectorHeadlineFont,
                    fontSize: `${heroPx}px`,
                    fontWeight: sectorWeight,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {line1}
                </text>
                {isFg && (
                  <text
                    className="cutting-print-grad-text"
                    x="230"
                    y={line1Y}
                    textAnchor="middle"
                    fill={`url(#${gradId})`}
                    stroke="none"
                    style={{
                      fontFamily: sectorHeadlineFont,
                      fontSize: `${heroPx}px`,
                      fontWeight: sectorWeight,
                      letterSpacing: '-0.03em',
                      pointerEvents: 'none',
                    }}
                  >
                    {line1}
                  </text>
                )}

                {line2 && (
                  <>
                    <text
                      x="230"
                      y={line2Y}
                      textAnchor="middle"
                      {...txProps}
                      fill={isFg ? mainFillStart : txProps.fill}
                      style={{
                        fontFamily: sectorHeadlineFont,
                        fontSize: `${heroPx}px`,
                        fontWeight: sectorWeight,
                        letterSpacing: '-0.03em',
                      }}
                    >
                      {line2}
                    </text>
                    {isFg && (
                      <text
                        className="cutting-print-grad-text"
                        x="230"
                        y={line2Y}
                        textAnchor="middle"
                        fill={`url(#${gradId})`}
                        stroke="none"
                        style={{
                          fontFamily: sectorHeadlineFont,
                          fontSize: `${heroPx}px`,
                          fontWeight: sectorWeight,
                          letterSpacing: '-0.03em',
                          pointerEvents: 'none',
                        }}
                      >
                        {line2}
                      </text>
                    )}
                  </>
                )}

                {isFg && (
                  <>
                    <text
                      x="230"
                      y={line1Y}
                      textAnchor="middle"
                      fill="none"
                      stroke="rgba(255,255,255,0.34)"
                      strokeWidth="2"
                      style={{
                        fontFamily: sectorHeadlineFont,
                        fontSize: `${heroPx}px`,
                        fontWeight: sectorWeight,
                        letterSpacing: '-0.03em',
                        pointerEvents: 'none',
                      }}
                    >
                      {line1}
                    </text>
                    {line2 && (
                      <text
                        x="230"
                        y={line2Y}
                        textAnchor="middle"
                        fill="none"
                        stroke="rgba(255,255,255,0.34)"
                        strokeWidth="2"
                        style={{
                          fontFamily: sectorHeadlineFont,
                          fontSize: `${heroPx}px`,
                          fontWeight: sectorWeight,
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
            ))}

          {(hasCategory || hasKicker) && (
            <g transform={`translate(230, ${topAnchorY - (isCurvedWave ? 22 : 8)})`}>
              <rect
                x={-pillW / 2}
                y={-21}
                width={pillW}
                height={38}
                rx={19}
                {...pillProps}
                fill={isFg ? subBannerBg : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  style={secStyle('kicker', {
                    fontFamily: sectorHeadlineFont,
                    fontSize: '19px',
                    fontWeight: 800,
                    fill: subBannerFg,
                  })}
                >
                  {topText}
                </text>
              )}
            </g>
          )}

          {hasSub && (
            <g transform={`translate(230, ${bottomAnchorY})`}>
              <polygon
                points={`${-subW / 2 - 14},6 ${-subW / 2 + 4},-12 ${-subW / 2 + 4},20`}
                {...pillProps}
                fill={isFg ? rankOrnamentCol : pillProps.fill}
              />
              <polygon
                points={`${subW / 2 + 14},6 ${subW / 2 - 4},-12 ${subW / 2 - 4},20`}
                {...pillProps}
                fill={isFg ? rankOrnamentCol : pillProps.fill}
              />
              <rect
                x={-subW / 2}
                y={-18}
                width={subW}
                height={38}
                rx={12}
                {...pillProps}
                fill={isFg ? subBannerBg : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y="6"
                  textAnchor="middle"
                  style={secStyle('subhead', {
                    fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                    fontSize: '17.5px',
                    fontWeight: 700,
                    fill: subBannerFg,
                  })}
                >
                  ★ {b.subCopy} ★
                </text>
              )}
            </g>
          )}
        </g>
      );
    };

    const arcSpan = Math.max(150, textSpanHalf + 34);

    const itemScale = Math.max(0.45, Math.min(1.65, (b.scalePct ?? 100) / 100));
    const effectiveBadgeScale = Number((globalBadgeScale * itemScale).toFixed(3));
    const baseSvgW =
      resolvedGrid === '1up' ? '96%' : resolvedGrid === '2up' ? '95%' : '93%';
    const baseSvgH =
      resolvedGrid === '1up' ? '94%' : resolvedGrid === '2up' ? '91%' : '88%';

    return (
      <div
        key={`${b.id}_${cellIdx}`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          viewBox="-24 0 508 368"
          style={{
            width: baseSvgW,
            height: baseSvgH,
            overflow: 'visible',
            transform: effectiveBadgeScale !== 1 ? `scale(${effectiveBadgeScale})` : undefined,
            transformOrigin: 'center center',
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={mixHexColors(mainFillStart, '#FFFFFF', 0.18)} />
              <stop offset="55%" stopColor={mainFillStart} />
              <stop offset="100%" stopColor={mainFillEnd} />
            </linearGradient>
            <linearGradient id={crownGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={mixHexColors(rankOrnamentCol, '#FFFFFF', 0.38)} />
              <stop offset="100%" stopColor={rankOrnamentCol} />
            </linearGradient>
            <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="145%" colorInterpolationFilters="sRGB">
              <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.16" />
            </filter>
            <path
              id={arcPathId1}
              d={`M ${230 - arcSpan} ${line1Y + 22} Q 230 ${line1Y - 48} ${230 + arcSpan} ${line1Y + 22}`}
              fill="none"
            />
            <path
              id={arcPathId2}
              d={`M ${230 - arcSpan} ${line2Y + 18} Q 230 ${line2Y - 40} ${230 + arcSpan} ${line2Y + 18}`}
              fill="none"
            />
          </defs>

          {ct.showCutLine && renderCorePass('cutline')}
          <g className="cutting-print-no-filter" filter={`url(#${shadowFilterId})`}>{renderCorePass('sticker_margin')}</g>
          {renderCorePass('extrude_3d')}
          {renderCorePass('keyline')}
          {renderCorePass('foreground')}
        </svg>

        {ct.showFoldGuide && (
          <div
            style={{
              marginTop: '-10px',
              padding: '3px 14px',
              borderRadius: '99px',
              border: '1.5px dashed #94A3B8',
              background: 'rgba(248,250,252,0.92)',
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
    );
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
            <span style={{ fontSize: '13.5px', fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap' }}>
              {spec.store.branchName ? `${spec.store.branchName} · ` : ''}팝아트 다이컷 커팅 시트 ({slotCount === 1 ? '풀사이즈 1구' : `${slotCount}분할`}{activePage && activePage.totalPages > 1 ? ` · 연속 ${activePage.pageIndex + 1}/${activePage.totalPages}장` : ''})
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
          gap: resolvedGrid === '1up' ? '0px' : resolvedGrid === '2up' || resolvedGrid === '4up' ? '22px' : '14px',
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
