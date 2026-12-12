import React from 'react';
import {
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
  splitIntoDesignTiles,
} from './storePopPaletteAndTypo';
import {
  calcHeadlineFontPx,
  calcHeroPriceFontPx,
  formatManwonDisplay,
  parseManwonNumber,
} from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

/**
 * 숫자 입력('429' 만원 또는 '4,290,000' 원)을 손글씨 마카 보드용 원 단위 표기('4,290,000')로 깔끔하게 변환
 */
function formatMarkerWonString(raw: string, fallbackWon: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return fallbackWon;
  const num = parseManwonNumber(trimmed);
  if (!Number.isFinite(num) || num <= 0) return trimmed;
  if (num >= 10000) {
    return Math.round(num).toLocaleString('ko-KR');
  }
  return Math.round(num * 10000).toLocaleString('ko-KR');
}

export const StorePopArtboardDockHand: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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
    headlineFontFamily,
    numberFontFamily,
    titleScale,
    priceScale,
    baseBoardStyle,
    makeEdProps,
    renderMasthead,
    renderFooter,
    thumbnailMode,
    renderTicketNotches,
  } = ctx;

  const variant = spec.dockHandVariant || 'A';
  const dh = spec.dockHand;
  const headerBg = theme.primary;
  const headerOnText = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);
  const headerDark = isDarkHexColor(headerBg);

  const nList = parseManwonNumber(dh.listPrice);
  const nSale = parseManwonNumber(dh.salePrice);
  const saveDiffMan =
    Number.isFinite(nList) && Number.isFinite(nSale) && nList > nSale
      ? Math.round((nList - nSale) * 10) / 10
      : 0;

  /* ═══════════════════════════════════════════════════════════════════
     [시안 3-A] ESL 전자가격표 밀착 올인원 도크 (조각 종이 5장 → 1장 완전 통합)
     - V2 개선: 메인 가격 볼트 좌측 블랙 공백을 3단계 혜택 브릿지로 채워 시선 흐름과 밀도를 완성
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    const pills = String(dh.specPills || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);

    const dispSale = isMeaningfulPopValue(dh.salePrice) ? formatManwonDisplay(dh.salePrice) : thumbnailMode ? '429' : '';
    const dispList = isMeaningfulPopValue(dh.listPrice) ? formatManwonDisplay(dh.listPrice) : thumbnailMode ? '540' : '';
    const heroPx = Math.round(
      calcHeroPriceFontPx(dispSale, isWide ? 86 : 112, 14) * priceScale * ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100)
    );
    const featPx = Math.round(
      calcHeadlineFontPx(dh.featureOneLine, isWide ? 34 : 40, 12) * titleScale * ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100)
    );

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('SMART ALL-IN-ONE DOCK', {
          darkBg: isDark,
          rightColor: ensureReadableTextOnBg(theme.accent, theme.bg, 3.8),
        })}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 46px 16px' : '24px 46px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '14px' : '18px',
            zIndex: 2,
          }}
        >
          {/* 1. 상단 모델 아이덴티티 & 핵심 한 줄 무기 */}
          <section
            style={{
              background: surfaceBg,
              borderRadius: '26px',
              padding: isWide ? '20px 28px' : '26px 32px',
              border: `2px solid ${lineColor}`,
              boxShadow: isDark
                ? '0 16px 36px rgba(0,0,0,0.34)'
                : '0 14px 32px rgba(15,23,42,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '22px',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  marginBottom: '10px',
                }}
              >
                <span
                  style={{
                    padding: '5px 14px',
                    borderRadius: '99px',
                    background: headerBg,
                    color: headerOnText,
                    fontSize: '14px',
                    fontWeight: 900,
                    letterSpacing: '-0.01em',
                  }}
                  {...makeEdProps('dockHand', 'brandCat')}
                >
                  {dh.brandCat || 'SAMSUNG · 프리미엄 주력 모델'}
                </span>
                <span
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: '16.5px',
                    fontWeight: 900,
                    color: isDark ? '#CBD5E1' : '#475569',
                    letterSpacing: '0.02em',
                  }}
                  {...makeEdProps('dockHand', 'modelCode')}
                >
                  {dh.modelCode || 'MODEL CODE'}
                </span>
              </div>

              <h1
                data-pop-role="headline"
                {...makeEdProps('dockHand', 'featureOneLine')}
                style={{
                  fontFamily: headlineFontFamily,
                  fontSize: `${featPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.18,
                  letterSpacing: '-0.035em',
                  color: titleColor,
                  margin: 0,
                  wordBreak: 'keep-all',
                }}
              >
                {dh.featureOneLine}
              </h1>

              {pills.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '14px',
                  }}
                >
                  {pills.map((pl, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '10px',
                        background: isDark
                          ? 'rgba(255,255,255,0.09)'
                          : theme.surfaceTint,
                        color: inkColor,
                        fontSize: '14.5px',
                        fontWeight: 800,
                      }}
                    >
                      ✓ {pl}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {dh.customImg ? (
              <div
                style={{
                  width: isWide ? '150px' : '176px',
                  height: isWide ? '130px' : '158px',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={dh.customImg}
                  alt={dh.modelCode}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.22))',
                  }}
                />
              </div>
            ) : null}
          </section>

          {/* 2. 중단: 일시불 최대혜택 볼트(좌우 2단 브릿지) + 가전 구독 월 체감가 볼트 */}
          <section
            style={{
              position: 'relative',
              flex: 1,
              display: 'grid',
              gridTemplateColumns: isWide ? '1.18fr 0.82fr' : '1fr',
              gridTemplateRows: isWide ? '1fr' : '1.22fr 0.78fr',
              gap: '16px',
            }}
          >
            {/* 일반 구매 최대혜택 체감가 볼트 */}
            <div
              style={{
                position: 'relative',
                background: surfaceBg,
                borderRadius: '26px',
                padding: isWide ? '22px 30px' : '26px 34px',
                border: `2.5px solid ${theme.gold}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: isDark
                  ? '0 18px 40px rgba(0,0,0,0.45)'
                  : '0 16px 36px rgba(15,23,42,0.08)',
              }}
            >
              {renderTicketNotches(theme.gold, theme.bg)}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <span
                  style={{
                    padding: '5px 14px',
                    borderRadius: '99px',
                    background: isDark ? 'rgba(255,255,255,0.10)' : theme.surfaceTint,
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    fontSize: '14px',
                    fontWeight: 900,
                    letterSpacing: '-0.01em',
                  }}
                >
                  일시불 · 카드 · 결합 최대혜택
                </span>

                {saveDiffMan > 0 && (
                  <span
                    style={{
                      padding: '6px 16px',
                      borderRadius: '99px',
                      background: priceColor,
                      color: ensureReadableTextOnBg('#FFFFFF', priceColor, 4.2),
                      fontSize: '15.5px',
                      fontWeight: 900,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    총 -{saveDiffMan.toLocaleString('ko-KR')}만원 세이브
                  </span>
                )}
              </div>

              {/* 중앙 좌우 2단 가격 워터폴: 좌측 기준가·절감 요약 / 우측 초거대 체감가 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: '20px',
                  margin: isWide ? '6px 0' : '12px 0',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {Boolean(dispList) && (
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: subColor }}>
                        정상 출고 기준가
                      </div>
                      <div
                        style={{
                          fontFamily: numberFontFamily,
                          fontSize: '26px',
                          fontWeight: 800,
                          color: subColor,
                          textDecoration: 'line-through',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {dispList}만원
                      </div>
                    </div>
                  )}
                  <div
                    style={{
                      fontSize: '19px',
                      fontWeight: 900,
                      color: isDark ? '#F8FAFC' : '#1E293B',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    최대 혜택 구매 체감가
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'flex-end',
                    gap: '8px',
                    flexShrink: 0,
                  }}
                >
                  <span
                    {...makeEdProps('dockHand', 'salePrice')}
                    style={{
                      fontFamily: numberFontFamily,
                      fontSize: `${heroPx}px`,
                      fontWeight: 900,
                      lineHeight: 0.92,
                      letterSpacing: '-0.045em',
                      color: priceColor,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {dispSale}
                  </span>
                  <span
                    style={{
                      fontSize: isWide ? '30px' : '38px',
                      fontWeight: 900,
                      color: inkColor,
                    }}
                  >
                    만원
                  </span>
                </div>
              </div>

              {isMeaningfulPopValue(dh.cardBenefitNote) && (
                <div
                  {...makeEdProps('dockHand', 'cardBenefitNote')}
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 700,
                    color: subColor,
                    borderTop: `1px dashed ${lineColor}`,
                    paddingTop: '10px',
                  }}
                >
                  • {dh.cardBenefitNote}
                </div>
              )}
            </div>

            {/* 가전 구독 전환 시 월 체감가 (미입력·0원일 때는 자동 숨김) */}
            {isMeaningfulPopValue(dh.subMonthlyText) && (
            <div
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #172033 0%, #0F172A 100%)'
                  : headerBg,
                color: isDark ? '#FFFFFF' : headerOnText,
                border: isDark ? `1.5px solid rgba(255,255,255,0.16)` : 'none',
                borderRadius: '26px',
                padding: isWide ? '22px 28px' : '22px 34px',
                display: 'flex',
                flexDirection: isWide ? 'column' : 'row',
                alignItems: isWide ? 'stretch' : 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '5px 13px',
                    borderRadius: '99px',
                    background: isDark ? 'rgba(250,204,21,0.16)' : 'rgba(255,255,255,0.18)',
                    color: isDark ? '#FDE047' : headerOnText,
                    fontSize: '13.5px',
                    fontWeight: 900,
                    marginBottom: '8px',
                  }}
                >
                  초기 목돈 부담 ZERO · 무상케어 구독
                </span>
                <div
                  {...makeEdProps('dockHand', 'subPeriodNote')}
                  style={{
                    fontSize: '16px',
                    fontWeight: 800,
                    opacity: 0.94,
                    wordBreak: 'keep-all',
                  }}
                >
                  {dh.subPeriodNote}
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '12.5px', fontWeight: 800, opacity: 0.78, marginBottom: '2px' }}>
                  제휴·결합 월 체감 구독료
                </div>
                <div
                  {...makeEdProps('dockHand', 'subMonthlyText')}
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: isWide ? '44px' : '50px',
                    fontWeight: 900,
                    letterSpacing: '-0.03em',
                    color: isDark || headerDark ? '#FDE047' : headerOnText,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {dh.subMonthlyText}
                </div>
              </div>
            </div>
            )}
          </section>

          {/* 3. 하단 통합 가전수리 올케어 안심 바 */}
          {dh.showAllCareBar && (
            <section
              style={{
                background: isDark
                  ? 'linear-gradient(90deg, #1E293B 0%, #0F172A 100%)'
                  : `linear-gradient(90deg, ${theme.surfaceTint} 0%, #FFFFFF 100%)`,
                borderRadius: '22px',
                padding: isWide ? '16px 26px' : '20px 28px',
                border: `2px solid ${theme.gold}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '15px',
                    background: theme.gold,
                    color: ensureReadableTextOnBg('#FFFFFF', theme.gold, 4.2),
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: '12px',
                    lineHeight: 1.1,
                    flexShrink: 0,
                  }}
                >
                  <span>ALL</span>
                  <span>CARE</span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    {...makeEdProps('dockHand', 'allCareTitle')}
                    style={{
                      fontSize: '19.5px',
                      fontWeight: 900,
                      color: inkColor,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {dh.allCareTitle}
                  </div>
                  <div
                    {...makeEdProps('dockHand', 'allCareDesc')}
                    style={{
                      fontSize: '14.5px',
                      fontWeight: 700,
                      color: subColor,
                      marginTop: '2px',
                    }}
                  >
                    {dh.allCareDesc}
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '10px 20px',
                  borderRadius: '15px',
                  background: isDark ? '#0B0F17' : headerBg,
                  color: isDark ? '#FDE047' : headerOnText,
                  border: isDark ? `1.5px solid ${theme.gold}` : 'none',
                  fontFamily: numberFontFamily,
                  fontSize: '24px',
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  fontVariantNumeric: 'tabular-nums',
                }}
                {...makeEdProps('dockHand', 'allCarePrice')}
              >
                {dh.allCarePrice}
              </div>
            </section>
          )}
        </div>

        {renderFooter('전자가격표 연동 혜택 문의')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 3-B & 3-C] 본사 ISP 공식 손글씨 가격표 진화형
     - 3-B: 입체 낱글자 타일형 ([단][독][특][가])
     - 3-C: 톤온톤 선버스트 빛살 두 줄 특가형
     - V2 개선: 리얼 유성매직 마카 필기감(기울기·형광펜 하이라이트·수기 스탬프 배지) 및
       사용자 글자체 선택 실시간 연동 강화
     ═══════════════════════════════════════════════════════════════════ */
  const tiles = splitIntoDesignTiles(dh.tileKeyword, '단독특가');
  const isTileMode = variant === 'B';
  const frameBg = variant === 'C' ? theme.accent : headerBg;
  const frameOnText = ensureReadableTextOnBg('#FFFFFF', frameBg, 4.5);
  const kickerHighlight = isDarkHexColor(frameBg) ? '#FDE047' : frameOnText;

  const listWonStr = isMeaningfulPopValue(dh.listPrice) ? formatMarkerWonString(dh.listPrice, '') : thumbnailMode ? '5,400,000' : '';
  const saleWonStr = isMeaningfulPopValue(dh.salePrice) ? formatMarkerWonString(dh.salePrice, '') : thumbnailMode ? '4,290,000' : '';
  const markerPricePx = Math.round(
    (saleWonStr.length >= 10 ? 100 : 114) * (isWide ? 0.78 : 1) * priceScale
  );
  const tileBoxSize = isWide
    ? Math.min(82, Math.floor(540 / Math.max(4, tiles.length)))
    : Math.min(112, Math.floor(640 / Math.max(4, tiles.length)));

  // 사용자가 글자체를 수동 변경(임팩트 블랙 / 품격 명조)하면 해당 글자체를 우선 적용하고, 기본 상태에선 유성매직 마카체 우선!
  const customTypoActive =
    spec.typoConfig?.style === 'impact' || spec.typoConfig?.style === 'editorial';
  const markerFontStack = customTypoActive
    ? headlineFontFamily
    : "'Gaegu', 'Black Han Sans', cursive, sans-serif";

  return (
    <article
      className="store-pop-artboard"
      style={{
        ...baseBoardStyle,
        background: frameBg,
        color: frameOnText,
        padding: isWide ? '22px 32px 24px' : '28px 34px 32px',
        justifyContent: 'space-between',
        gap: isWide ? '16px' : '22px',
      }}
    >
      {/* 시안 3-C 전용 톤온톤 마이크로 선버스트 방사형 패턴 */}
      {!isTileMode && (
        <svg
          aria-hidden="true"
          viewBox="0 0 800 500"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '52%',
            pointerEvents: 'none',
            opacity: 0.16,
          }}
        >
          {Array.from({ length: 18 }).map((_, idx) => {
            const angle = (idx * 10 - 85) * (Math.PI / 180);
            const x2 = 400 + Math.cos(angle) * 900;
            const y2 = 420 - Math.sin(angle) * 900;
            const angle2 = ((idx * 10 - 80) * Math.PI) / 180;
            const x3 = 400 + Math.cos(angle2) * 900;
            const y3 = 420 - Math.sin(angle2) * 900;
            return (
              <polygon
                key={idx}
                points={`400,420 ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`}
                fill="#FFFFFF"
              />
            );
          })}
        </svg>
      )}

      {/* 상단 헤더 영역 (점명 + 타깃 문구 + 입체 타일 or 빛살 두 줄 타이틀) */}
      <header
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isWide ? '10px' : '14px',
          paddingTop: isWide ? '2px' : '6px',
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 6px',
            opacity: 0.96,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <HimartOfficialCiSvg white={isDarkHexColor(frameBg)} heightPx={24} />
            <span
              {...makeEdProps('store', 'branchName')}
              style={{
                fontSize: '18px',
                fontWeight: 900,
                paddingLeft: '10px',
                borderLeft: '1.5px solid rgba(255,255,255,0.4)',
              }}
            >
              {spec.store.branchName}
            </span>
          </div>
          <span
            style={{
              padding: '4px 14px',
              borderRadius: '99px',
              background: 'rgba(0,0,0,0.22)',
              fontSize: '13px',
              fontWeight: 900,
              letterSpacing: '0.06em',
            }}
          >
            STORE EXCLUSIVE SPECIAL
          </span>
        </div>

        <div
          {...makeEdProps('dockHand', 'topTargetKicker')}
          style={{
            fontFamily: headlineFontFamily,
            fontSize: `${Math.round((isWide ? 30 : 38) * titleScale)}px`,
            fontWeight: 900,
            color: kickerHighlight,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            textShadow: '0 2px 10px rgba(0,0,0,0.18)',
            wordBreak: 'keep-all',
          }}
        >
          {dh.topTargetKicker}
        </div>

        {isTileMode ? (
          /* 입체 낱글자 정사각 타일 자동 생성 */
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isWide ? '12px' : '16px',
              marginTop: '4px',
            }}
          >
            {tiles.map((ch, idx) => {
              const tilt = idx % 2 === 0 ? -1.8 : 1.7;
              return (
                <div
                  key={idx}
                  style={{
                    width: `${tileBoxSize}px`,
                    height: `${tileBoxSize}px`,
                    borderRadius: '18px',
                    background: surfaceBg,
                    color: isDarkHexColor(frameBg) ? frameBg : '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: headlineFontFamily,
                    fontSize: `${Math.round(tileBoxSize * 0.62)}px`,
                    fontWeight: 900,
                    transform: `rotate(${tilt}deg)`,
                    boxShadow: '0 10px 0 rgba(0,0,0,0.24), 0 16px 28px rgba(0,0,0,0.26)',
                  }}
                >
                  {ch}
                </div>
              );
            })}
          </div>
        ) : (
          /* 빛살 두 줄 임팩트 타이틀 */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div
              {...makeEdProps('dockHand', 'tileKeyword')}
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${Math.round((isWide ? 68 : 92) * titleScale)}px`,
                fontWeight: 900,
                lineHeight: 1.0,
                letterSpacing: '-0.04em',
                color: '#FFFFFF',
                textShadow: '0 6px 18px rgba(0,0,0,0.26)',
              }}
            >
              {dh.tileKeyword}
            </div>
            <div
              {...makeEdProps('dockHand', 'twoLineSubHeadline')}
              style={{
                fontSize: `${Math.round((isWide ? 22 : 27) * titleScale)}px`,
                fontWeight: 800,
                color: kickerHighlight,
              }}
            >
              {dh.twoLineSubHeadline}
            </div>
          </div>
        )}
      </header>

      {/* 하단 66% 대형 순백색 코팅 보드 (마카 손글씨 인쇄 or 수기용 빈칸) */}
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          background: surfaceBg,
          color: '#111827',
          borderRadius: '28px',
          boxShadow: 'inset 0 2px 8px rgba(15,23,42,0.06), 0 20px 42px rgba(0,0,0,0.26)',
          padding: isWide ? '22px 44px' : '34px 42px 30px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {dh.handWriteMode === 'blank_sheet' ? (
          /* 코팅 후 실제 유성매직으로 쓰는 순백 빈칸 대지 모드 */
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: '2px dashed rgba(148,163,184,0.28)',
              borderRadius: '20px',
              padding: '28px',
            }}
          >
            <div
              className="no-print"
              style={{
                alignSelf: 'center',
                padding: '8px 18px',
                borderRadius: '99px',
                background: '#F1F5F9',
                color: '#475569',
                fontSize: '14px',
                fontWeight: 800,
              }}
            >
              수기 전용 빈칸 대지 모드 (인쇄 시 안내 문구는 출력되지 않고 순백 여백으로 인쇄됩니다)
            </div>
            <div style={{ flex: 1 }} />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1.5px solid #E2E8F0',
                paddingTop: '14px',
                fontSize: '15px',
                fontWeight: 800,
                color: '#64748B',
              }}
            >
              <span>롯데하이마트 {spec.store.branchName} 단독 행사가</span>
              <span>한정 수량 · 조기 품절 주의</span>
            </div>
          </div>
        ) : (
          /* 리얼 유성매직 마카 필기 인쇄 모드 */
          <>
            {/* 상단 품목 + 모델명 + 형광 마카 핵심 강점 */}
            <div style={{ textAlign: 'center', position: 'relative' }}>
              <div
                {...makeEdProps('dockHand', 'brandCat')}
                style={{
                  fontSize: isWide ? '20px' : '24px',
                  fontWeight: 900,
                  color: '#475569',
                  marginBottom: '4px',
                }}
              >
                {dh.brandCat}
              </div>
              <div
                {...makeEdProps('dockHand', 'modelCode')}
                style={{
                  fontFamily: markerFontStack,
                  fontSize: isWide ? '50px' : '64px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.01em',
                  lineHeight: 1.05,
                  transform: 'rotate(-0.8deg)',
                }}
              >
                {dh.modelCode || 'RM70F64M2X'}
              </div>
              {dh.featureOneLine && (
                <div
                  {...makeEdProps('dockHand', 'featureOneLine')}
                  style={{
                    display: 'inline-block',
                    marginTop: '12px',
                    padding: '7px 20px',
                    borderRadius: '99px',
                    background: theme.gold,
                    border: '1.5px solid #FDE68A',
                    color: '#92400E',
                    fontSize: isWide ? '17px' : '19.5px',
                    fontWeight: 900,
                    wordBreak: 'keep-all',
                  }}
                >
                  ★ {dh.featureOneLine}
                </div>
              )}
            </div>

            {/* 중앙: 마카 스탬프 배지 + 정상가 적색 취소선 + 손글씨 화살표 + 초거대 적색 매직 특가 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isWide ? '6px' : '12px',
                margin: 'auto 0',
                padding: isWide ? '8px 0' : '16px 12px',
                borderRadius: '22px',
                background: 'linear-gradient(180deg, #FFFBEB 0%, rgba(255,255,255,0) 100%)',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                {saveDiffMan > 0 && (
                  <span
                    style={{
                      padding: '5px 15px',
                      borderRadius: '99px',
                      background: priceColor,
                      color: '#FFFFFF',
                      fontSize: '16px',
                      fontWeight: 900,
                      transform: 'rotate(-2deg)',
                      boxShadow: '0 4px 12px rgba(220,38,38,0.26)',
                    }}
                  >
                    ⚡ 특별 할인 -{saveDiffMan.toLocaleString('ko-KR')}만원!
                  </span>
                )}

                {Boolean(listWonStr) && (
                  <div
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <span
                      style={{
                        position: 'relative',
                        fontFamily: markerFontStack,
                        fontSize: isWide ? '42px' : '54px',
                        fontWeight: 800,
                        color: '#334155',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {listWonStr}원
                      {/* 리얼 적색 유성매직 더블 스트로크 사선 취소선 */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 240 44"
                        style={{
                          position: 'absolute',
                          left: '-6%',
                          top: '18%',
                          width: '112%',
                          height: '66%',
                          pointerEvents: 'none',
                        }}
                      >
                        <path
                          d="M 6 35 Q 120 20 234 7"
                          fill="none"
                          stroke="#DC2626"
                          strokeWidth="5.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 14 39 Q 125 25 228 13"
                          fill="none"
                          stroke="#DC2626"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          opacity="0.7"
                        />
                      </svg>
                    </span>

                    {/* 손글씨 커브 화살표 ↘ */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 56 56"
                      style={{ width: isWide ? '40px' : '48px', height: isWide ? '40px' : '48px' }}
                    >
                      <path
                        d="M 10 10 Q 34 14 40 42 M 26 36 L 41 44 L 47 28"
                        fill="none"
                        stroke="#111827"
                        strokeWidth="4.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* 초대형 유성매직 적색 특가 숫자 */}
              <div
                style={{
                  position: 'relative',
                  transform: 'rotate(-1.6deg)',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: markerFontStack,
                    fontSize: `${markerPricePx}px`,
                    fontWeight: 900,
                    lineHeight: 0.96,
                    color: '#DC2626',
                    letterSpacing: '-0.02em',
                    fontVariantNumeric: 'tabular-nums',
                    WebkitTextStroke: customTypoActive ? undefined : '1.5px #B91C1C',
                  }}
                >
                  {saleWonStr}
                  <span style={{ fontSize: `${Math.round(markerPricePx * 0.44)}px`, marginLeft: '2px' }}>
                    원
                  </span>
                </div>
                {/* 형광펜 + 적색 매직 더블 밑줄 하이라이트 */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 420 24"
                  style={{
                    width: '96%',
                    height: '20px',
                    marginTop: '-2px',
                  }}
                >
                  <path
                    d="M 8 14 Q 210 5 412 16"
                    fill="none"
                    stroke="#FDE047"
                    strokeWidth="11"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                  <path
                    d="M 16 15 Q 215 7 404 15"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* 하단 조건 및 지점 보증 배지 */}
            <div
              style={{
                borderTop: '2px dashed #E2E8F0',
                paddingTop: isWide ? '10px' : '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span
                {...makeEdProps('dockHand', 'cardBenefitNote')}
                style={{
                  fontSize: isWide ? '14.5px' : '16px',
                  fontWeight: 800,
                  color: '#334155',
                }}
              >
                • {dh.cardBenefitNote}
              </span>
              <span
                style={{
                  padding: '6px 15px',
                  borderRadius: '99px',
                  background: headerBg,
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                }}
              >
                롯데하이마트 {spec.store.branchName} 단독 보증
              </span>
            </div>
          </>
        )}
      </section>
    </article>
  );
};

export default StorePopArtboardDockHand;
