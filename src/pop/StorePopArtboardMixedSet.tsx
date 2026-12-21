import React from 'react';
import {
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
import {
  calcHeadlineFontPx,
  calcHeroPriceFontPx,
  formatManwonDisplay,
  isValidHigherBasePrice,
} from './storePopStudioConfig';
import {
  ArtboardSharedCtx,
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
} from './StorePopVectorParts';
import {
  computeAutoMixedSetStageLayout,
  formatWonToManwonClean,
  MixedSetStageItem,
} from './storePopMixedSetConfig';

void HimartOfficialCiSvg;

const ThumbnailMixedSetSilhouette: React.FC<{
  dark?: boolean;
  genColor: string;
  subColor: string;
}> = ({ dark = false, genColor, subColor }) => {
  const cardBg = dark
    ? 'linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.07) 100%)'
    : 'linear-gradient(160deg, #FFFFFF 0%, #E2E8F0 100%)';
  const stroke = dark ? '2px solid rgba(255,255,255,0.28)' : '2px solid rgba(15,23,42,0.14)';
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: '20px',
        height: '84%',
        paddingBottom: '10px',
        zIndex: 2,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            padding: '2px 8px',
            borderRadius: '99px',
            background: genColor,
            color: '#FFFFFF',
            fontSize: '10.5px',
            fontWeight: 900,
          }}
        >
          일반구매
        </span>
        <div
          style={{
            width: '154px',
            height: '98px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${genColor} 0%, ${subColor} 100%)`,
            border: '4px solid #1E293B',
            boxShadow: '0 16px 26px rgba(0,0,0,0.22)',
          }}
        />
        <div style={{ width: '46px', height: '6px', background: '#475569', borderRadius: '0 0 4px 4px' }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            padding: '2px 8px',
            borderRadius: '99px',
            background: genColor,
            color: '#FFFFFF',
            fontSize: '10.5px',
            fontWeight: 900,
          }}
        >
          일반구매
        </span>
        <div
          style={{
            width: '102px',
            height: '180px',
            borderRadius: '12px',
            background: cardBg,
            border: stroke,
            boxShadow: '0 18px 28px rgba(0,0,0,0.20)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '56% 44%',
            overflow: 'hidden',
          }}
        >
          <div style={{ borderRight: stroke, borderBottom: stroke }} />
          <div style={{ borderBottom: stroke }} />
          <div style={{ borderRight: stroke }} />
          <div />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            padding: '2px 8px',
            borderRadius: '99px',
            background: subColor,
            color: '#FFFFFF',
            fontSize: '10.5px',
            fontWeight: 900,
          }}
        >
          60M 구독
        </span>
        <div
          style={{
            width: '90px',
            height: '172px',
            borderRadius: '12px',
            background: cardBg,
            border: `2.5px solid ${subColor}`,
            boxShadow: '0 18px 28px rgba(0,0,0,0.20)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '10px 0',
          }}
        >
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: `5px solid ${subColor}`, opacity: 0.8 }} />
          <div style={{ width: '74%', height: '4px', background: subColor, borderRadius: '2px' }} />
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: `5px solid ${genColor}`, opacity: 0.8 }} />
        </div>
      </div>
    </div>
  );
};

export interface StorePopArtboardMixedSetProps {
  ctx: ArtboardSharedCtx;
}

