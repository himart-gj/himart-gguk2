import React from 'react';
import { CompareModelColumn } from './storePopIspConfig';
import {
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
import { calcHeadlineFontPx } from './storePopStudioConfig';
import { ArtboardSharedCtx } from './StorePopVectorParts';

const RankCrownMedal: React.FC<{
  rank: number;
  accentHex: string;
  size?: number;
}> = ({ rank, accentHex, size = 44 }) => {
  const palette =
    rank === 1
      ? { bg: 'linear-gradient(135deg, #FDE047 0%, #CA8A04 100%)', fg: '#111827', ring: '#FEF08A' }
      : rank === 2
      ? { bg: 'linear-gradient(135deg, #E2E8F0 0%, #475569 100%)', fg: '#FFFFFF', ring: '#CBD5E1' }
      : rank === 3
      ? { bg: 'linear-gradient(135deg, #FED7AA 0%, #9A3412 100%)', fg: '#FFFFFF', ring: '#FFEDD5' }
      : {
          bg: accentHex,
          fg: ensureReadableTextOnBg('#FFFFFF', accentHex, 4.2),
          ring: mixHexColors(accentHex, '#FFFFFF', 0.4),
        };

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '14px',
        background: palette.bg,
        color: palette.fg,
        border: `2px solid ${palette.ring}`,
        boxShadow: '0 6px 14px rgba(0,0,0,0.18)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 16"
        style={{ width: `${Math.round(size * 0.46)}px`, height: 'auto' }}
      >
        <path d="M2 14L4 4L9 9L12 2L15 9L20 4L22 14H2Z" fill="currentColor" />
      </svg>
      <span
        style={{
          fontSize: `${Math.round(size * 0.28)}px`,
          fontWeight: 900,
          lineHeight: 1,
          marginTop: '1px',
        }}
      >
        {rank}위
      </span>
    </div>
  );
};

const ApplianceMiniVector: React.FC<{
  title: string;
  accent: string;
  dark: boolean;
  heightPx?: number;
}> = ({ title, accent, dark, heightPx = 74 }) => {
  const isTv = /TV|올레드|OLED|QLED|RGB/i.test(title);
  const isFridge = /냉장|김치|키친핏/i.test(title);
  const stroke = dark ? 'rgba(255,255,255,0.45)' : '#334155';
  const bodyFill = dark ? 'rgba(255,255,255,0.1)' : mixHexColors(accent, '#FFFFFF', 0.9);

  if (isTv) {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 76" style={{ height: `${heightPx}px`, width: 'auto' }}>
        <rect x="8" y="8" width="104" height="56" rx="5" fill={bodyFill} stroke={accent} strokeWidth="3" />
        <rect x="14" y="13" width="92" height="46" rx="2" fill={accent} fillOpacity="0.18" />
        <line x1="42" y1="70" x2="78" y2="70" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="60" y1="64" x2="60" y2="70" stroke={stroke} strokeWidth="3.5" />
      </svg>
    );
  }
  if (isFridge) {
    return (
      <svg aria-hidden="true" viewBox="0 0 84 100" style={{ height: `${heightPx}px`, width: 'auto' }}>
        <rect x="12" y="6" width="60" height="88" rx="8" fill={bodyFill} stroke={accent} strokeWidth="2.8" />
        <line x1="42" y1="6" x2="42" y2="94" stroke={stroke} strokeWidth="2" />
        <line x1="12" y1="50" x2="72" y2="50" stroke={stroke} strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 88 96" style={{ height: `${heightPx}px`, width: 'auto' }}>
      <rect x="14" y="6" width="60" height="84" rx="9" fill={bodyFill} stroke={stroke} strokeWidth="2.8" />
      <line x1="14" y1="24" x2="74" y2="24" stroke={stroke} strokeWidth="1.8" />
      <rect x="34" y="12" width="22" height="6" rx="2" fill={accent} />
      <circle cx="44" cy="56" r="19" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="3" />
      <circle cx="44" cy="56" r="11" fill="none" stroke={stroke} strokeWidth="1.6" />
    </svg>
  );
};

