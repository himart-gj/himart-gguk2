import React from 'react';
import {
  ExplainBlockStyleOverride,
  ExplainChecklistQaBlock,
  ExplainDirectionArrowSvg,
  ExplainFeatureGridBlock,
  ExplainFooterWayfindingBlock,
  ExplainHeroHeaderBlock,
  ExplainLandscapeLayoutMode,
  ExplainMasterFrameCode,
  ExplainModularBlock,
  ExplainBigMetricBlock,
  ExplainStepFlowBlock,
  ExplainVectorGraphic,
  ExplainVisualSpotlightBlock,
  ExplainVsCompareBlock,
  createInitialExplainModularBlocks,
  isExplainBlockMeaningful,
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
import { calcHeadlineFontPx } from './storePopStudioConfig';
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
    case 'footer_wayfinding':
      return 0.62;
  }
}

export const StorePopArtboardSolution: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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
    spec.solutionVariant === 'D'
      ? spec.solutionVariant
      : 'A';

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
  const density =
    totalWeight <= 3.4
      ? 1.07
      : totalWeight <= 4.7
      ? 0.98
      : Math.max(0.75, Number((4.55 / totalWeight).toFixed(3)));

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

  const getBlockPalette = (ov?: ExplainBlockStyleOverride) => {
    const blkCardBg = ov?.cardBgHex || surfaceBg;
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
              textAlign: 'right',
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

  const renderAnyBlock = (
    blk: ExplainModularBlock,
    opts?: { inBannerHeader?: boolean; compactColumn?: boolean }
  ) => {
    switch (blk.kind) {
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
