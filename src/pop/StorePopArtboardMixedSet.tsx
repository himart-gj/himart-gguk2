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
import { MixedSetStageItem } from './storePopMixedSetConfig';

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
        paddingBottom: '12px',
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
            width: '164px',
            height: '106px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${genColor} 0%, ${subColor} 100%)`,
            border: '4px solid #1E293B',
            boxShadow: '0 16px 26px rgba(0,0,0,0.22)',
          }}
        />
        <div style={{ width: '48px', height: '6px', background: '#475569', borderRadius: '0 0 4px 4px' }} />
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
            width: '108px',
            height: '192px',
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
            width: '94px',
            height: '184px',
            borderRadius: '12px',
            background: cardBg,
            border: `2.5px solid ${subColor}`,
            boxShadow: '0 18px 28px rgba(0,0,0,0.20)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '12px 0',
          }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', border: `5px solid ${subColor}`, opacity: 0.8 }} />
          <div style={{ width: '74%', height: '4px', background: subColor, borderRadius: '2px' }} />
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', border: `5px solid ${genColor}`, opacity: 0.8 }} />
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
      (it.monthlyFee || 0) > 0
  );
  const genItems = meaningfulItems.filter((it) => it.purchaseType === 'general');
  const subItems = meaningfulItems.filter((it) => it.purchaseType === 'sub');
  const sortedStageItems = [...allItems].sort((a, b) => (a.z || 1) - (b.z || 1));

  // 일반구매 합산 금액 (취소선 역전 방어 isValidHigherBasePrice 준수)
  const rawGenFinalStr = isMeaningfulPopValue(ms.generalFinalTotalMan)
    ? formatManwonDisplay(ms.generalFinalTotalMan)
    : thumbnailMode
    ? '474'
    : '';
  const hasGenPrice = isMeaningfulPopValue(rawGenFinalStr);
  const genHasUnit = /원|만/.test(rawGenFinalStr);
  const hasValidGenBase = isValidHigherBasePrice(ms.generalBaseTotalMan, rawGenFinalStr);
  const genBaseStr = hasValidGenBase ? formatManwonDisplay(ms.generalBaseTotalMan) : '';

  // 구독구매 합산 월 체감가
  const effSubBaseWon = Math.max(0, Math.round(Number(ms.subBaseMonthlyWon) || 0));
  const effSubFinalWon = Math.max(0, Math.round(Number(ms.subFinalMonthlyWon) || 0));
  const hasZeroAddonItem = subItems.some((it) => Boolean(it.isZeroAddon));
  const hasSubData = effSubBaseWon > 0 || effSubFinalWon > 0 || hasZeroAddonItem || thumbnailMode;
  const subFinalStr =
    effSubBaseWon > 0 || effSubFinalWon > 0
      ? effSubFinalWon.toLocaleString('ko-KR')
      : hasZeroAddonItem
      ? '0'
      : thumbnailMode
      ? '67,800'
      : '';
  const hasValidSubBase = effSubBaseWon > 0 && effSubBaseWon > effSubFinalWon;
  const subBaseStr = hasValidSubBase ? effSubBaseWon.toLocaleString('ko-KR') : '';

  // 대비 보장 컬러 토큰 (일반구매 앵커 vs 무상케어 구독 앵커가 어떤 팔레트에서도 명확히 시각 구분되도록 보정)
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
    isWide ? 46 : 49,
    26
  );
  const genHeroPx = calcHeroPriceFontPx(rawGenFinalStr || '474', isWide ? 68 : 78, 34);
  const subHeroPx = calcHeroPriceFontPx(subFinalStr || '67,800', isWide ? 58 : 66, 30);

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
          borderRadius: frameless ? '0px' : '22px',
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
              height: '22px',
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
                    marginBottom: '6px',
                    padding: '3px 9px',
                    borderRadius: '99px',
                    background: role.bg,
                    color: '#FFFFFF',
                    fontSize: '11px',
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
                      maxHeight: isWide ? '210px' : '255px',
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
                      minHeight: '96px',
                      padding: '12px 8px',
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
                          fontSize: '13px',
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
                          fontSize: '11px',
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
              basePriceMan: '',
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
              basePriceMan: '',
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
              monthlyFee: 42900,
            },
          ]
        : [];

    if (sourceList.length === 0) return null;

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '7px',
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
          return (
            <div
              key={it.id || i}
              data-pop-sector="model"
              style={secStyle('model', {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px 4px 5px',
                borderRadius: '99px',
                background: darkMode ? 'rgba(255,255,255,0.09)' : surfaceBg,
                border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.18)' : lineColor}`,
              })}
            >
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: '99px',
                  background: tagBg,
                  color: '#FFFFFF',
                  fontSize: '10.5px',
                  fontWeight: 900,
                }}
              >
                {tagLbl}
              </span>
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 900,
                  color: darkMode ? '#F8FAFC' : inkColor,
                  wordBreak: 'keep-all',
                }}
              >
                {titleTxt}
              </span>
              {isMeaningfulPopValue(it.model) && isMeaningfulPopValue(it.cat) && (
                <code
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '11px',
                    fontWeight: 800,
                    color: darkMode ? '#CBD5E1' : subColor,
                  }}
                >
                  {it.model}
                </code>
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
              marginBottom: '8px',
            }}
          >
            {isMeaningfulPopValue(ms.kicker) && (
              <span
                {...makeEdProps('mixedSet', 'kicker')}
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '4px 13px',
                  borderRadius: '99px',
                  background: darkMode ? theme.gold : genAnchorBg,
                  color: darkMode ? '#0F172A' : '#FFFFFF',
                  fontSize: '13px',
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
                  padding: '4px 11px',
                  borderRadius: '99px',
                  background: subAnchorBg,
                  color: '#FFFFFF',
                  fontSize: '12px',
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
                  padding: '4px 11px',
                  borderRadius: '99px',
                  border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.28)' : lineColor}`,
                  color: tCol,
                  fontSize: '12px',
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
              marginTop: '6px',
              fontSize: isWide ? '14.5px' : '15px',
              fontWeight: 700,
              color: sCol,
              lineHeight: 1.32,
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

  /** 하단 원패키지 통합 혼합결제 볼트 ([일반구매 세트 혜택가] + [구독 결합 월 체감가] 일체형 도크) */
  const renderUnifiedPackageVault = (opts?: {
    styleMode?: 'dark_vault' | 'light_ticket' | 'gold_gala';
  }) => {
    const modeStyle = opts?.styleMode || 'dark_vault';
    const isDarkBox = modeStyle === 'dark_vault' || modeStyle === 'gold_gala';
    if (!hasGenPrice && !hasSubData && !isMeaningfulPopValue(ms.generalPriceLabel) && !isMeaningfulPopValue(ms.subPriceLabel)) {
      return null;
    }

    const vaultBg =
      modeStyle === 'gold_gala'
        ? 'linear-gradient(135deg, #131826 0%, #1F263B 100%)'
        : modeStyle === 'dark_vault'
        ? `linear-gradient(135deg, ${genAnchorBg} 0%, ${mixHexColors(genAnchorBg, '#090D16', 0.45)} 100%)`
        : surfaceBg;
    const vaultBorder =
      modeStyle === 'gold_gala'
        ? `2.5px solid ${theme.gold}`
        : modeStyle === 'light_ticket'
        ? `2.5px solid ${genAnchorBg}`
        : 'none';

    return (
      <div
        style={{
          position: 'relative',
          borderRadius: '22px',
          background: vaultBg,
          border: vaultBorder,
          color: isDarkBox ? '#FFFFFF' : inkColor,
          padding: isWide ? '14px 24px' : '18px 26px',
          flexShrink: 0,
          boxShadow: isDarkBox ? '0 16px 34px rgba(15,23,42,0.20)' : 'none',
        }}
      >
        {modeStyle === 'light_ticket' && renderTicketNotches(genAnchorBg)}

        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '26px',
            alignItems: 'end',
          }}
        >
          {/* 좌측: 일반구매 품목군 결제액 */}
          <div
            style={{
              borderRight: `1.5px dashed ${isDarkBox ? 'rgba(255,255,255,0.22)' : lineColor}`,
              paddingRight: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(ms.generalBadgeLabel) && (
                <span
                  {...makeEdProps('mixedSet', 'generalBadgeLabel')}
                  style={secStyle('kicker', {
                    padding: '3px 10px',
                    borderRadius: '6px',
                    background: isDarkBox ? 'rgba(255,255,255,0.16)' : genAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                  })}
                >
                  {ms.generalBadgeLabel}
                </span>
              )}
              {isMeaningfulPopValue(genBaseStr) && (
                <s
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '14.5px',
                    fontWeight: 800,
                    color: isDarkBox ? 'rgba(255,255,255,0.58)' : '#64748B',
                    whiteSpace: 'nowrap',
                  }}
                >
                  합산 기준가 {genBaseStr}만원
                </s>
              )}
            </div>

            {isMeaningfulPopValue(ms.generalPriceLabel) && (
              <div
                {...makeEdProps('mixedSet', 'generalPriceLabel')}
                style={secStyle('priceLabel', {
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: isDarkBox ? 'rgba(255,255,255,0.85)' : inkColor,
                })}
              >
                {ms.generalPriceLabel}
              </div>
            )}

            {hasGenPrice && (
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px' }}>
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
                    color: isDarkBox ? '#FFFFFF' : genFocalCol,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  })}
                >
                  {rawGenFinalStr}
                </span>
                {!genHasUnit && (
                  <span style={{ fontSize: '24px', fontWeight: 900, color: isDarkBox ? '#FFFFFF' : inkColor }}>
                    만원
                  </span>
                )}
              </div>
            )}

            {isMeaningfulPopValue(ms.generalBenefitDesc) && (
              <div
                {...makeEdProps('mixedSet', 'generalBenefitDesc')}
                style={secStyle('benefit', {
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: isDarkBox ? 'rgba(255,255,255,0.78)' : subColor,
                  lineHeight: 1.28,
                  wordBreak: 'keep-all',
                })}
              >
                {ms.generalBenefitDesc}
              </div>
            )}
          </div>

          {/* 우측: 가전구독 결합 품목군 월 체감가 */}
          <div style={{ paddingLeft: '6px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(ms.subBadgeLabel) && (
                <span
                  {...makeEdProps('mixedSet', 'subBadgeLabel')}
                  style={secStyle('kicker', {
                    padding: '3px 10px',
                    borderRadius: '6px',
                    background: modeStyle === 'gold_gala' ? theme.gold : subAnchorBg,
                    color: modeStyle === 'gold_gala' ? '#0F172A' : '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                  })}
                >
                  {ms.subBadgeLabel}
                </span>
              )}
              {isMeaningfulPopValue(subBaseStr) && (
                <s
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '14px',
                    fontWeight: 800,
                    color: isDarkBox ? 'rgba(255,255,255,0.62)' : '#64748B',
                    whiteSpace: 'nowrap',
                  }}
                >
                  기본 월 {subBaseStr}원
                </s>
              )}
            </div>

            {isMeaningfulPopValue(ms.subPriceLabel) && (
              <div
                {...makeEdProps('mixedSet', 'subPriceLabel')}
                style={secStyle('priceLabel', {
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: isDarkBox ? 'rgba(255,255,255,0.88)' : inkColor,
                })}
              >
                {ms.subPriceLabel}
              </div>
            )}

            {hasSubData && isMeaningfulPopValue(subFinalStr) && (
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px' }}>
                <span style={{ fontSize: '23px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor }}>
                  월
                </span>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  style={secStyle('finalPrice', {
                    fontFamily: numberFontFamily,
                    fontSize: `${subHeroPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.88,
                    letterSpacing: '-0.05em',
                    color: isDarkBox ? '#FFE600' : subFocalCol,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  })}
                >
                  {subFinalStr}
                </span>
                <span style={{ fontSize: '22px', fontWeight: 900, color: isDarkBox ? '#FFE600' : inkColor }}>
                  원
                </span>
              </div>
            )}

            {isMeaningfulPopValue(ms.subBenefitDesc) && (
              <div
                {...makeEdProps('mixedSet', 'subBenefitDesc')}
                style={secStyle('benefit', {
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: isDarkBox ? 'rgba(255,255,255,0.82)' : subColor,
                  lineHeight: 1.28,
                  wordBreak: 'keep-all',
                })}
              >
                {ms.subBenefitDesc}
              </div>
            )}
          </div>

          {/* 중앙 '+' 혼합 세트 결합 커넥터 */}
          {hasGenPrice && hasSubData && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: modeStyle === 'gold_gala' ? theme.gold : subAnchorBg,
                color: modeStyle === 'gold_gala' ? '#0F172A' : '#FFFFFF',
                border: `3px solid ${isDarkBox ? '#0F172A' : theme.bg}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: numberFontFamily,
                fontSize: '20px',
                fontWeight: 900,
                boxShadow: '0 6px 14px rgba(0,0,0,0.24)',
              }}
            >
              +
            </div>
          )}
        </div>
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
          padding: '9px 16px',
          borderRadius: '13px',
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
              fontSize: '13px',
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
              fontSize: '11px',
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
     [시안 B] 빅카피 혼합 매거진 — 노박스 오픈 쇼룸 & 초대형 결합 프라이스 락업
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const bigHeadPx = calcHeadlineFontPx(
      ms.title || (thumbnailMode ? '대형가전 구매 + 케어가전 구독 다 합쳐도' : ''),
      isWide ? 50 : 54,
      28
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
            padding: isWide ? '6px 46px 14px' : '12px 46px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            overflow: 'hidden',
          }}
        >
          <div>
            {isMeaningfulPopValue(ms.kicker) && (
              <div
                {...makeEdProps('mixedSet', 'kicker')}
                style={secStyle('kicker', {
                  fontSize: '14px',
                  fontWeight: 900,
                  color: subFocalCol,
                  marginBottom: '6px',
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
                  marginTop: '6px',
                  fontSize: '15px',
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

          {/* 오픈 타이포그래피 듀얼 프라이스 데크 */}
          {(hasGenPrice || hasSubData) && (
            <div
              style={{
                borderTop: `3px solid ${titleColor}`,
                paddingTop: '14px',
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                alignItems: 'center',
                gap: '16px',
                flexShrink: 0,
              }}
            >
              <div>
                {isMeaningfulPopValue(ms.generalPriceLabel) && (
                  <div
                    {...makeEdProps('mixedSet', 'generalPriceLabel')}
                    style={secStyle('priceLabel', { fontSize: '14px', fontWeight: 900, color: subColor })}
                  >
                    {ms.generalPriceLabel}
                  </div>
                )}
                {hasGenPrice && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '2px' }}>
                    <span
                      data-pop-role="hero-price"
                      data-pop-sized="1"
                      {...makeEdProps('mixedSet', 'generalFinalTotalMan')}
                      style={secStyle('finalPrice', {
                        fontFamily: numberFontFamily,
                        fontSize: `${Math.round(genHeroPx * 1.06)}px`,
                        fontWeight: 900,
                        lineHeight: 0.88,
                        letterSpacing: '-0.05em',
                        color: genFocalCol,
                      })}
                    >
                      {rawGenFinalStr}
                    </span>
                    {!genHasUnit && <span style={{ fontSize: '24px', fontWeight: 900, color: titleColor }}>만원</span>}
                  </div>
                )}
                {isMeaningfulPopValue(ms.generalBenefitDesc) && (
                  <div
                    {...makeEdProps('mixedSet', 'generalBenefitDesc')}
                    style={secStyle('benefit', { fontSize: '11.5px', fontWeight: 700, color: subColor, marginTop: '4px', wordBreak: 'keep-all' })}
                  >
                    {ms.generalBenefitDesc}
                  </div>
                )}
              </div>

              {hasGenPrice && hasSubData ? (
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: subAnchorBg,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: numberFontFamily,
                    fontSize: '24px',
                    fontWeight: 900,
                  }}
                >
                  +
                </div>
              ) : (
                <div />
              )}

              <div style={{ textAlign: 'right' }}>
                {isMeaningfulPopValue(ms.subPriceLabel) && (
                  <div
                    {...makeEdProps('mixedSet', 'subPriceLabel')}
                    style={secStyle('priceLabel', { fontSize: '14px', fontWeight: 900, color: subColor })}
                  >
                    {ms.subPriceLabel}
                  </div>
                )}
                {hasSubData && isMeaningfulPopValue(subFinalStr) && (
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px', marginTop: '2px' }}>
                    <span style={{ fontSize: '23px', fontWeight: 900, color: titleColor }}>월</span>
                    <span
                      data-pop-role="hero-price"
                      data-pop-sized="1"
                      style={secStyle('finalPrice', {
                        fontFamily: numberFontFamily,
                        fontSize: `${Math.round(subHeroPx * 1.06)}px`,
                        fontWeight: 900,
                        lineHeight: 0.88,
                        letterSpacing: '-0.05em',
                        color: subFocalCol,
                      })}
                    >
                      {subFinalStr}
                    </span>
                    <span style={{ fontSize: '22px', fontWeight: 900, color: titleColor }}>원</span>
                  </div>
                )}
                {isMeaningfulPopValue(ms.subBenefitDesc) && (
                  <div
                    {...makeEdProps('mixedSet', 'subBenefitDesc')}
                    style={secStyle('benefit', { fontSize: '11.5px', fontWeight: 700, color: subColor, marginTop: '4px', wordBreak: 'keep-all' })}
                  >
                    {ms.subBenefitDesc}
                  </div>
                )}
              </div>
            </div>
          )}

          {renderSynergyAndCondStrip(isDark)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 C] 건축 벤토 혼합 룩북 — 품목별 [일반/구독] 벤토 타일 & 절취 인보이스 티켓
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
              basePriceMan: '',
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
              basePriceMan: '',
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
              monthlyFee: 0,
              isZeroAddon: true,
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
            padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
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
                gap: '11px',
                overflow: 'hidden',
              }}
            >
              {bentoItems.map((it, idx) => {
                const role = formatItemRoleBadge(it);
                const isSub = it.purchaseType === 'sub';
                const itemPriceNote = isSub
                  ? it.isZeroAddon
                    ? '결합 체감 +0원'
                    : it.monthlyFee > 0
                    ? `기본 월 ${it.monthlyFee.toLocaleString('ko-KR')}원`
                    : ''
                  : isMeaningfulPopValue(it.finalPriceMan)
                  ? `${formatManwonDisplay(it.finalPriceMan)}만원`
                  : '';
                return (
                  <div
                    key={it.id || idx}
                    style={{
                      borderRadius: '18px',
                      background: surfaceBg,
                      border: `2px solid ${isSub ? subAnchorBg : lineColor}`,
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '6px',
                      minHeight: 0,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: '7px',
                          background: role.bg,
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 900,
                        }}
                      >
                        {role.text}
                      </span>
                      {isMeaningfulPopValue(itemPriceNote) && (
                        <span
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '12px',
                            fontWeight: 900,
                            color: it.isZeroAddon ? '#059669' : isSub ? subFocalCol : genFocalCol,
                          }}
                        >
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
                            maxHeight: isWide ? '135px' : bentoItems.length >= 4 ? '130px' : '195px',
                            maxWidth: '90%',
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 10px 18px rgba(15,23,42,0.18))',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '74px',
                            height: '74px',
                            borderRadius: '18px',
                            background: theme.surfaceTint,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: numberFontFamily,
                            fontSize: '20px',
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
                            fontSize: '14px',
                            fontWeight: 900,
                            color: inkColor,
                            wordBreak: 'keep-all',
                            lineHeight: 1.2,
                          }}
                        >
                          {it.cat}
                        </div>
                      )}
                      {isMeaningfulPopValue(it.model) && (
                        <code
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '11.5px',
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
            padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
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
              gap: '16px',
            }}
          >
            {/* 좌측: 주력 일반구매 세트 쇼룸 */}
            <div
              style={{
                borderRadius: '22px',
                background: surfaceBg,
                border: `2px solid ${genAnchorBg}`,
                padding: '14px 16px',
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
                    padding: '4px 12px',
                    borderRadius: '8px',
                    background: genAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12.5px',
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
                        gap: '6px',
                        minWidth: 0,
                      }}
                    >
                      {isMeaningfulPopValue(it.customImg) ? (
                        <img
                          data-pop-role="product-img"
                          src={it.customImg}
                          alt={it.cat || it.model}
                          style={{
                            maxHeight: isWide ? '170px' : '240px',
                            maxWidth: '94%',
                            objectFit: 'contain',
                            filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.18))',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            padding: '14px 10px',
                            borderRadius: '14px',
                            background: theme.surfaceTint,
                            textAlign: 'center',
                            width: '92%',
                          }}
                        >
                          <div style={{ fontSize: '13.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}>
                            {it.cat || it.model}
                          </div>
                        </div>
                      )}
                      {isMeaningfulPopValue(it.cat) && (
                        <span style={{ fontSize: '12.5px', fontWeight: 900, color: inkColor, textAlign: 'center', wordBreak: 'keep-all' }}>
                          {it.cat}
                        </span>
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

            {/* 우측: 구독 · +0원 결합 스포트라이트 원형 아치 존 */}
            <div
              style={{
                borderRadius: '22px',
                background: `linear-gradient(165deg, ${mixHexColors(subAnchorBg, surfaceBg, 0.88)} 0%, ${surfaceBg} 100%)`,
                border: `2.5px solid ${subAnchorBg}`,
                padding: '14px 16px',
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
                    padding: '4px 13px',
                    borderRadius: '99px',
                    background: subAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12.5px',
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
                  gap: '8px',
                }}
              >
                {subItems.length > 0 ? (
                  subItems.slice(0, 2).map((it, idx) => (
                    <div
                      key={it.id || idx}
                      style={{
                        width: '100%',
                        padding: isWide ? '6px 10px' : '8px 10px',
                        borderRadius: '16px',
                        background: 'rgba(255,255,255,0.78)',
                        border: `1.5px solid ${it.isZeroAddon ? '#059669' : 'rgba(230,0,18,0.22)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {isMeaningfulPopValue(it.customImg) && (
                        <img
                          data-pop-role="product-img"
                          src={it.customImg}
                          alt={it.cat || it.model}
                          style={{
                            maxHeight: subItems.length > 1 ? (isWide ? '64px' : '92px') : (isWide ? '125px' : '170px'),
                            maxWidth: '86%',
                            objectFit: 'contain',
                          }}
                        />
                      )}
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A', textAlign: 'center', wordBreak: 'keep-all' }}>
                        {it.cat || it.model}
                      </div>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '99px',
                          background: it.isZeroAddon ? '#059669' : subAnchorBg,
                          color: '#FFFFFF',
                          fontSize: '10.5px',
                          fontWeight: 900,
                        }}
                      >
                        {it.isZeroAddon
                          ? '동시 결합 체감 +0원'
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
     [시안 E] 다크 시어터 VIP 갈라 — 로얄 더블아치 다크 쇼룸 & 골드 통합 결제 볼트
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
            padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            overflow: 'hidden',
          }}
        >
          {renderTopHeaderBlock(true, true)}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              borderRadius: '28px 28px 20px 20px',
              border: `2px solid ${theme.gold}`,
              padding: '10px',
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
            borderRadius: '20px',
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
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            {isMeaningfulPopValue(badgeText) && (
              <span {...makeEdProps('mixedSet', badgeField)} style={{ fontSize: '13.5px', fontWeight: 900 }}>
                {badgeText}
              </span>
            )}
            {tierItems.length > 0 && (
              <span style={{ fontSize: '11.5px', fontWeight: 800, opacity: 0.9 }}>
                {tierItems.length}품목 구성
              </span>
            )}
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              padding: '10px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: tierItems.length > 0 ? 'space-around' : 'center',
              gap: '12px',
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
                const subTag = isSubShelf
                  ? it.isZeroAddon
                    ? '결합 체감 +0원'
                    : it.monthlyFee > 0
                    ? `${it.subPeriod}개월 · 월 ${it.monthlyFee.toLocaleString('ko-KR')}원`
                    : `${it.subPeriod}개월 구독`
                  : isMeaningfulPopValue(it.finalPriceMan)
                  ? `${formatManwonDisplay(it.finalPriceMan)}만원`
                  : '';
                return (
                  <div
                    key={it.id || idx}
                    style={{
                      flex: 1,
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      minWidth: 0,
                    }}
                  >
                    {isMeaningfulPopValue(it.customImg) && (
                      <img
                        data-pop-role="product-img"
                        src={it.customImg}
                        alt={it.cat || it.model}
                        style={{
                          maxHeight: isWide ? '92px' : '125px',
                          maxWidth: '46%',
                          objectFit: 'contain',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      {isMeaningfulPopValue(it.cat) && (
                        <div style={{ fontSize: '14px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}>
                          {it.cat}
                        </div>
                      )}
                      {isMeaningfulPopValue(it.model) && (
                        <code style={{ fontFamily: numberFontFamily, fontSize: '11.5px', fontWeight: 800, color: subColor }}>
                          {it.model}
                        </code>
                      )}
                      {isMeaningfulPopValue(subTag) && (
                        <span
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: '12px',
                            fontWeight: 900,
                            color: it.isZeroAddon ? '#059669' : isSubShelf ? subFocalCol : genFocalCol,
                          }}
                        >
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
            padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '11px',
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
              gap: '11px',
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
     [시안 A · 기본 대표] 파노라마 혼합 쇼룸 — 통합 무대 & 원패키지 결합 결제 볼트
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
          padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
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