export const StorePopArtboardCompare: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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
    secStyle,
    baseBoardStyle,
    renderMasthead,
    renderFooter,
  } = ctx;

  const variant = spec.compareVariant || 'A';
  const cmp = spec.compare;
  const cardDark = isDarkHexColor(surfaceBg);
  const headerBg = theme.primary;
  const headerFg = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.2);
  const highlightBg = theme.gold;
  const highlightFg = ensureReadableTextOnBg('#111827', highlightBg, 4.2);

  const models3 = cmp.models.slice(0, 3);
  const modelsD = cmp.models.slice(0, cmp.modelCount === 4 ? 4 : 3);

  /* ═══════════════════════════════════════════════════════════════════════════
     [스타일 B] 1 : 1 라이벌 VS 스펙 맞대결 아레나
     ═══════════════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const leftM = cmp.models[0];
    const rightM = cmp.models[1] || cmp.models[0];
    const headPx = Math.round(
      calcHeadlineFontPx(cmp.boardTitle, isWide ? 40 : 44, 26) * titleScale
    );

    const leftAccent = theme.primary;
    const rightAccent =
      theme.gold.toUpperCase() === leftAccent.toUpperCase() ? priceColor : theme.gold;

    const renderFighterHero = (m: CompareModelColumn, isLeft: boolean) => {
      const sideCol = isLeft ? leftAccent : rightAccent;
      const sideFg = ensureReadableTextOnBg('#FFFFFF', sideCol, 4.0);
      const hasSale = isMeaningfulPopValue(m.salePriceText);
      const hasSub = isMeaningfulPopValue(m.subMonthlyText);
      const hasBase = isMeaningfulPopValue(m.basePriceText);

      return (
        <div
          style={{
            background: surfaceBg,
            borderRadius: '22px',
            padding: isWide ? '14px 18px' : '18px 20px',
            border: `3px solid ${sideCol}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
            boxShadow: cardDark
              ? '0 12px 26px rgba(0,0,0,0.34)'
              : '0 10px 24px rgba(15,23,42,0.07)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span
              style={secStyle('kicker', {
                padding: '4px 12px',
                borderRadius: '99px',
                background: sideCol,
                color: sideFg,
                fontSize: '12.5px',
                fontWeight: 900,
                whiteSpace: 'nowrap',
              })}
            >
              {m.rankBadge || (isLeft ? 'MATCH 01' : 'MATCH 02')}
            </span>
            {isMeaningfulPopValue(m.modelCode) && (
              <span
                style={{
                  fontFamily: numberFontFamily,
                  fontSize: '12px',
                  fontWeight: 800,
                  color: subColor,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.modelCode}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: isWide ? '96px' : '108px',
                height: isWide ? '88px' : '108px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {m.customImg ? (
                <img
                  src={m.customImg}
                  alt={m.modelName}
                  style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                />
              ) : (
                <ApplianceMiniVector
                  title={`${cmp.boardTitle} ${m.modelName}`}
                  accent={sideCol}
                  dark={cardDark}
                  heightPx={isWide ? 78 : 94}
                />
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: ensureReadableTextOnBg(sideCol, surfaceBg, 3.2),
                }}
              >
                {m.brand}
              </div>
              <div
                style={secStyle('model', {
                  fontFamily: headlineFontFamily,
                  fontSize: isWide ? '22px' : '24px',
                  fontWeight: 900,
                  color: inkColor,
                  lineHeight: 1.15,
                  letterSpacing: '-0.03em',
                  wordBreak: 'keep-all',
                })}
              >
                {m.modelName}
              </div>
              {isMeaningfulPopValue(m.summaryChips) && (
                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: subColor,
                    lineHeight: 1.3,
                  }}
                >
                  {m.summaryChips}
                </div>
              )}
            </div>
          </div>

          {(hasSale || hasSub) && (
            <div
              style={{
                padding: '9px 14px',
                borderRadius: '14px',
                background: theme.surfaceTint,
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                {hasBase && (
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: subColor,
                      textDecoration: 'line-through',
                    }}
                  >
                    {m.basePriceText}
                  </span>
                )}
                {hasSale && (
                  <span
                    style={secStyle('finalPrice', {
                      fontFamily: numberFontFamily,
                      fontSize: `${Math.round((isWide ? 24 : 26) * priceScale)}px`,
                      fontWeight: 900,
                      color: priceColor,
                    })}
                  >
                    {m.salePriceText}
                  </span>
                )}
              </div>
              {hasSub && (
                <span style={secStyle('benefit', { fontSize: '13px', fontWeight: 800, color: inkColor })}>
                  {m.subMonthlyText}
                </span>
              )}
            </div>
          )}
        </div>
      );
    };

    return (
      <div style={baseBoardStyle}>
        {renderMasthead(cmp.categoryTag || '1:1 RIVAL MATCH')}

        <main
          style={{
            flex: 1,
            padding: isWide ? '12px 42px 14px' : '18px 40px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '10px' : '14px',
          }}
        >
          {/* 타이틀 헤더 */}
          <div style={{ textAlign: 'center' }}>
            {isMeaningfulPopValue(cmp.vsHighlightLabel) && (
              <span
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '4px 14px',
                  borderRadius: '99px',
                  background: headerBg,
                  color: headerFg,
                  fontSize: '12.5px',
                  fontWeight: 900,
                  marginBottom: '6px',
                })}
              >
                ⚡ {cmp.vsHighlightLabel}
              </span>
            )}
            <h1
              data-pop-role="headline"
              style={secStyle('headline', {
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                margin: 0,
              })}
            >
              {cmp.boardTitle}
            </h1>
          </div>

          {/* 좌·우 VS 히어로 대결 무대 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 54px minmax(0, 1fr)',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            {renderFighterHero(leftM, true)}
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '99px',
                background: priceColor,
                color: ensureReadableTextOnBg('#FFFFFF', priceColor, 4.0),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: numberFontFamily,
                fontSize: '21px',
                fontWeight: 900,
                boxShadow: '0 8px 20px rgba(0,0,0,0.24)',
                border: `3px solid ${surfaceBg}`,
              }}
            >
              VS
            </div>
            {renderFighterHero(rightM, false)}
          </div>

          {/* 5행 정면 스펙 대결 바 */}
          <div
            style={{
              background: surfaceBg,
              borderRadius: '20px',
              border: `2px solid ${lineColor}`,
              overflow: 'hidden',
            }}
          >
            {cmp.specRowLabels.map((rowLabel, rIdx) => {
              const lWin = leftM.winnerRows?.includes(rIdx);
              const rWin = rightM.winnerRows?.includes(rIdx);
              return (
                <div
                  key={rIdx}
                  style={secStyle('body', {
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) 154px minmax(0, 1fr)',
                    alignItems: 'center',
                    borderBottom: rIdx < 4 ? `1.5px solid ${lineColor}` : 'none',
                    minHeight: isWide ? '44px' : '54px',
                  })}
                >
                  <div
                    style={{
                      padding: '8px 14px',
                      textAlign: 'right',
                      fontWeight: lWin ? 900 : 700,
                      fontSize: isWide ? '14px' : '15px',
                      color: inkColor,
                      background: lWin ? mixHexColors(leftAccent, surfaceBg, 0.86) : 'transparent',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '6px',
                    }}
                  >
                    {lWin && (
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '6px',
                          background: leftAccent,
                          color: ensureReadableTextOnBg('#FFFFFF', leftAccent, 4.0),
                          fontSize: '10.5px',
                          fontWeight: 900,
                          flexShrink: 0,
                        }}
                      >
                        우위
                      </span>
                    )}
                    <span>{leftM.specValues[rIdx] || '-'}</span>
                  </div>

                  <div
                    style={{
                      padding: '8px 10px',
                      textAlign: 'center',
                      background: headerBg,
                      color: headerFg,
                      fontSize: '13px',
                      fontWeight: 900,
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {rowLabel}
                  </div>

                  <div
                    style={{
                      padding: '8px 14px',
                      textAlign: 'left',
                      fontWeight: rWin ? 900 : 700,
                      fontSize: isWide ? '14px' : '15px',
                      color: inkColor,
                      background: rWin ? mixHexColors(rightAccent, surfaceBg, 0.84) : 'transparent',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      gap: '6px',
                    }}
                  >
                    <span>{rightM.specValues[rIdx] || '-'}</span>
                    {rWin && (
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '6px',
                          background: rightAccent,
                          color: ensureReadableTextOnBg('#FFFFFF', rightAccent, 4.0),
                          fontSize: '10.5px',
                          fontWeight: 900,
                          flexShrink: 0,
                        }}
                      >
                        우위
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 하단 추천 타깃 결론 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { m: leftM, col: leftAccent },
              { m: rightM, col: rightAccent },
            ].map(({ m, col }, idx) => (
              <div
                key={idx}
                style={secStyle('subhead', {
                  padding: '10px 16px',
                  borderRadius: '16px',
                  background: surfaceBg,
                  borderLeft: `6px solid ${col}`,
                  borderTop: `1px solid ${lineColor}`,
                  borderRight: `1px solid ${lineColor}`,
                  borderBottom: `1px solid ${lineColor}`,
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: inkColor,
                  lineHeight: 1.35,
                })}
              >
                <span style={{ color: ensureReadableTextOnBg(col, surfaceBg, 3.2), fontWeight: 900 }}>
                  ✓ {m.modelName} 추천:{' '}
                </span>
                {m.recommendTarget}
              </div>
            ))}
          </div>
        </main>

        {renderFooter()}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [스타일 C] 실속 · 주력 BEST · 최고급 3단계 라인업 가이드 (3-Card Upselling Deck)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const headPx = Math.round(
      calcHeadlineFontPx(cmp.boardTitle, isWide ? 38 : 44, 26) * titleScale
    );
    const defaultTierTags = ['실속 베스트 추천', '★ 매장 최다판매 BEST ★', '프리미엄 풀옵션'];

    return (
      <div style={baseBoardStyle}>
        {renderMasthead(cmp.categoryTag || '3-TIER LINEUP GUIDE')}

        <main
          style={{
            flex: 1,
            padding: isWide ? '12px 38px 14px' : '18px 36px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '12px' : '16px',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <h1
              data-pop-role="headline"
              style={secStyle('headline', {
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                margin: 0,
              })}
            >
              {cmp.boardTitle}
            </h1>
            {isMeaningfulPopValue(cmp.boardSubtitle) && (
              <p
                style={secStyle('subhead', {
                  margin: '5px 0 0',
                  fontSize: isWide ? '15px' : '16px',
                  fontWeight: 700,
                  color: isDark ? '#CBD5E1' : '#475569',
                })}
              >
                {cmp.boardSubtitle}
              </p>
            )}
          </div>

          {/* 3단계 라인업 비교 카드 */}
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '14px',
              alignItems: 'stretch',
            }}
          >
            {models3.map((m, idx) => {
              const isSpotlight = m.rankNum === 1 || idx === 0;
              const topBarBg = isSpotlight ? headerBg : idx === 1 ? highlightBg : mixHexColors(headerBg, surfaceBg, 0.72);
              const topBarFg = ensureReadableTextOnBg('#FFFFFF', topBarBg, 4.2);
              const hasSale = isMeaningfulPopValue(m.salePriceText);
              const hasSub = isMeaningfulPopValue(m.subMonthlyText);

              return (
                <div
                  key={m.id || idx}
                  style={{
                    background: surfaceBg,
                    borderRadius: '24px',
                    border: isSpotlight ? `3.5px solid ${priceColor}` : `2px solid ${lineColor}`,
                    boxShadow: isSpotlight
                      ? '0 18px 36px rgba(0,0,0,0.18)'
                      : '0 8px 20px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    overflow: 'hidden',
                  }}
                >
                  {/* 상단 등급 리본 */}
                  <div
                    style={secStyle('kicker', {
                      background: topBarBg,
                      color: topBarFg,
                      padding: '9px 12px',
                      textAlign: 'center',
                      fontSize: '13.5px',
                      fontWeight: 900,
                      letterSpacing: '-0.01em',
                    })}
                  >
                    {m.tierTag || m.rankBadge || defaultTierTags[idx]}
                  </div>

                  <div
                    style={{
                      padding: isWide ? '12px 14px' : '16px 16px',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    {/* 제품 이미지 & 모델명 */}
                    <div style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          height: isWide ? '84px' : '116px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: '6px',
                        }}
                      >
                        {m.customImg ? (
                          <img
                            src={m.customImg}
                            alt={m.modelName}
                            style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                          />
                        ) : (
                          <ApplianceMiniVector
                            title={`${cmp.boardTitle} ${m.modelName}`}
                            accent={isSpotlight ? priceColor : headerBg}
                            dark={cardDark}
                            heightPx={isWide ? 74 : 98}
                          />
                        )}
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: 900, color: subColor }}>
                        {m.brand} {isMeaningfulPopValue(m.modelCode) ? `· ${m.modelCode}` : ''}
                      </div>
                      <div
                        style={secStyle('model', {
                          fontFamily: headlineFontFamily,
                          fontSize: isWide ? '20px' : '22px',
                          fontWeight: 900,
                          color: inkColor,
                          lineHeight: 1.18,
                          marginTop: '2px',
                          wordBreak: 'keep-all',
                        })}
                      >
                        {m.modelName}
                      </div>
                    </div>

                    {/* 5대 스펙 체크리스트 */}
                    <div
                      style={{
                        borderTop: `1.5px dashed ${lineColor}`,
                        borderBottom: `1.5px dashed ${lineColor}`,
                        padding: isWide ? '8px 0' : '12px 0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: isWide ? '5px' : '8px',
                      }}
                    >
                      {cmp.specRowLabels.map((lbl, rIdx) => {
                        const isWin = m.winnerRows?.includes(rIdx);
                        return (
                          <div
                            key={rIdx}
                            style={secStyle('body', {
                              display: 'flex',
                              flexDirection: 'column',
                              padding: '4px 8px',
                              borderRadius: '8px',
                              background: isWin ? theme.surfaceTint : 'transparent',
                            })}
                          >
                            <span style={{ fontSize: '11px', fontWeight: 800, color: subColor }}>
                              {isWin ? '★ ' : '• '}
                              {lbl}
                            </span>
                            <span
                              style={{
                                fontSize: isWide ? '13px' : '14px',
                                fontWeight: isWin ? 900 : 700,
                                color: inkColor,
                                lineHeight: 1.25,
                              }}
                            >
                              {m.specValues[rIdx] || '-'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* 추천 타깃 박스 */}
                    {isMeaningfulPopValue(m.recommendTarget) && (
                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: '12px',
                          background: theme.surfaceTint,
                          fontSize: '12px',
                          fontWeight: 800,
                          color: inkColor,
                          lineHeight: 1.32,
                        }}
                      >
                        <b style={{ color: priceColor }}>추천 고객: </b>
                        {m.recommendTarget}
                      </div>
                    )}

                    {/* 하단 가격 영역 (0원/빈칸 자동 숨김) */}
                    {(hasSale || hasSub) && (
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '14px',
                          background: isSpotlight ? headerBg : mixHexColors(headerBg, surfaceBg, 0.88),
                          color: isSpotlight ? headerFg : inkColor,
                          textAlign: 'center',
                        }}
                      >
                        {hasSale && (
                          <div
                            style={secStyle('finalPrice', {
                              fontFamily: numberFontFamily,
                              fontSize: `${Math.round((isWide ? 24 : 27) * priceScale)}px`,
                              fontWeight: 900,
                              color: isSpotlight
                                ? ensureReadableTextOnBg(theme.gold, headerBg, 3.8)
                                : priceColor,
                              lineHeight: 1.1,
                            })}
                          >
                            {m.salePriceText}
                          </div>
                        )}
                        {hasSub && (
                          <div
                            style={secStyle('benefit', {
                              fontSize: '12.5px',
                              fontWeight: 800,
                              marginTop: '3px',
                              opacity: 0.94,
                            })}
                          >
                            {m.subMonthlyText}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {renderFooter()}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [스타일 D] 백화점 바잉 가이드 체크리스트 매트릭스 (3~4모델 고밀도 에디토리얼 표)
     ═══════════════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const colCnt = modelsD.length;
    const labelColW = isWide ? '164px' : '132px';
    const headPx = Math.round(
      calcHeadlineFontPx(cmp.boardTitle, isWide ? 38 : 42, 26) * titleScale
    );

    return (
      <div style={baseBoardStyle}>
        {renderMasthead(cmp.categoryTag || 'BUYING GUIDE MATRIX')}

        <main
          style={{
            flex: 1,
            padding: isWide ? '12px 38px 14px' : '16px 34px 16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {/* 매거진 에디토리얼 타이틀 바 */}
          <div
            style={{
              background: headerBg,
              color: headerFg,
              borderRadius: '20px',
              padding: isWide ? '14px 24px' : '18px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div
                style={secStyle('kicker', {
                  fontSize: '12px',
                  fontWeight: 900,
                  letterSpacing: '0.12em',
                  color: ensureReadableTextOnBg(theme.gold, headerBg, 3.6),
                })}
              >
                CURATED BUYING GUIDE · {colCnt} MODELS
              </div>
              <h1
                data-pop-role="headline"
                style={secStyle('headline', {
                  fontFamily: headlineFontFamily,
                  fontSize: `${headPx}px`,
                  fontWeight: 900,
                  color: headerFg,
                  lineHeight: 1.12,
                  margin: '4px 0 0',
                })}
              >
                {cmp.boardTitle}
              </h1>
            </div>
            {isMeaningfulPopValue(cmp.boardSubtitle) && (
              <div
                style={secStyle('subhead', {
                  maxWidth: isWide ? '340px' : '240px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  opacity: 0.9,
                  textAlign: 'right',
                  lineHeight: 1.35,
                })}
              >
                {cmp.boardSubtitle}
              </div>
            )}
          </div>

          {/* 3~4열 정밀 체크리스트 테이블 */}
          <div
            style={{
              flex: 1,
              background: surfaceBg,
              borderRadius: '22px',
              border: `2px solid ${lineColor}`,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* 모델 헤더 행 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `${labelColW} repeat(${colCnt}, minmax(0, 1fr))`,
                borderBottom: `2px solid ${headerBg}`,
                background: theme.surfaceTint,
              }}
            >
              <div
                style={{
                  padding: '14px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  borderRight: `1.5px solid ${lineColor}`,
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: inkColor,
                }}
              >
                비교 항목
                <span style={{ fontSize: '11px', fontWeight: 700, color: subColor, marginTop: '2px' }}>
                  핵심 스펙 대조
                </span>
              </div>
              {modelsD.map((m, idx) => (
                <div
                  key={m.id || idx}
                  style={{
                    padding: isWide ? '10px 12px' : '12px 10px',
                    borderRight: idx < colCnt - 1 ? `1.5px solid ${lineColor}` : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '4px',
                  }}
                >
                  <span
                    style={{
                      padding: '2px 10px',
                      borderRadius: '99px',
                      background: idx === 0 ? priceColor : headerBg,
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: 900,
                    }}
                  >
                    0{idx + 1} · {m.rankBadge || `${idx + 1}위`}
                  </span>
                  <div style={{ height: isWide ? '56px' : '74px', display: 'flex', alignItems: 'center' }}>
                    {m.customImg ? (
                      <img
                        src={m.customImg}
                        alt={m.modelName}
                        style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <ApplianceMiniVector
                        title={`${cmp.boardTitle} ${m.modelName}`}
                        accent={idx === 0 ? priceColor : headerBg}
                        dark={cardDark}
                        heightPx={isWide ? 50 : 66}
                      />
                    )}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: subColor }}>{m.brand}</div>
                  <div
                    style={secStyle('model', {
                      fontFamily: headlineFontFamily,
                      fontSize: colCnt === 4 ? '15.5px' : '17.5px',
                      fontWeight: 900,
                      color: inkColor,
                      lineHeight: 1.15,
                      wordBreak: 'keep-all',
                    })}
                  >
                    {m.modelName}
                  </div>
                </div>
              ))}
            </div>

            {/* 5행 스펙 매트릭스 */}
            {cmp.specRowLabels.map((lbl, rIdx) => (
              <div
                key={rIdx}
                style={secStyle('body', {
                  flex: 1,
                  display: 'grid',
                  gridTemplateColumns: `${labelColW} repeat(${colCnt}, minmax(0, 1fr))`,
                  borderBottom: `1.5px solid ${lineColor}`,
                })}
              >
                <div
                  style={{
                    padding: '8px 12px',
                    borderRight: `1.5px solid ${lineColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '13px',
                    fontWeight: 900,
                    color: inkColor,
                    background: cardDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
                  }}
                >
                  {lbl}
                </div>
                {modelsD.map((m, mIdx) => {
                  const isWin = m.winnerRows?.includes(rIdx);
                  return (
                    <div
                      key={mIdx}
                      style={{
                        padding: '8px 10px',
                        borderRight: mIdx < colCnt - 1 ? `1.5px solid ${lineColor}` : 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        background: isWin ? mixHexColors(highlightBg, surfaceBg, 0.8) : 'transparent',
                        fontSize: colCnt === 4 ? '13px' : '14px',
                        fontWeight: isWin ? 900 : 700,
                        color: inkColor,
                        lineHeight: 1.25,
                      }}
                    >
                      {isWin && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 900,
                            color: ensureReadableTextOnBg(priceColor, surfaceBg, 3.5),
                            marginBottom: '2px',
                          }}
                        >
                          ✓ 핵심우위
                        </span>
                      )}
                      <span>{m.specValues[rIdx] || '-'}</span>
                    </div>
                  );
                })}
              </div>
            ))}

            {/* 추천 고객 행 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `${labelColW} repeat(${colCnt}, minmax(0, 1fr))`,
                borderBottom: `1.5px solid ${lineColor}`,
              }}
            >
              <div
                style={{
                  padding: '8px 12px',
                  borderRight: `1.5px solid ${lineColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '13px',
                  fontWeight: 900,
                  color: inkColor,
                  background: cardDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
                }}
              >
                추천 고객
              </div>
              {modelsD.map((m, mIdx) => (
                <div
                  key={mIdx}
                  style={{
                    padding: '8px 10px',
                    borderRight: mIdx < colCnt - 1 ? `1.5px solid ${lineColor}` : 'none',
                    fontSize: '12px',
                    fontWeight: 800,
                    color: subColor,
                    textAlign: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1.3,
                  }}
                >
                  {m.recommendTarget || '-'}
                </div>
              ))}
            </div>

            {/* 가격 요약 행 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `${labelColW} repeat(${colCnt}, minmax(0, 1fr))`,
                background: theme.surfaceTint,
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  borderRight: `1.5px solid ${lineColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: priceColor,
                }}
              >
                최종 혜택가
              </div>
              {modelsD.map((m, mIdx) => (
                <div
                  key={mIdx}
                  style={{
                    padding: '10px 10px',
                    borderRight: mIdx < colCnt - 1 ? `1.5px solid ${lineColor}` : 'none',
                    textAlign: 'center',
                  }}
                >
                  {isMeaningfulPopValue(m.salePriceText) && (
                    <div
                      style={secStyle('finalPrice', {
                        fontFamily: numberFontFamily,
                        fontSize: `${Math.round((colCnt === 4 ? 19 : 22) * priceScale)}px`,
                        fontWeight: 900,
                        color: priceColor,
                      })}
                    >
                      {m.salePriceText}
                    </div>
                  )}
                  {isMeaningfulPopValue(m.subMonthlyText) && (
                    <div style={{ fontSize: '11.5px', fontWeight: 800, color: inkColor, marginTop: '2px' }}>
                      {m.subMonthlyText}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>

        {renderFooter()}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [스타일 A (기본)] 인기 BEST 3 골든 포디움 & 추천타깃 매트릭스
     ═══════════════════════════════════════════════════════════════════════════ */
  const headPx = Math.round(
    calcHeadlineFontPx(cmp.boardTitle, isWide ? 38 : 42, 26) * titleScale
  );
  const labelW = isWide ? '170px' : '138px';

  return (
    <div style={baseBoardStyle}>
      {renderMasthead(cmp.categoryTag || 'TOP 3 BEST COMPARISON')}

      <main
        style={{
          flex: 1,
          padding: isWide ? '12px 40px 12px' : '16px 36px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isWide ? '10px' : '14px',
        }}
      >
        {/* 타이틀 영역 */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <h1
              data-pop-role="headline"
              style={secStyle('headline', {
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                margin: 0,
              })}
            >
              {cmp.boardTitle}
            </h1>
            {isMeaningfulPopValue(cmp.boardSubtitle) && (
              <p
                style={secStyle('subhead', {
                  margin: '4px 0 0',
                  fontSize: isWide ? '14.5px' : '15.5px',
                  fontWeight: 700,
                  color: isDark ? '#CBD5E1' : '#475569',
                })}
              >
                {cmp.boardSubtitle}
              </p>
            )}
          </div>
          <span
            style={secStyle('kicker', {
              padding: '6px 14px',
              borderRadius: '99px',
              background: headerBg,
              color: headerFg,
              fontSize: '12.5px',
              fontWeight: 900,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            })}
          >
            우리 매장 실제 판매 BEST 3
          </span>
        </div>

        {/* TOP 3 포디움 + 5행 스펙 통합 보드 */}
        <div
          style={{
            flex: 1,
            background: surfaceBg,
            borderRadius: '22px',
            border: `2.5px solid ${headerBg}`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: cardDark
              ? '0 14px 32px rgba(0,0,0,0.34)'
              : '0 12px 28px rgba(15,23,42,0.08)',
          }}
        >
          {/* 상단 모델 포디움 헤더 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${labelW} repeat(3, minmax(0, 1fr))`,
              borderBottom: `2px solid ${headerBg}`,
            }}
          >
            <div
              style={{
                background: headerBg,
                color: headerFg,
                padding: '14px 14px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '11.5px', fontWeight: 800, opacity: 0.85 }}>
                SPEC MATRIX
              </span>
              <span style={{ fontSize: '17px', fontWeight: 900, lineHeight: 1.2 }}>
                핵심 비교 포인트
              </span>
            </div>

            {models3.map((m, idx) => (
              <div
                key={m.id || idx}
                style={{
                  padding: isWide ? '10px 14px' : '14px 12px',
                  borderLeft: idx > 0 ? `1.5px solid ${lineColor}` : 'none',
                  background: idx === 0 ? theme.surfaceTint : 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <RankCrownMedal rank={idx + 1} accentHex={headerBg} size={isWide ? 40 : 44} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '12px', fontWeight: 900, color: priceColor }}>
                      {m.brand} {m.rankBadge ? `· ${m.rankBadge}` : ''}
                    </div>
                    <div
                      style={secStyle('model', {
                        fontFamily: headlineFontFamily,
                        fontSize: isWide ? '18.5px' : '19.5px',
                        fontWeight: 900,
                        color: inkColor,
                        lineHeight: 1.15,
                        wordBreak: 'keep-all',
                      })}
                    >
                      {m.modelName}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    height: isWide ? '62px' : '90px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {m.customImg ? (
                    <img
                      src={m.customImg}
                      alt={m.modelName}
                      style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <ApplianceMiniVector
                      title={`${cmp.boardTitle} ${m.modelName}`}
                      accent={idx === 0 ? priceColor : headerBg}
                      dark={cardDark}
                      heightPx={isWide ? 56 : 78}
                    />
                  )}
                </div>

                {isMeaningfulPopValue(m.recommendTarget) && (
                  <div
                    style={{
                      padding: '5px 9px',
                      borderRadius: '10px',
                      background: idx === 0 ? highlightBg : mixHexColors(headerBg, surfaceBg, 0.9),
                      color: idx === 0 ? highlightFg : inkColor,
                      fontSize: '11.5px',
                      fontWeight: 800,
                      lineHeight: 1.28,
                      textAlign: 'center',
                    }}
                  >
                    💡 {m.recommendTarget}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 5행 비교 스펙 그리드 */}
          {cmp.specRowLabels.map((lbl, rIdx) => (
            <div
              key={rIdx}
              style={secStyle('body', {
                flex: 1,
                display: 'grid',
                gridTemplateColumns: `${labelW} repeat(3, minmax(0, 1fr))`,
                borderBottom: `1.5px solid ${lineColor}`,
              })}
            >
              <div
                style={{
                  padding: '8px 14px',
                  background: cardDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.03)',
                  borderRight: `1.5px solid ${lineColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: inkColor,
                }}
              >
                {lbl}
              </div>
              {models3.map((m, mIdx) => {
                const isWin = m.winnerRows?.includes(rIdx);
                return (
                  <div
                    key={mIdx}
                    style={{
                      padding: '8px 12px',
                      borderLeft: mIdx > 0 ? `1.5px solid ${lineColor}` : 'none',
                      background: isWin ? mixHexColors(highlightBg, surfaceBg, 0.82) : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      gap: '6px',
                      fontSize: isWide ? '14px' : '14.5px',
                      fontWeight: isWin ? 900 : 700,
                      color: inkColor,
                      lineHeight: 1.25,
                    }}
                  >
                    {isWin && (
                      <span
                        style={{
                          padding: '2px 6px',
                          borderRadius: '6px',
                          background: priceColor,
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: 900,
                          flexShrink: 0,
                        }}
                      >
                        ★ 우위
                      </span>
                    )}
                    <span>{m.specValues[rIdx] || '-'}</span>
                  </div>
                );
              })}
            </div>
          ))}

          {/* 하단 가격 비교 행 (0원/미입력 자동 숨김) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${labelW} repeat(3, minmax(0, 1fr))`,
              background: theme.surfaceTint,
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                background: headerBg,
                color: headerFg,
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px',
                fontWeight: 900,
              }}
            >
              혜택 행사가
            </div>
            {models3.map((m, mIdx) => {
              const hasSale = isMeaningfulPopValue(m.salePriceText);
              const hasSub = isMeaningfulPopValue(m.subMonthlyText);
              const hasBase = isMeaningfulPopValue(m.basePriceText);
              return (
                <div
                  key={mIdx}
                  style={{
                    padding: '9px 12px',
                    borderLeft: mIdx > 0 ? `1.5px solid ${lineColor}` : 'none',
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  {hasBase && (
                    <span style={{ fontSize: '12.5px', color: subColor, textDecoration: 'line-through' }}>
                      {m.basePriceText}
                    </span>
                  )}
                  {hasSale && (
                    <span
                      style={secStyle('finalPrice', {
                        fontFamily: numberFontFamily,
                        fontSize: `${Math.round((isWide ? 22 : 24) * priceScale)}px`,
                        fontWeight: 900,
                        color: priceColor,
                      })}
                    >
                      {m.salePriceText}
                    </span>
                  )}
                  {hasSub && (
                    <span style={secStyle('benefit', { fontSize: '12.5px', fontWeight: 800, color: inkColor })}>
                      ({m.subMonthlyText})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {isMeaningfulPopValue(cmp.bottomNotice) && (
          <div
            style={secStyle('footer', {
              fontSize: '12.5px',
              fontWeight: 700,
              color: isDark ? '#CBD5E1' : '#475569',
              textAlign: 'center',
            })}
          >
            {cmp.bottomNotice}
          </div>
        )}
      </main>

      {renderFooter()}
    </div>
  );
};

export default StorePopArtboardCompare;