export const StorePopArtboardMixedSet: React.FC<StorePopArtboardMixedSetProps> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    isDark,
    surfaceBg,
    inkColor,
    subColor,
    titleColor,
    priceColor,
    lineColor,
    numberFontFamily,
    secStyle,
    baseBoardStyle,
    ornamentLayer,
    interactive,
    thumbnailMode,
    selectedPkgItemId,
    stageRef,
    onSelectPkgItem,
    makeEdProps,
    handleItemPointerDown,
    handleItemPointerMove,
    handleItemPointerUp,
    renderMasthead,
    renderFooter,
    renderTicketNotches,
  } = ctx;

  const ms = spec.mixedSet;
  const variant = spec.mixedSetVariant || 'A';

  const allItems = (ms.items || []).slice(0, 6);
  const meaningfulItems = allItems.filter(
    (it) =>
      isMeaningfulPopValue(it.cat) ||
      isMeaningfulPopValue(it.model) ||
      isMeaningfulPopValue(it.customImg) ||
      isMeaningfulPopValue(it.finalPriceMan) ||
      isMeaningfulPopValue(it.basePriceMan) ||
      (it.monthlyFee || 0) > 0
  );
  const genItems = meaningfulItems.filter((it) => it.purchaseType === 'general');
  const subItems = meaningfulItems.filter((it) => it.purchaseType === 'sub');
  const distinctCxCount = new Set(allItems.map((it) => Math.round((it.cx ?? 0.5) * 100))).size;
  const stageReadyItems =
    !ms.freePlaced && allItems.length >= 2 && distinctCxCount <= 1
      ? computeAutoMixedSetStageLayout(allItems)
      : allItems;
  const sortedStageItems = [...stageReadyItems].sort((a, b) => (a.z || 1) - (b.z || 1));

  // ① 일반구매 행사 최종가 & 기준 합산가 (취소선 역전 방어 isValidHigherBasePrice 준수)
  const rawGenFinalStr = isMeaningfulPopValue(ms.generalFinalTotalMan)
    ? formatManwonDisplay(ms.generalFinalTotalMan)
    : thumbnailMode
    ? '474'
    : '';
  const hasGenPrice = isMeaningfulPopValue(rawGenFinalStr);
  const genHasUnit = /원|만/.test(rawGenFinalStr);
  const candidateGenBase = isMeaningfulPopValue(ms.generalBaseTotalMan)
    ? ms.generalBaseTotalMan
    : thumbnailMode && !isMeaningfulPopValue(ms.generalFinalTotalMan)
    ? '568'
    : '';
  const hasValidGenBase = isValidHigherBasePrice(candidateGenBase, rawGenFinalStr);
  const genBaseStr = hasValidGenBase ? formatManwonDisplay(candidateGenBase) : '';

  // ② 구독구매 원래 월 금액 + 월 체감가 + 약정 기간 체감 총액
  const effSubOrigMonthlyWon = Math.max(
    0,
    Math.round(Number(ms.subOrigMonthlyWithZeroWon || ms.subBaseMonthlyWon) || 0)
  );
  const effSubBaseWon = Math.max(0, Math.round(Number(ms.subBaseMonthlyWon) || 0));
  const effSubFinalWon = Math.max(0, Math.round(Number(ms.subFinalMonthlyWon) || 0));
  const hasZeroAddonItem = subItems.some((it) => Boolean(it.isZeroAddon));
  const isThumbFallbackSub =
    thumbnailMode && effSubBaseWon === 0 && effSubFinalWon === 0 && !hasZeroAddonItem;

  const dispSubOrigMonthlyWon = isThumbFallbackSub
    ? 94800
    : Math.max(effSubOrigMonthlyWon, effSubBaseWon);
  const dispSubFinalMonthlyWon = isThumbFallbackSub ? 81800 : effSubFinalWon;
  const hasSubData =
    dispSubOrigMonthlyWon > 0 || dispSubFinalMonthlyWon > 0 || hasZeroAddonItem;

  const subFinalStr = hasSubData ? dispSubFinalMonthlyWon.toLocaleString('ko-KR') : '';
  const hasValidSubBase = dispSubOrigMonthlyWon > 0 && dispSubOrigMonthlyWon > dispSubFinalMonthlyWon;
  const subBaseStr = hasValidSubBase ? dispSubOrigMonthlyWon.toLocaleString('ko-KR') : '';
  const subMonthlyDiffWon = hasValidSubBase ? dispSubOrigMonthlyWon - dispSubFinalMonthlyWon : 0;

  const dispPeriodLabel = ms.subPeriodLabel || `${ms.subPeriod || 60}개월`;
  const effSubFinalTermWon = isThumbFallbackSub
    ? 81800 * 60
    : Math.max(0, Math.round(Number(ms.subFinalTermTotalWon) || 0));
  const effSubBaseTermWon = isThumbFallbackSub
    ? 94800 * 60
    : Math.max(0, Math.round(Number(ms.subBaseTermTotalWon) || 0));
  const subTermManStr =
    effSubFinalTermWon > 0
      ? `${formatManwonDisplay(formatWonToManwonClean(effSubFinalTermWon))}만원`
      : hasZeroAddonItem
      ? '0원'
      : '';
  const subBaseTermManStr =
    effSubBaseTermWon > effSubFinalTermWon && effSubBaseTermWon > 0
      ? `${formatManwonDisplay(formatWonToManwonClean(effSubBaseTermWon))}만원`
      : '';

  // ③ 일반 + 구독 최종 통합 실구매 총액 ("최종적으로 얼마에 사는 거다")
  const effCombinedFinalWon = isThumbFallbackSub && !isMeaningfulPopValue(ms.generalFinalTotalMan)
    ? 4740000 + 81800 * 60
    : Math.max(0, Math.round(Number(ms.combinedFinalTotalWon) || 0));
  const effCombinedBaseWon = isThumbFallbackSub && !isMeaningfulPopValue(ms.generalFinalTotalMan)
    ? 5680000 + 94800 * 60
    : Math.max(0, Math.round(Number(ms.combinedBaseTotalWon) || 0));
  const effCombinedSaveWon = Math.max(0, effCombinedBaseWon - effCombinedFinalWon);

  const combinedFinalManStr =
    effCombinedFinalWon > 0
      ? formatManwonDisplay(formatWonToManwonClean(effCombinedFinalWon))
      : '';
  const combinedBaseManStr =
    effCombinedSaveWon > 0 && effCombinedBaseWon > 0
      ? formatManwonDisplay(formatWonToManwonClean(effCombinedBaseWon))
      : '';
  const combinedSaveManStr =
    effCombinedSaveWon > 0
      ? formatManwonDisplay(formatWonToManwonClean(effCombinedSaveWon))
      : '';
  const showGrandTotal =
    ms.showGrandTotalBar !== false &&
    isMeaningfulPopValue(combinedFinalManStr) &&
    (hasGenPrice || hasSubData);

  const formulaLine =
    isMeaningfulPopValue(ms.combinedFormulaText)
      ? ms.combinedFormulaText
      : isThumbFallbackSub
      ? '일반 최종 474만원 + 구독 60개월 체감 총액 490.8만원'
      : '';

  // 대비 보장 컬러 토큰
  const genAnchorBg = ensureReadableTextOnBg(theme.primary, '#FFFFFF', 3.8);
  const rawSubCandidate =
    theme.primary.toUpperCase() === theme.accent.toUpperCase()
      ? '#1E40AF'
      : theme.accent;
  const subAnchorBg =
    rawSubCandidate.toUpperCase() === genAnchorBg.toUpperCase()
      ? '#1E40AF'
      : ensureReadableTextOnBg(rawSubCandidate, '#FFFFFF', 3.8);
  const genFocalCol = ensureReadableTextOnBg(priceColor, surfaceBg, 3.6);
  const subFocalCol = ensureReadableTextOnBg(theme.accent, surfaceBg, 3.6);

  const headPx = calcHeadlineFontPx(
    ms.title || (thumbnailMode ? '일반 + 구독 스마트 혼합 세트' : ''),
    isWide ? 43 : 47,
    25
  );
  const genHeroPx = calcHeroPriceFontPx(rawGenFinalStr || '474', isWide ? 52 : 66, 28);
  const subHeroPx = calcHeroPriceFontPx(subFinalStr || '81,800', isWide ? 46 : 56, 26);
  const grandHeroPx = calcHeroPriceFontPx(combinedFinalManStr || '964.8', isWide ? 44 : 58, 26);

  const formatItemRoleBadge = (it: MixedSetStageItem): { text: string; bg: string } => {
    if (it.purchaseType === 'sub') {
      if (it.isZeroAddon) {
        return { text: '+0원 구독결합', bg: '#059669' };
      }
      return { text: `${it.subPeriod || 60}M 구독`, bg: subAnchorBg };
    }
    return { text: '일반구매', bg: genAnchorBg };
  };

  /** 통합 쇼룸 무대 — 모든 일반+구독 가전이 한 무대에 서고 드래그/크기조절 및 구매방식 배지가 함께 표시 */
  const renderUnifiedInteractiveStage = (opts?: {
    darkStage?: boolean;
    frameless?: boolean;
    minHeightPx?: number;
  }) => {
    const darkStage = Boolean(opts?.darkStage);
    const frameless = Boolean(opts?.frameless);
    const hasVisualItems = sortedStageItems.some(
      (it) => isMeaningfulPopValue(it.customImg) || isMeaningfulPopValue(it.cat) || isMeaningfulPopValue(it.model)
    );

    return (
      <div
        ref={stageRef}
        onClick={() => {
          if (interactive) onSelectPkgItem?.(null);
        }}
        onPointerMove={handleItemPointerMove}
        onPointerUp={handleItemPointerUp}
        onPointerCancel={handleItemPointerUp}
        style={{
          position: 'relative',
          flex: 1,
          minHeight: opts?.minHeightPx ? `${opts.minHeightPx}px` : 0,
          borderRadius: frameless ? '0px' : '20px',
          background: frameless
            ? 'transparent'
            : darkStage
            ? 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)'
            : `linear-gradient(180deg, ${surfaceBg} 0%, ${mixHexColors(surfaceBg, theme.surfaceTint, 0.55)} 100%)`,
          border: frameless
            ? 'none'
            : `1.5px solid ${darkStage ? 'rgba(255,255,255,0.16)' : lineColor}`,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* 바닥 쇼룸 반사광 */}
        {!frameless && (hasVisualItems || thumbnailMode) && (
          <div
            style={{
              position: 'absolute',
              left: '8%',
              right: '8%',
              bottom: '8px',
              height: '20px',
              borderRadius: '50%',
              background: darkStage
                ? 'radial-gradient(ellipse at center, rgba(255,255,255,0.16) 0%, transparent 72%)'
                : 'radial-gradient(ellipse at center, rgba(15,23,42,0.12) 0%, transparent 72%)',
              pointerEvents: 'none',
            }}
          />
        )}

        {!hasVisualItems ? (
          thumbnailMode ? (
            <ThumbnailMixedSetSilhouette dark={darkStage} genColor={genAnchorBg} subColor={subAnchorBg} />
          ) : (
            <EmptyProductStagePrompt
              interactive={interactive}
              thumbnailMode={thumbnailMode}
              dark={darkStage}
              accentColor={subAnchorBg}
            />
          )
        ) : (
          sortedStageItems.map((it, idx) => {
            const isSel = interactive && selectedPkgItemId === it.id;
            const wPct = Math.max(12, Math.min(56, (it.baseW || 0.22) * (it.scale || 1) * 100));
            const role = formatItemRoleBadge(it);
            const labelName = it.cat || it.model || '';
            return (
              <div
                key={it.id || idx}
                onPointerDown={(e) => handleItemPointerDown(e, it, 'move')}
                onClick={(e) => {
                  e.stopPropagation();
                  if (interactive) onSelectPkgItem?.(it.id);
                }}
                style={{
                  position: 'absolute',
                  left: `${(it.cx ?? 0.5) * 100}%`,
                  top: `${(it.by ?? 0.9) * 100}%`,
                  transform: 'translate(-50%, -100%)',
                  width: `${wPct}%`,
                  maxHeight: '86%',
                  zIndex: (it.z || 1) + 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: interactive ? 'grab' : 'default',
                  userSelect: 'none',
                  touchAction: 'none',
                  outline: isSel ? '2.5px dashed #2563EB' : 'none',
                  outlineOffset: '4px',
                  borderRadius: '12px',
                }}
              >
                {/* 품목 상단 [일반구매] / [60M 구독] / [+0원 결합] 플로팅 역할 태그 */}
                <div
                  style={{
                    marginBottom: '5px',
                    padding: '3px 9px',
                    borderRadius: '99px',
                    background: role.bg,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.18)',
                  }}
                >
                  {role.text}
                </div>

                {isMeaningfulPopValue(it.customImg) ? (
                  <img
                    data-pop-role="product-img"
                    src={it.customImg}
                    alt={labelName || '세트 품목'}
                    draggable={false}
                    style={{
                      width: '100%',
                      maxHeight: isWide ? '185px' : '235px',
                      objectFit: 'contain',
                      transform: it.flip ? 'scaleX(-1)' : undefined,
                      filter: 'drop-shadow(0 14px 22px rgba(15,23,42,0.22))',
                      pointerEvents: 'none',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      minHeight: '86px',
                      padding: '10px 8px',
                      borderRadius: '14px',
                      background: darkStage ? 'rgba(255,255,255,0.10)' : '#FFFFFF',
                      border: `2px solid ${role.bg}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      gap: '3px',
                      boxShadow: '0 10px 20px rgba(15,23,42,0.10)',
                    }}
                  >
                    {isMeaningfulPopValue(it.cat) && (
                      <span
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 900,
                          color: darkStage ? '#FFFFFF' : inkColor,
                          wordBreak: 'keep-all',
                          lineHeight: 1.2,
                        }}
                      >
                        {it.cat}
                      </span>
                    )}
                    {isMeaningfulPopValue(it.model) && (
                      <code
                        style={{
                          fontFamily: numberFontFamily,
                          fontSize: '10.5px',
                          fontWeight: 800,
                          color: darkStage ? '#CBD5E1' : subColor,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {it.model}
                      </code>
                    )}
                  </div>
                )}

                {isSel && (
                  <div
                    onPointerDown={(e) => handleItemPointerDown(e, it, 'resize')}
                    title="드래그하여 크기 조절"
                    className="no-print"
                    style={{
                      position: 'absolute',
                      right: '-6px',
                      bottom: '-6px',
                      width: '22px',
                      height: '22px',
                      borderRadius: '6px',
                      background: '#2563EB',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'nwse-resize',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
                    }}
                  >
                    ↘
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    );
  };

  /** 쇼룸 하단 전체 품목 구성 한 줄 칩 스트립 (일반구매 품목 + 구독구매 품목 한눈 요약) */
  const renderUnifiedRosterChips = (darkMode = false) => {
    const sourceList: MixedSetStageItem[] =
      meaningfulItems.length > 0
        ? meaningfulItems
        : thumbnailMode
        ? [
            {
              id: 'th_1',
              purchaseType: 'general',
              cat: '75형 QLED TV',
              model: '',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.25,
              by: 0.9,
              scale: 1,
              baseW: 0.3,
              flip: false,
              z: 1,
              basePriceMan: '289',
              finalPriceMan: '239',
              subPeriod: 60,
              monthlyFee: 0,
            },
            {
              id: 'th_2',
              purchaseType: 'general',
              cat: '4도어 냉장고',
              model: '',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.5,
              by: 0.9,
              scale: 1,
              baseW: 0.22,
              flip: false,
              z: 2,
              basePriceMan: '279',
              finalPriceMan: '235',
              subPeriod: 60,
              monthlyFee: 0,
            },
            {
              id: 'th_3',
              purchaseType: 'sub',
              cat: 'AI 세탁건조기',
              model: '',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.78,
              by: 0.9,
              scale: 1,
              baseW: 0.2,
              flip: false,
              z: 3,
              basePriceMan: '',
              finalPriceMan: '',
              subPeriod: 60,
              monthlyFee: 64900,
            },
          ]
        : [];

    if (sourceList.length === 0) return null;

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        {sourceList.map((it, i) => {
          const isSub = it.purchaseType === 'sub';
          const tagBg = it.isZeroAddon ? '#059669' : isSub ? subAnchorBg : genAnchorBg;
          const tagLbl = it.isZeroAddon ? '+0원결합' : isSub ? `${it.subPeriod}M구독` : '일반';
          const titleTxt = it.cat || it.model;
          if (!isMeaningfulPopValue(titleTxt)) return null;
          const itemPriceChip = isSub
            ? it.isZeroAddon
              ? '+0원'
              : it.monthlyFee > 0
              ? `월${it.monthlyFee.toLocaleString('ko-KR')}원`
              : ''
            : isMeaningfulPopValue(it.finalPriceMan)
            ? `${formatManwonDisplay(it.finalPriceMan)}만`
            : isMeaningfulPopValue(it.basePriceMan)
            ? `${formatManwonDisplay(it.basePriceMan)}만`
            : '';
          return (
            <div
              key={it.id || i}
              data-pop-sector="model"
              style={secStyle('model', {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3.5px 9px 3.5px 4.5px',
                borderRadius: '99px',
                background: darkMode ? 'rgba(255,255,255,0.09)' : surfaceBg,
                border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.18)' : lineColor}`,
              })}
            >
              <span
                style={{
                  padding: '2px 6.5px',
                  borderRadius: '99px',
                  background: tagBg,
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 900,
                }}
              >
                {tagLbl}
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 900,
                  color: darkMode ? '#F8FAFC' : inkColor,
                  wordBreak: 'keep-all',
                }}
              >
                {titleTxt}
              </span>
              {isMeaningfulPopValue(itemPriceChip) && (
                <span
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '11px',
                    fontWeight: 900,
                    color: darkMode ? '#FFE600' : isSub ? subFocalCol : genFocalCol,
                  }}
                >
                  {itemPriceChip}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  /** 상단 타이틀 헤더 블록 */
  const renderTopHeaderBlock = (darkMode = isDark, centered = false) => {
    const tCol = darkMode ? '#F8FAFC' : titleColor;
    const sCol = darkMode ? 'rgba(248,250,252,0.80)' : subColor;
    const totalCnt = meaningfulItems.length;
    const countChip =
      totalCnt >= 2 && (genItems.length > 0 || subItems.length > 0)
        ? `총 ${totalCnt}품목 (일반 ${genItems.length} + 구독 ${subItems.length})`
        : '';

    return (
      <div style={{ textAlign: centered ? 'center' : 'left', flexShrink: 0 }}>
        {(isMeaningfulPopValue(ms.kicker) || isMeaningfulPopValue(ms.period) || isMeaningfulPopValue(countChip)) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: centered ? 'center' : 'flex-start',
              gap: '8px',
              flexWrap: 'wrap',
              marginBottom: '6px',
            }}
          >
            {isMeaningfulPopValue(ms.kicker) && (
              <span
                {...makeEdProps('mixedSet', 'kicker')}
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '3.5px 12px',
                  borderRadius: '99px',
                  background: darkMode ? theme.gold : genAnchorBg,
                  color: darkMode ? '#0F172A' : '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 900,
                })}
              >
                {ms.kicker}
              </span>
            )}
            {isMeaningfulPopValue(countChip) && (
              <span
                style={{
                  display: 'inline-block',
                  padding: '3.5px 11px',
                  borderRadius: '99px',
                  background: subAnchorBg,
                  color: '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 900,
                }}
              >
                {countChip}
              </span>
            )}
            {isMeaningfulPopValue(ms.period) && (
              <span
                {...makeEdProps('mixedSet', 'period')}
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '3.5px 10px',
                  borderRadius: '99px',
                  border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.28)' : lineColor}`,
                  color: tCol,
                  fontSize: '11.5px',
                  fontWeight: 800,
                })}
              >
                {ms.period}
              </span>
            )}
          </div>
        )}

        {(isMeaningfulPopValue(ms.title) || thumbnailMode) && (
          <h1
            data-pop-role="headline"
            data-pop-sized="1"
            {...makeEdProps('mixedSet', 'title')}
            style={secStyle('headline', {
              fontSize: `${headPx}px`,
              fontWeight: 900,
              lineHeight: 1.07,
              letterSpacing: '-0.044em',
              color: tCol,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {ms.title || (thumbnailMode ? '일반 + 구독 스마트 혼합 세트' : '')}
          </h1>
        )}

        {isMeaningfulPopValue(ms.subLead) && (
          <p
            {...makeEdProps('mixedSet', 'subLead')}
            style={secStyle('subhead', {
              marginTop: '5px',
              fontSize: isWide ? '13.5px' : '14.5px',
              fontWeight: 700,
              color: sCol,
              lineHeight: 1.3,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {ms.subLead}
          </p>
        )}
      </div>
    );
  };

  /**
   * 하단 3단 통합 혼합결제 볼트
   * - [파트 1] 일반구매 기준 합산가(취소선) → 일반구매 행사 최종가
   * - [파트 2] 구독 원래 월 금액(취소선·절감액) → 구독 월 체감가 (+ 약정 기간 체감 총액)
   * - [파트 3] (=) 일반 + 구독 최종 통합 실구매 총액 ("최종적으로 얼마에 사는 거다")
   */
  const renderUnifiedPackageVault = (opts?: {
    styleMode?: 'dark_vault' | 'light_ticket' | 'gold_gala';
  }) => {
    const modeStyle = opts?.styleMode || 'dark_vault';
    const isDarkBox = modeStyle === 'dark_vault' || modeStyle === 'gold_gala';
    if (
      !hasGenPrice &&
      !hasSubData &&
      !isMeaningfulPopValue(ms.generalPriceLabel) &&
      !isMeaningfulPopValue(ms.subPriceLabel)
    ) {
      return null;
    }

    const vaultBg =
      modeStyle === 'gold_gala'
        ? 'linear-gradient(135deg, #131826 0%, #1F263B 100%)'
        : modeStyle === 'dark_vault'
        ? `linear-gradient(135deg, ${genAnchorBg} 0%, ${mixHexColors(genAnchorBg, '#090D16', 0.48)} 100%)`
        : surfaceBg;
    const vaultBorder =
      modeStyle === 'gold_gala'
        ? `2.5px solid ${theme.gold}`
        : modeStyle === 'light_ticket'
        ? `2.5px solid ${genAnchorBg}`
        : 'none';

    const dividerCss = `1.5px dashed ${isDarkBox ? 'rgba(255,255,255,0.22)' : lineColor}`;
    const mutedCol = isDarkBox ? 'rgba(255,255,255,0.66)' : '#64748B';

    // ① 일반구매 열 블록
    const generalColNode = (
      <div
        style={{
          borderRight: dividerCss,
          paddingRight: isWide ? '14px' : '18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '4px',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(ms.generalBadgeLabel) && (
            <span
              {...makeEdProps('mixedSet', 'generalBadgeLabel')}
              style={secStyle('kicker', {
                padding: '2.5px 9px',
                borderRadius: '6px',
                background: isDarkBox ? 'rgba(255,255,255,0.18)' : genAnchorBg,
                color: '#FFFFFF',
                fontSize: '11.5px',
                fontWeight: 900,
              })}
            >
              {ms.generalBadgeLabel}
            </span>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
            {isMeaningfulPopValue(genBaseStr) && (
              <s
                style={{
                  fontFamily: numberFontFamily,
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: mutedCol,
                  whiteSpace: 'nowrap',
                }}
              >
                기준 합산 {genBaseStr}만원
              </s>
            )}
            {isMeaningfulPopValue(ms.generalSaveBadge) && (
              <span
                {...makeEdProps('mixedSet', 'generalSaveBadge')}
                style={{
                  padding: '2px 7px',
                  borderRadius: '5px',
                  background: isDarkBox ? 'rgba(254,240,138,0.20)' : '#FFF1F2',
                  color: isDarkBox ? '#FEF08A' : '#E11D48',
                  fontSize: '10.5px',
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                }}
              >
                {ms.generalSaveBadge}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(ms.generalPriceLabel) && (
            <span
              {...makeEdProps('mixedSet', 'generalPriceLabel')}
              style={secStyle('priceLabel', {
                fontSize: '13.5px',
                fontWeight: 800,
                color: isDarkBox ? 'rgba(255,255,255,0.88)' : inkColor,
                whiteSpace: 'nowrap',
              })}
            >
              {ms.generalPriceLabel}
            </span>
          )}

          {hasGenPrice && (
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '3px', marginLeft: 'auto' }}>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                {...makeEdProps('mixedSet', 'generalFinalTotalMan')}
                style={secStyle('finalPrice', {
                  fontFamily: numberFontFamily,
                  fontSize: `${genHeroPx}px`,
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: '-0.048em',
                  color: isDarkBox ? '#FFFFFF' : genFocalCol,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                })}
              >
                {rawGenFinalStr}
              </span>
              {!genHasUnit && (
                <span style={{ fontSize: isWide ? '19px' : '22px', fontWeight: 900, color: isDarkBox ? '#FFFFFF' : inkColor }}>
                  만원
                </span>
              )}
            </div>
          )}
        </div>

        {isMeaningfulPopValue(ms.generalBenefitDesc) && (
          <div
            {...makeEdProps('mixedSet', 'generalBenefitDesc')}
            style={secStyle('benefit', {
              fontSize: '11px',
              fontWeight: 700,
              color: isDarkBox ? 'rgba(255,255,255,0.80)' : subColor,
              lineHeight: 1.25,
              wordBreak: 'keep-all',
            })}
          >
            {ms.generalBenefitDesc}
          </div>
        )}
      </div>
    );

    // ② 구독구매 열 블록 (원래 월 금액 + 월 체감가 + 약정 총 체감액 명확 표기)
    const subColNode = (
      <div
        style={{
          paddingLeft: isWide ? '4px' : '6px',
          paddingRight: isWide && showGrandTotal ? '14px' : 0,
          borderRight: isWide && showGrandTotal ? dividerCss : 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '4px',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(ms.subBadgeLabel) && (
            <span
              {...makeEdProps('mixedSet', 'subBadgeLabel')}
              style={secStyle('kicker', {
                padding: '2.5px 9px',
                borderRadius: '6px',
                background: modeStyle === 'gold_gala' ? theme.gold : subAnchorBg,
                color: modeStyle === 'gold_gala' ? '#0F172A' : '#FFFFFF',
                fontSize: '11.5px',
                fontWeight: 900,
              })}
            >
              {ms.subBadgeLabel}
            </span>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
            {isMeaningfulPopValue(subBaseStr) ? (
              <>
                <s
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '13.5px',
                    fontWeight: 800,
                    color: mutedCol,
                    whiteSpace: 'nowrap',
                  }}
                >
                  월 구독료 {subBaseStr}원
                </s>
                {subMonthlyDiffWon > 0 && (
                  <span
                    style={{
                      padding: '2px 6.5px',
                      borderRadius: '5px',
                      background: isDarkBox ? 'rgba(56,189,248,0.22)' : '#EFF6FF',
                      color: isDarkBox ? '#7DD3FC' : '#1D4ED8',
                      fontSize: '10.5px',
                      fontWeight: 900,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    월 -{subMonthlyDiffWon.toLocaleString('ko-KR')}원
                  </span>
                )}
              </>
            ) : hasSubData ? (
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: mutedCol,
                  whiteSpace: 'nowrap',
                }}
              >
                {dispPeriodLabel} 약정 기준
              </span>
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(ms.subPriceLabel) && (
            <span
              {...makeEdProps('mixedSet', 'subPriceLabel')}
              style={secStyle('priceLabel', {
                fontSize: '13.5px',
                fontWeight: 800,
                color: isDarkBox ? 'rgba(255,255,255,0.90)' : inkColor,
                whiteSpace: 'nowrap',
              })}
            >
              {hasValidSubBase ? ms.subPriceLabel : `${dispPeriodLabel} 월 구독료`}
            </span>
          )}

          {hasSubData && isMeaningfulPopValue(subFinalStr) && (
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '3px', marginLeft: 'auto' }}>
              <span style={{ fontSize: isWide ? '18px' : '21px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor }}>
                월
              </span>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                style={secStyle('finalPrice', {
                  fontFamily: numberFontFamily,
                  fontSize: `${subHeroPx}px`,
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: '-0.048em',
                  color: isDarkBox ? '#FFE600' : subFocalCol,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                })}
              >
                {subFinalStr}
              </span>
              <span style={{ fontSize: isWide ? '18px' : '20px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor }}>
                원
              </span>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            flexWrap: 'wrap',
            fontSize: '11px',
            fontWeight: 800,
            color: isDarkBox ? 'rgba(255,255,255,0.84)' : subColor,
            lineHeight: 1.25,
          }}
        >
          {isMeaningfulPopValue(subTermManStr) && (
            <span style={{ fontFamily: numberFontFamily, color: isDarkBox ? '#FDE047' : inkColor }}>
              {dispPeriodLabel} 체감 총액 {subBaseTermManStr ? <s style={{ opacity: 0.65, marginRight: '4px' }}>{subBaseTermManStr}</s> : null}
              <b>{subTermManStr}</b>
            </span>
          )}
          {isMeaningfulPopValue(ms.subBenefitDesc) && (
            <span
              {...makeEdProps('mixedSet', 'subBenefitDesc')}
              style={secStyle('benefit', {
                wordBreak: 'keep-all',
              })}
            >
              {ms.subBenefitDesc}
            </span>
          )}
        </div>
      </div>
    );

    // ③ (=) 최종 통합 실구매 총액 클라이맥스 블록 ("최종적으로 얼마에 사는 거다")
    const grandTotalClimaxNode = showGrandTotal ? (
      isWide ? (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '15px',
            background: isDarkBox
              ? 'linear-gradient(135deg, rgba(250,204,21,0.18) 0%, rgba(255,255,255,0.08) 100%)'
              : mixHexColors(genAnchorBg, '#FFFFFF', 0.91),
            border: isDarkBox
              ? `1.5px solid ${modeStyle === 'gold_gala' ? theme.gold : 'rgba(250,204,21,0.55)'}`
              : `2px solid ${genAnchorBg}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '4px',
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
            <span
              {...makeEdProps('mixedSet', 'grandTotalBadgeLabel')}
              style={{
                padding: '2.5px 8px',
                borderRadius: '6px',
                background: isDarkBox ? '#FFE600' : genAnchorBg,
                color: isDarkBox ? '#0F172A' : '#FFFFFF',
                fontSize: '11px',
                fontWeight: 900,
              }}
            >
              = {ms.grandTotalBadgeLabel || '최종 통합 구매가'}
            </span>
            {isMeaningfulPopValue(combinedSaveManStr) && (
              <span
                style={{
                  fontFamily: numberFontFamily,
                  fontSize: '11px',
                  fontWeight: 900,
                  color: isDarkBox ? '#FFE600' : '#E11D48',
                  whiteSpace: 'nowrap',
                }}
              >
                총 -{combinedSaveManStr}만원 혜택
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
            <span
              {...makeEdProps('mixedSet', 'grandTotalLabel')}
              style={{
                fontSize: '12px',
                fontWeight: 900,
                color: isDarkBox ? '#FFFFFF' : inkColor,
                wordBreak: 'keep-all',
                lineHeight: 1.2,
                minWidth: 0,
              }}
            >
              {ms.grandTotalLabel || '최종 통합 실구매 총액'}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px', marginLeft: 'auto', flexShrink: 0, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: '16.5px', fontWeight: 900, color: isDarkBox ? '#FFE600' : genFocalCol, whiteSpace: 'nowrap' }}>
                총
              </span>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                style={secStyle('finalPrice', {
                  fontFamily: numberFontFamily,
                  fontSize: `${grandHeroPx}px`,
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: '-0.05em',
                  color: isDarkBox ? '#FFE600' : genFocalCol,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                })}
              >
                {combinedFinalManStr}
              </span>
              <span style={{ fontSize: '17px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor, whiteSpace: 'nowrap' }}>
                만원
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: '10.5px',
              fontWeight: 800,
              color: isDarkBox ? 'rgba(255,255,255,0.82)' : subColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              flexWrap: 'wrap',
            }}
          >
            {isMeaningfulPopValue(formulaLine) && <span>{formulaLine}</span>}
            {effCombinedFinalWon > 0 && (
              <span style={{ fontFamily: numberFontFamily, opacity: 0.9 }}>
                ({effCombinedFinalWon.toLocaleString('ko-KR')}원)
              </span>
            )}
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: '12px',
            padding: '11px 16px',
            borderRadius: '15px',
            background: isDarkBox
              ? 'linear-gradient(90deg, rgba(250,204,21,0.18) 0%, rgba(255,255,255,0.09) 100%)'
              : mixHexColors(genAnchorBg, '#FFFFFF', 0.91),
            border: isDarkBox
              ? `1.5px solid ${modeStyle === 'gold_gala' ? theme.gold : 'rgba(250,204,21,0.55)'}`
              : `2px solid ${genAnchorBg}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('mixedSet', 'grandTotalBadgeLabel')}
                style={{
                  padding: '2.5px 9px',
                  borderRadius: '6px',
                  background: isDarkBox ? '#FFE600' : genAnchorBg,
                  color: isDarkBox ? '#0F172A' : '#FFFFFF',
                  fontSize: '11.5px',
                  fontWeight: 900,
                }}
              >
                = {ms.grandTotalBadgeLabel || '최종 통합 구매가'}
              </span>
              <span
                {...makeEdProps('mixedSet', 'grandTotalLabel')}
                style={{
                  fontSize: '14.5px',
                  fontWeight: 900,
                  color: isDarkBox ? '#FFFFFF' : inkColor,
                  wordBreak: 'keep-all',
                }}
              >
                {ms.grandTotalLabel || '일반 + 구독 최종 통합 실구매 총액'}
              </span>
            </div>

            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 800,
                color: isDarkBox ? 'rgba(255,255,255,0.86)' : subColor,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              {isMeaningfulPopValue(formulaLine) && <span>{formulaLine}</span>}
              {isMeaningfulPopValue(combinedSaveManStr) && (
                <span
                  style={{
                    fontFamily: numberFontFamily,
                    color: isDarkBox ? '#FFE600' : '#E11D48',
                    fontWeight: 900,
                  }}
                >
                  (기준 총합 {combinedBaseManStr}만원 대비 총 -{combinedSaveManStr}만원 혜택)
                </span>
              )}
            </div>
          </div>

          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '3px' }}>
              <span style={{ fontSize: '20px', fontWeight: 900, color: isDarkBox ? '#FFE600' : genFocalCol }}>
                총
              </span>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                style={secStyle('finalPrice', {
                  fontFamily: numberFontFamily,
                  fontSize: `${grandHeroPx}px`,
                  fontWeight: 900,
                  lineHeight: 0.88,
                  letterSpacing: '-0.05em',
                  color: isDarkBox ? '#FFE600' : genFocalCol,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                })}
              >
                {combinedFinalManStr}
              </span>
              <span style={{ fontSize: '21px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor }}>
                만원
              </span>
            </div>
            {effCombinedFinalWon > 0 && (
              <div
                style={{
                  fontFamily: numberFontFamily,
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: isDarkBox ? 'rgba(255,255,255,0.78)' : subColor,
                  marginTop: '2px',
                }}
              >
                실구매 총액 {effCombinedFinalWon.toLocaleString('ko-KR')}원
              </div>
            )}
          </div>
        </div>
      )
    ) : null;

    return (
      <div
        style={{
          position: 'relative',
          borderRadius: '20px',
          background: vaultBg,
          border: vaultBorder,
          color: isDarkBox ? '#FFFFFF' : inkColor,
          padding: isWide ? '12px 20px' : '14px 22px',
          flexShrink: 0,
          boxShadow: isDarkBox ? '0 14px 30px rgba(15,23,42,0.20)' : 'none',
        }}
      >
        {modeStyle === 'light_ticket' && renderTicketNotches(genAnchorBg)}

        {isWide && showGrandTotal ? (
          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1.18fr',
              gap: '16px',
              alignItems: 'stretch',
            }}
          >
            {generalColNode}
            {subColNode}
            {grandTotalClimaxNode}
          </div>
        ) : (
          <>
            <div
              style={{
                position: 'relative',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '22px',
                alignItems: 'end',
              }}
            >
              {generalColNode}
              {subColNode}

              {/* 중앙 '+' 혼합 세트 결합 커넥터 */}
              {hasGenPrice && hasSubData && (
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: modeStyle === 'gold_gala' ? theme.gold : subAnchorBg,
                    color: modeStyle === 'gold_gala' ? '#0F172A' : '#FFFFFF',
                    border: `3px solid ${isDarkBox ? '#0F172A' : theme.bg}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: numberFontFamily,
                    fontSize: '18px',
                    fontWeight: 900,
                    boxShadow: '0 6px 14px rgba(0,0,0,0.24)',
                  }}
                >
                  +
                </div>
              )}
            </div>
            {grandTotalClimaxNode}
          </>
        )}
      </div>
    );
  };

  const renderSynergyAndCondStrip = (darkStrip = false) => {
    const hasSyn = isMeaningfulPopValue(ms.synergyBannerText);
    const hasCond = isMeaningfulPopValue(ms.condNote);
    if (!hasSyn && !hasCond) return null;
    return (
      <div
        style={{
          flexShrink: 0,
          padding: '7px 14px',
          borderRadius: '12px',
          background: darkStrip ? 'rgba(255,255,255,0.09)' : theme.surfaceTint,
          border: `1.5px solid ${darkStrip ? 'rgba(255,255,255,0.16)' : lineColor}`,
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        {hasSyn && (
          <div
            {...makeEdProps('mixedSet', 'synergyBannerText')}
            style={secStyle('benefit', {
              fontSize: '12.5px',
              fontWeight: 900,
              color: darkStrip ? '#FFE600' : genFocalCol,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {ms.synergyBannerText}
          </div>
        )}
        {hasCond && (
          <div
            {...makeEdProps('mixedSet', 'condNote')}
            style={secStyle('footer', {
              fontSize: '10.5px',
              fontWeight: 700,
              color: darkStrip ? 'rgba(255,255,255,0.75)' : subColor,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {ms.condNote}
          </div>
        )}
      </div>
    );
  };

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 B] 빅카피 혼합 매거진 — 노박스 오픈 쇼룸 & 3단 에디토리얼 결합 프라이스 락업
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const bigHeadPx = calcHeadlineFontPx(
      ms.title || (thumbnailMode ? '대형가전 구매 + 케어가전 구독 다 합쳐도' : ''),
      isWide ? 46 : 51,
      26
    );
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead(isMeaningfulPopValue(ms.kicker) ? '스마트 혼합패키지 에디션' : '', { noBorder: true })}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '6px 46px 12px' : '10px 46px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            overflow: 'hidden',
          }}
        >
          <div>
            {isMeaningfulPopValue(ms.kicker) && (
              <div
                {...makeEdProps('mixedSet', 'kicker')}
                style={secStyle('kicker', {
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: subFocalCol,
                  marginBottom: '5px',
                })}
              >
                ● {ms.kicker}
              </div>
            )}
            {(isMeaningfulPopValue(ms.title) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('mixedSet', 'title')}
                style={secStyle('headline', {
                  fontSize: `${bigHeadPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.046em',
                  color: titleColor,
                  wordBreak: 'keep-all',
                  textWrap: 'balance' as any,
                })}
              >
                {ms.title || (thumbnailMode ? '대형가전 구매 + 케어가전 구독 다 합쳐도' : '')}
              </h1>
            )}
            {isMeaningfulPopValue(ms.subLead) && (
              <p
                {...makeEdProps('mixedSet', 'subLead')}
                style={secStyle('subhead', {
                  marginTop: '5px',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  color: subColor,
                  wordBreak: 'keep-all',
                  textWrap: 'balance' as any,
                })}
              >
                {ms.subLead}
              </p>
            )}
          </div>

          {renderUnifiedInteractiveStage({ darkStage: isDark, frameless: true })}
          {renderUnifiedRosterChips(isDark)}

          {/* 오픈 타이포그래피 3단 에디토리얼 프라이스 데크 (일반 최종가 + 구독 월금액/체감가 = 최종 통합 실구매가) */}
          {(hasGenPrice || hasSubData) && (
            <div
              style={{
                borderTop: `3px solid ${titleColor}`,
                paddingTop: '11px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {isMeaningfulPopValue(ms.generalPriceLabel) && (
                      <span
                        {...makeEdProps('mixedSet', 'generalPriceLabel')}
                        style={secStyle('priceLabel', { fontSize: '13.5px', fontWeight: 900, color: inkColor })}
                      >
                        {ms.generalPriceLabel}
                      </span>
                    )}
                    {isMeaningfulPopValue(genBaseStr) && (
                      <s style={{ fontFamily: numberFontFamily, fontSize: '13px', fontWeight: 800, color: subColor }}>
                        기준 합산 {genBaseStr}만원
                      </s>
                    )}
                  </div>
                  {hasGenPrice && (
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '2px' }}>
                      <span
                        data-pop-role="hero-price"
                        data-pop-sized="1"
                        {...makeEdProps('mixedSet', 'generalFinalTotalMan')}
                        style={secStyle('finalPrice', {
                          fontFamily: numberFontFamily,
                          fontSize: `${genHeroPx}px`,
                          fontWeight: 900,
                          lineHeight: 0.88,
                          letterSpacing: '-0.05em',
                          color: genFocalCol,
                        })}
                      >
                        {rawGenFinalStr}
                      </span>
                      {!genHasUnit && <span style={{ fontSize: '22px', fontWeight: 900, color: titleColor }}>만원</span>}
                    </div>
                  )}
                  {isMeaningfulPopValue(ms.generalBenefitDesc) && (
                    <div
                      {...makeEdProps('mixedSet', 'generalBenefitDesc')}
                      style={secStyle('benefit', { fontSize: '11px', fontWeight: 700, color: subColor, marginTop: '3px', wordBreak: 'keep-all' })}
                    >
                      {ms.generalBenefitDesc}
                    </div>
                  )}
                </div>

                {hasGenPrice && hasSubData ? (
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: subAnchorBg,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: numberFontFamily,
                      fontSize: '20px',
                      fontWeight: 900,
                    }}
                  >
                    +
                  </div>
                ) : (
                  <div />
                )}

                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                    {isMeaningfulPopValue(subBaseStr) && (
                      <s style={{ fontFamily: numberFontFamily, fontSize: '13px', fontWeight: 800, color: subColor }}>
                        월 구독료 {subBaseStr}원
                      </s>
                    )}
                    {isMeaningfulPopValue(ms.subPriceLabel) && (
                      <span
                        {...makeEdProps('mixedSet', 'subPriceLabel')}
                        style={secStyle('priceLabel', { fontSize: '13.5px', fontWeight: 900, color: inkColor })}
                      >
                        {hasValidSubBase ? ms.subPriceLabel : `${dispPeriodLabel} 월 구독료`}
                      </span>
                    )}
                  </div>
                  {hasSubData && isMeaningfulPopValue(subFinalStr) && (
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px', marginTop: '2px' }}>
                      <span style={{ fontSize: '21px', fontWeight: 900, color: titleColor }}>월</span>
                      <span
                        data-pop-role="hero-price"
                        data-pop-sized="1"
                        style={secStyle('finalPrice', {
                          fontFamily: numberFontFamily,
                          fontSize: `${subHeroPx}px`,
                          fontWeight: 900,
                          lineHeight: 0.88,
                          letterSpacing: '-0.05em',
                          color: subFocalCol,
                        })}
                      >
                        {subFinalStr}
                      </span>
                      <span style={{ fontSize: '20px', fontWeight: 900, color: titleColor }}>원</span>
                    </div>
                  )}
                  <div style={{ fontSize: '11px', fontWeight: 800, color: subColor, marginTop: '3px', wordBreak: 'keep-all' }}>
                    {isMeaningfulPopValue(subTermManStr) && (
                      <span style={{ fontFamily: numberFontFamily, color: inkColor, marginRight: '6px' }}>
                        ({dispPeriodLabel} 체감 총 {subTermManStr})
                      </span>
                    )}
                    {ms.subBenefitDesc}
                  </div>
                </div>
              </div>

              {showGrandTotal && (
                <div
                  style={{
                    borderTop: `1.5px solid ${lineColor}`,
                    paddingTop: '9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <span
                        {...makeEdProps('mixedSet', 'grandTotalBadgeLabel')}
                        style={{
                          padding: '2.5px 9px',
                          borderRadius: '6px',
                          background: genAnchorBg,
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 900,
                        }}
                      >
                        = {ms.grandTotalBadgeLabel || '최종 통합 구매가'}
                      </span>
                      <span
                        {...makeEdProps('mixedSet', 'grandTotalLabel')}
                        style={{ fontSize: '14.5px', fontWeight: 900, color: titleColor }}
                      >
                        {ms.grandTotalLabel || '일반 + 구독 최종 통합 실구매 총액'}
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', fontWeight: 800, color: subColor, marginTop: '2px' }}>
                      {formulaLine}
                      {isMeaningfulPopValue(combinedSaveManStr) && (
                        <span style={{ color: genFocalCol, fontWeight: 900, marginLeft: '6px' }}>
                          (기준 총합 {combinedBaseManStr}만원 대비 총 -{combinedSaveManStr}만원 혜택)
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexShrink: 0 }}>
                    <span style={{ fontSize: '20px', fontWeight: 900, color: titleColor }}>총</span>
                    <span
                      data-pop-role="hero-price"
                      data-pop-sized="1"
                      style={secStyle('finalPrice', {
                        fontFamily: numberFontFamily,
                        fontSize: `${grandHeroPx}px`,
                        fontWeight: 900,
                        lineHeight: 0.88,
                        letterSpacing: '-0.05em',
                        color: genFocalCol,
                        fontVariantNumeric: 'tabular-nums',
                      })}
                    >
                      {combinedFinalManStr}
                    </span>
                    <span style={{ fontSize: '21px', fontWeight: 900, color: titleColor }}>만원</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {renderSynergyAndCondStrip(isDark)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 C] 건축 벤토 혼합 룩북 — 품목별 [일반/구독] 벤토 타일 & 3단 절취 인보이스 티켓
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const bentoItems: MixedSetStageItem[] =
      meaningfulItems.length > 0
        ? meaningfulItems.slice(0, 6)
        : thumbnailMode
        ? [
            {
              id: 'b1',
              purchaseType: 'general',
              cat: '75형 QLED TV',
              model: 'KQ75QD70',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.2,
              by: 0.9,
              scale: 1,
              baseW: 0.3,
              flip: false,
              z: 1,
              basePriceMan: '289',
              finalPriceMan: '239',
              subPeriod: 60,
              monthlyFee: 0,
            },
            {
              id: 'b2',
              purchaseType: 'general',
              cat: '비스포크 4도어 냉장고',
              model: 'RF85C9001',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.5,
              by: 0.9,
              scale: 1,
              baseW: 0.22,
              flip: false,
              z: 2,
              basePriceMan: '279',
              finalPriceMan: '235',
              subPeriod: 60,
              monthlyFee: 0,
            },
            {
              id: 'b3',
              purchaseType: 'sub',
              cat: '비스포크 AI 콤보',
              model: 'WD25DB8995',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.7,
              by: 0.9,
              scale: 1,
              baseW: 0.2,
              flip: false,
              z: 3,
              basePriceMan: '',
              finalPriceMan: '',
              subPeriod: 60,
              monthlyFee: 64900,
            },
            {
              id: 'b4',
              purchaseType: 'sub',
              cat: '비스포크 얼음정수기',
              model: 'RWP71411',
              brand: '',
              specs: '',
              customImg: '',
              cx: 0.85,
              by: 0.9,
              scale: 1,
              baseW: 0.16,
              flip: false,
              z: 4,
              basePriceMan: '',
              finalPriceMan: '',
              subPeriod: 60,
              monthlyFee: 29900,
            },
          ]
        : [];

    const cols = isWide
      ? Math.min(4, Math.max(2, bentoItems.length))
      : bentoItems.length <= 2
      ? 2
      : bentoItems.length === 3
      ? 3
      : bentoItems.length === 4
      ? 2
      : 3;

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead(isMeaningfulPopValue(ms.kicker) ? '품목별 맞춤 혼합세트' : '')}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '8px 44px 12px' : '14px 44px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            overflow: 'hidden',
          }}
        >
          {renderTopHeaderBlock(isDark, false)}

          {bentoItems.length === 0 ? (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                borderRadius: '20px',
                border: `1.5px dashed ${lineColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={isDark}
                accentColor={subAnchorBg}
              />
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gap: '10px',
                overflow: 'hidden',
              }}
            >
              {bentoItems.map((it, idx) => {
                const role = formatItemRoleBadge(it);
                const isSub = it.purchaseType === 'sub';
                const effItemFinal = isMeaningfulPopValue(it.finalPriceMan)
                  ? formatManwonDisplay(it.finalPriceMan)
                  : isMeaningfulPopValue(it.basePriceMan)
                  ? formatManwonDisplay(it.basePriceMan)
                  : '';
                const hasItemBaseStrike =
                  !isSub && isValidHigherBasePrice(it.basePriceMan, effItemFinal);
                const itemPriceNote = isSub
                  ? it.isZeroAddon
                    ? '결합 체감 +0원'
                    : it.monthlyFee > 0
                    ? `월 ${it.monthlyFee.toLocaleString('ko-KR')}원`
                    : ''
                  : effItemFinal
                  ? `${effItemFinal}만원`
                  : '';
                return (
                  <div
                    key={it.id || idx}
                    style={{
                      borderRadius: '16px',
                      background: surfaceBg,
                      border: `2px solid ${isSub ? subAnchorBg : lineColor}`,
                      padding: '10px 13px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '5px',
                      minHeight: 0,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span
                        style={{
                          padding: '2.5px 8px',
                          borderRadius: '7px',
                          background: role.bg,
                          color: '#FFFFFF',
                          fontSize: '10.5px',
                          fontWeight: 900,
                        }}
                      >
                        {role.text}
                      </span>
                      {isMeaningfulPopValue(itemPriceNote) && (
                        <span
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '11.5px',
                            fontWeight: 900,
                            color: it.isZeroAddon ? '#059669' : isSub ? subFocalCol : genFocalCol,
                          }}
                        >
                          {hasItemBaseStrike && (
                            <s style={{ color: subColor, fontWeight: 700, marginRight: '4px', fontSize: '10.5px' }}>
                              {formatManwonDisplay(it.basePriceMan)}만
                            </s>
                          )}
                          {itemPriceNote}
                        </span>
                      )}
                    </div>

                    <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {isMeaningfulPopValue(it.customImg) ? (
                        <img
                          data-pop-role="product-img"
                          src={it.customImg}
                          alt={it.cat || it.model}
                          style={{
                            maxHeight: isWide ? '115px' : bentoItems.length >= 4 ? '112px' : '170px',
                            maxWidth: '90%',
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 10px 18px rgba(15,23,42,0.18))',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '66px',
                            height: '66px',
                            borderRadius: '16px',
                            background: theme.surfaceTint,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: numberFontFamily,
                            fontSize: '18px',
                            fontWeight: 900,
                            color: role.bg,
                          }}
                        >
                          0{idx + 1}
                        </div>
                      )}
                    </div>

                    <div>
                      {isMeaningfulPopValue(it.cat) && (
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 900,
                            color: inkColor,
                            wordBreak: 'keep-all',
                            lineHeight: 1.18,
                          }}
                        >
                          {it.cat}
                        </div>
                      )}
                      {isMeaningfulPopValue(it.model) && (
                        <code
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '11px',
                            fontWeight: 800,
                            color: subColor,
                          }}
                        >
                          {it.model}
                        </code>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {renderUnifiedPackageVault({ styleMode: 'light_ticket' })}
          {renderSynergyAndCondStrip(isDark)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 D] 주력 일반 + 구독 스포트라이트 — 본품 일반구매 무대 + 우측 구독/0원결합 스포트라이트
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead(isMeaningfulPopValue(ms.kicker) ? '일반특가 + 무상구독 결합' : '')}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '8px 44px 12px' : '14px 44px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            overflow: 'hidden',
          }}
        >
          {renderTopHeaderBlock(isDark, false)}

          <div
            style={{
              position: 'relative',
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: '58% 42%',
              gap: '14px',
            }}
          >
            {/* 좌측: 주력 일반구매 세트 쇼룸 */}
            <div
              style={{
                borderRadius: '20px',
                background: surfaceBg,
                border: `2px solid ${genAnchorBg}`,
                padding: '12px 15px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {isMeaningfulPopValue(ms.generalBadgeLabel) && (
                <span
                  {...makeEdProps('mixedSet', 'generalBadgeLabel')}
                  style={{
                    alignSelf: 'flex-start',
                    padding: '3.5px 11px',
                    borderRadius: '8px',
                    background: genAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                  }}
                >
                  {ms.generalBadgeLabel}
                </span>
              )}

              <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                {genItems.length > 0 ? (
                  genItems.slice(0, 3).map((it, idx) => (
                    <div
                      key={it.id || idx}
                      style={{
                        flex: 1,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        minWidth: 0,
                      }}
                    >
                      {isMeaningfulPopValue(it.customImg) ? (
                        <>
                          <img
                            data-pop-role="product-img"
                            src={it.customImg}
                            alt={it.cat || it.model}
                            style={{
                              maxHeight: isWide ? '148px' : '215px',
                              maxWidth: '94%',
                              objectFit: 'contain',
                              filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.18))',
                            }}
                          />
                          {isMeaningfulPopValue(it.cat) && (
                            <span style={{ fontSize: '12px', fontWeight: 900, color: inkColor, textAlign: 'center', wordBreak: 'keep-all' }}>
                              {it.cat}
                            </span>
                          )}
                        </>
                      ) : (
                        <div
                          style={{
                            padding: '14px 12px',
                            borderRadius: '15px',
                            background: theme.surfaceTint,
                            border: `1.5px solid ${lineColor}`,
                            textAlign: 'center',
                            width: '94%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <div style={{ fontSize: '13.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}>
                            {it.cat || it.model}
                          </div>
                          {isMeaningfulPopValue(it.model) && isMeaningfulPopValue(it.cat) && (
                            <code style={{ fontFamily: numberFontFamily, fontSize: '11px', fontWeight: 800, color: subColor }}>
                              {it.model}
                            </code>
                          )}
                          {(isMeaningfulPopValue(it.finalPriceMan) || isMeaningfulPopValue(it.basePriceMan)) && (
                            <div style={{ fontFamily: numberFontFamily, fontSize: '12px', fontWeight: 900, color: genFocalCol }}>
                              {isValidHigherBasePrice(it.basePriceMan, it.finalPriceMan) && (
                                <s style={{ color: subColor, fontWeight: 700, marginRight: '4px', fontSize: '11px' }}>
                                  {formatManwonDisplay(it.basePriceMan)}만
                                </s>
                              )}
                              {formatManwonDisplay(isMeaningfulPopValue(it.finalPriceMan) ? it.finalPriceMan : it.basePriceMan)}만원
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <EmptyProductStagePrompt
                    interactive={interactive}
                    thumbnailMode={thumbnailMode}
                    dark={isDarkHexColor(surfaceBg)}
                    accentColor={genAnchorBg}
                  />
                )}
              </div>
            </div>

            {/* 우측: 구독 · +0원 결합 스포트라이트 존 */}
            <div
              style={{
                borderRadius: '20px',
                background: `linear-gradient(165deg, ${mixHexColors(subAnchorBg, surfaceBg, 0.88)} 0%, ${surfaceBg} 100%)`,
                border: `2.5px solid ${subAnchorBg}`,
                padding: '12px 15px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {isMeaningfulPopValue(ms.subBadgeLabel) && (
                <span
                  {...makeEdProps('mixedSet', 'subBadgeLabel')}
                  style={{
                    padding: '3.5px 12px',
                    borderRadius: '99px',
                    background: subAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  ★ {ms.subBadgeLabel}
                </span>
              )}

              <div
                style={{
                  flex: 1,
                  width: '100%',
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                }}
              >
                {subItems.length > 0 ? (
                  subItems.slice(0, 2).map((it, idx) => (
                    <div
                      key={it.id || idx}
                      style={{
                        width: '100%',
                        padding: isWide ? '5px 10px' : '7px 10px',
                        borderRadius: '15px',
                        background: 'rgba(255,255,255,0.80)',
                        border: `1.5px solid ${it.isZeroAddon ? '#059669' : 'rgba(30,64,175,0.22)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '3px',
                      }}
                    >
                      {isMeaningfulPopValue(it.customImg) && (
                        <img
                          data-pop-role="product-img"
                          src={it.customImg}
                          alt={it.cat || it.model}
                          style={{
                            maxHeight: subItems.length > 1 ? (isWide ? '56px' : '82px') : (isWide ? '110px' : '155px'),
                            maxWidth: '86%',
                            objectFit: 'contain',
                          }}
                        />
                      )}
                      <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#0F172A', textAlign: 'center', wordBreak: 'keep-all' }}>
                        {it.cat || it.model}
                      </div>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '99px',
                          background: it.isZeroAddon ? '#059669' : subAnchorBg,
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: 900,
                        }}
                      >
                        {it.isZeroAddon
                          ? '동시 결합 체감 +0원'
                          : it.monthlyFee > 0
                          ? `${it.subPeriod}개월 · 월 ${it.monthlyFee.toLocaleString('ko-KR')}원`
                          : `${it.subPeriod}개월 무상케어 구독`}
                      </span>
                    </div>
                  ))
                ) : (
                  <EmptyProductStagePrompt
                    interactive={interactive}
                    thumbnailMode={thumbnailMode}
                    dark={false}
                    accentColor={subAnchorBg}
                  />
                )}
              </div>
            </div>
          </div>

          {renderUnifiedPackageVault({ styleMode: 'dark_vault' })}
          {renderSynergyAndCondStrip(isDark)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 E] 다크 시어터 VIP 갈라 — 로얄 더블아치 다크 쇼룸 & 골드 3단 통합 결제 볼트
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'E') {
    const darkBg = '#0F141F';
    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: `radial-gradient(circle at 50% 24%, ${mixHexColors(theme.gold, '#1E293B', 0.72)} 0%, ${darkBg} 68%)`,
          color: '#F8FAFC',
        }}
      >
        {renderMasthead('', { darkBg: true, rightColor: theme.gold })}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '8px 44px 12px' : '14px 44px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            overflow: 'hidden',
          }}
        >
          {renderTopHeaderBlock(true, true)}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              borderRadius: '26px 26px 18px 18px',
              border: `2px solid ${theme.gold}`,
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            {renderUnifiedInteractiveStage({ darkStage: true, frameless: true })}
          </div>

          {renderUnifiedRosterChips(true)}
          {renderUnifiedPackageVault({ styleMode: 'gold_gala' })}
          {renderSynergyAndCondStrip(true)}
        </div>
        {renderFooter('상담 문의', true)}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 F] 2단 패키지 큐레이션 보드 — [구성 1 일반구매군] + [구성 2 구독결합군] 상하 선반형
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'F') {
    const renderTierShelf = (
      tierItems: MixedSetStageItem[],
      isSubShelf: boolean,
      badgeText: string,
      badgeField: 'generalBadgeLabel' | 'subBadgeLabel'
    ) => {
      const shelfColor = isSubShelf ? subAnchorBg : genAnchorBg;
      return (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            borderRadius: '18px',
            background: surfaceBg,
            border: `2px solid ${isSubShelf ? subAnchorBg : lineColor}`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              background: shelfColor,
              color: '#FFFFFF',
              padding: '6.5px 15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            {isMeaningfulPopValue(badgeText) && (
              <span {...makeEdProps('mixedSet', badgeField)} style={{ fontSize: '13px', fontWeight: 900 }}>
                {badgeText}
              </span>
            )}
            {tierItems.length > 0 && (
              <span style={{ fontSize: '11px', fontWeight: 800, opacity: 0.92 }}>
                {tierItems.length}품목 구성
              </span>
            )}
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: tierItems.length > 0 ? 'space-around' : 'center',
              gap: '10px',
            }}
          >
            {tierItems.length === 0 ? (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={isDarkHexColor(surfaceBg)}
                accentColor={shelfColor}
              />
            ) : (
              tierItems.slice(0, 3).map((it, idx) => {
                const effItemSale = isMeaningfulPopValue(it.finalPriceMan)
                  ? formatManwonDisplay(it.finalPriceMan)
                  : isMeaningfulPopValue(it.basePriceMan)
                  ? formatManwonDisplay(it.basePriceMan)
                  : '';
                const hasStrike = !isSubShelf && isValidHigherBasePrice(it.basePriceMan, effItemSale);
                const subTag = isSubShelf
                  ? it.isZeroAddon
                    ? '결합 체감 +0원'
                    : it.monthlyFee > 0
                    ? `${it.subPeriod}개월 · 월 ${it.monthlyFee.toLocaleString('ko-KR')}원`
                    : `${it.subPeriod}개월 구독`
                  : effItemSale
                  ? `${effItemSale}만원`
                  : '';
                return (
                  <div
                    key={it.id || idx}
                    style={{
                      flex: 1,
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      minWidth: 0,
                    }}
                  >
                    {isMeaningfulPopValue(it.customImg) && (
                      <img
                        data-pop-role="product-img"
                        src={it.customImg}
                        alt={it.cat || it.model}
                        style={{
                          maxHeight: isWide ? '80px' : '108px',
                          maxWidth: '45%',
                          objectFit: 'contain',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      {isMeaningfulPopValue(it.cat) && (
                        <div style={{ fontSize: '13.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}>
                          {it.cat}
                        </div>
                      )}
                      {isMeaningfulPopValue(it.model) && (
                        <code style={{ fontFamily: numberFontFamily, fontSize: '11px', fontWeight: 800, color: subColor }}>
                          {it.model}
                        </code>
                      )}
                      {isMeaningfulPopValue(subTag) && (
                        <span
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '11.5px',
                            fontWeight: 900,
                            color: it.isZeroAddon ? '#059669' : isSubShelf ? subFocalCol : genFocalCol,
                          }}
                        >
                          {hasStrike && (
                            <s style={{ color: subColor, fontWeight: 700, marginRight: '4px', fontSize: '10.5px' }}>
                              {formatManwonDisplay(it.basePriceMan)}만
                            </s>
                          )}
                          {subTag}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    };

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead(isMeaningfulPopValue(ms.kicker) ? '일반 + 구독 패키지 구성' : '')}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '8px 44px 12px' : '14px 44px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
            overflow: 'hidden',
          }}
        >
          {renderTopHeaderBlock(isDark, false)}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: isWide ? '1fr 1fr' : '1fr',
              gridTemplateRows: isWide ? '1fr' : '1fr 1fr',
              gap: '9px',
            }}
          >
            {renderTierShelf(genItems, false, ms.generalBadgeLabel, 'generalBadgeLabel')}
            {renderTierShelf(subItems, true, ms.subBadgeLabel, 'subBadgeLabel')}
          </div>

          {renderUnifiedPackageVault({ styleMode: 'dark_vault' })}
          {renderSynergyAndCondStrip(isDark)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 A · 기본 대표] 파노라마 혼합 쇼룸 — 통합 무대 & 3단 원패키지 결합 결제 볼트
     ═════════════════════════════════════════════════════════════════════════ */
  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {ornamentLayer}
      {renderMasthead(isMeaningfulPopValue(ms.kicker) ? '일반 + 구독 통합 혼합세트' : '')}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '8px 44px 12px' : '14px 44px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          overflow: 'hidden',
        }}
      >
        {renderTopHeaderBlock(isDark, false)}
        {renderUnifiedInteractiveStage({ darkStage: isDark })}
        {renderUnifiedRosterChips(isDark)}
        {renderUnifiedPackageVault({ styleMode: 'dark_vault' })}
        {renderSynergyAndCondStrip(isDark)}
      </div>
      {renderFooter()}
    </article>
  );
};

export default StorePopArtboardMixedSet;
