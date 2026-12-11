import React from 'react';
import { CompareModelColumn } from './storePopIspConfig';
import { ensureReadableTextOnBg, isDarkHexColor } from './storePopPaletteAndTypo';
import { calcHeadlineFontPx } from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

const RankCrownMedal: React.FC<{ rank: 1 | 2 | 3; size?: number }> = ({
  rank,
  size = 44,
}) => {
  const palette =
    rank === 1
      ? { bg: 'linear-gradient(135deg, #FDE047 0%, #CA8A04 100%)', fg: '#111827', ring: '#FEF08A' }
      : rank === 2
      ? { bg: 'linear-gradient(135deg, #F1F5F9 0%, #64748B 100%)', fg: '#0F172A', ring: '#E2E8F0' }
      : { bg: 'linear-gradient(135deg, #FED7AA 0%, #9A3412 100%)', fg: '#FFFFFF', ring: '#FFEDD5' };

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
        <path
          d="M2 14L4 4L9 9L12 2L15 9L20 4L22 14H2Z"
          fill="currentColor"
        />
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
  const stroke = dark ? 'rgba(255,255,255,0.38)' : '#334155';
  const bodyFill = dark ? 'rgba(255,255,255,0.08)' : '#F1F5F9';

  if (isTv) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 76"
        style={{ height: `${heightPx}px`, width: 'auto' }}
      >
        <rect x="8" y="8" width="104" height="56" rx="5" fill={bodyFill} stroke={accent} strokeWidth="3" />
        <rect x="14" y="13" width="92" height="46" rx="2" fill={accent} fillOpacity="0.18" />
        <line x1="42" y1="70" x2="78" y2="70" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="60" y1="64" x2="60" y2="70" stroke={stroke} strokeWidth="3.5" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 88 96"
      style={{ height: `${heightPx}px`, width: 'auto' }}
    >
      <rect x="14" y="6" width="60" height="84" rx="9" fill={bodyFill} stroke={stroke} strokeWidth="2.8" />
      <line x1="14" y1="24" x2="74" y2="24" stroke={stroke} strokeWidth="1.8" />
      <rect x="34" y="12" width="22" height="6" rx="2" fill={accent} />
      <circle cx="44" cy="56" r="19" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="3" />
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
    baseBoardStyle,
    renderMasthead,
    renderFooter,
  } = ctx;

  const variant = spec.compareVariant || 'A';
  const cmp = spec.compare;
  const headerBg = theme.primary;
  const headerOnText = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 4-C] 1 : 1 라이벌 VS 맞대결 보드 (전면 골든존 양대 모델 집중 비교)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const [leftM, rightM] = [cmp.models[0], cmp.models[1]];
    const headPx = Math.round(
      calcHeadlineFontPx(cmp.boardTitle, isWide ? 42 : 48, 28) * titleScale
    );

    const renderVsModelHero = (m: CompareModelColumn, isLeft: boolean) => {
      const rawAccent = isLeft
        ? theme.accent
        : isDark
        ? '#60A5FA'
        : theme.primary;
      const cardAccent = ensureReadableTextOnBg(rawAccent, surfaceBg, 3.6);
      const badgeBg = isLeft ? theme.accent : isDark ? '#2563EB' : theme.primary;
      const badgeTextCol = ensureReadableTextOnBg('#FFFFFF', badgeBg, 4.2);

      return (
        <div
          style={{
            background: surfaceBg,
            borderRadius: '24px',
            padding: isWide ? '18px 22px' : '22px 24px',
            border: `2.5px solid ${isLeft ? theme.accent : lineColor}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            boxShadow: isDark
              ? '0 14px 30px rgba(0,0,0,0.35)'
              : '0 10px 26px rgba(15,23,42,0.06)',
          }}
        >
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: '99px',
                background: badgeBg,
                color: badgeTextCol,
                fontSize: '13px',
                fontWeight: 900,
              }}
            >
              {m.rankBadge || (isLeft ? 'BEST 01' : 'BEST 02')}
            </span>
            <span
              style={{
                fontFamily: numberFontFamily,
                fontSize: '13px',
                fontWeight: 800,
                color: subColor,
              }}
            >
              {m.modelCode}
            </span>
          </div>

          <div style={{ height: isWide ? '92px' : '125px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {m.customImg ? (
              <img
                src={m.customImg}
                alt={m.modelName}
                style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
              />
            ) : (
              <ApplianceMiniVector
                title={`${cmp.boardTitle} ${m.modelName}`}
                accent={cardAccent}
                dark={isDark}
                heightPx={isWide ? 82 : 108}
              />
            )}
          </div>

          <div>
            <div style={{ fontSize: '14px', fontWeight: 900, color: cardAccent }}>{m.brand}</div>
            <div
              style={{
                fontFamily: headlineFontFamily,
                fontSize: isWide ? '24px' : '27px',
                fontWeight: 900,
                color: inkColor,
                letterSpacing: '-0.03em',
                lineHeight: 1.15,
                marginTop: '2px',
              }}
            >
              {m.modelName}
            </div>
          </div>

          <div
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '14px',
              background: isDark ? 'rgba(255,255,255,0.06)' : theme.surfaceTint,
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontFamily: numberFontFamily,
                fontSize: `${Math.round((isWide ? 24 : 26) * priceScale)}px`,
                fontWeight: 900,
                color: priceColor,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {m.salePriceText}
            </span>
            <span style={{ fontSize: '13.5px', fontWeight: 800, color: inkColor }}>
              {m.subMonthlyText}
            </span>
          </div>
        </div>
      );
    };

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('FLAGSHIP 1:1 RIVAL MATCH', { darkBg: isDark })}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 44px 14px' : '22px 42px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '12px' : '18px',
            zIndex: 2,
          }}
        >
          {/* 타이틀 */}
          <div style={{ textAlign: 'center' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '4px 16px',
                borderRadius: '99px',
                background: headerBg,
                color: headerOnText,
                fontSize: '13.5px',
                fontWeight: 900,
                marginBottom: '8px',
              }}
            >
              {cmp.vsHighlightLabel}
            </span>
            <h1
              data-pop-role="headline"
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                color: titleColor,
                margin: 0,
                letterSpacing: '-0.035em',
                lineHeight: 1.12,
              }}
            >
              {leftM.modelName} vs {rightM.modelName}
            </h1>
          </div>

          {/* 상단 양대 모델 히어로 카드 + 중앙 VS 배지 */}
          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '24px',
            }}
          >
            {renderVsModelHero(leftM, true)}
            {renderVsModelHero(rightM, false)}

            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
                color: '#FFFFFF',
                border: `3px solid ${theme.bg}`,
                boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: numberFontFamily,
                fontSize: '19px',
                fontWeight: 900,
                zIndex: 4,
              }}
            >
              VS
            </div>
          </div>

          {/* 중앙 5대 스펙 정면 대조 바 */}
          <div
            style={{
              background: surfaceBg,
              borderRadius: '22px',
              border: `1.5px solid ${lineColor}`,
              overflow: 'hidden',
            }}
          >
            {cmp.specRowLabels.map((rowTitle, rIdx) => {
              const lWin = leftM.winnerRows.includes(rIdx);
              const rWin = rightM.winnerRows.includes(rIdx);
              return (
                <div
                  key={rIdx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 148px 1fr',
                    alignItems: 'center',
                    padding: isWide ? '9px 18px' : '13px 20px',
                    borderTop: rIdx === 0 ? 'none' : `1px solid ${lineColor}`,
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      textAlign: 'center',
                      fontSize: isWide ? '14.5px' : '15.5px',
                      fontWeight: lWin ? 900 : 700,
                      color: lWin ? priceColor : inkColor,
                    }}
                  >
                    {lWin ? '★ ' : ''}
                    {leftM.specValues[rIdx]}
                  </div>
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '4px 8px',
                      borderRadius: '8px',
                      background: isDark ? 'rgba(255,255,255,0.08)' : theme.surfaceTint,
                      fontSize: '13px',
                      fontWeight: 900,
                      color: inkColor,
                    }}
                  >
                    {rowTitle}
                  </div>
                  <div
                    style={{
                      textAlign: 'center',
                      fontSize: isWide ? '14.5px' : '15.5px',
                      fontWeight: rWin ? 900 : 700,
                      color: rWin ? priceColor : inkColor,
                    }}
                  >
                    {rWin ? '★ ' : ''}
                    {rightM.specValues[rIdx]}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 하단 양측 추천 결론 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            {[leftM, rightM].map((m, idx) => (
              <div
                key={m.id}
                style={{
                  background: idx === 0 ? headerBg : isDark ? '#1E293B' : '#181C24',
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: isWide ? '12px 18px' : '16px 20px',
                }}
              >
                <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#FDE047', marginBottom: '3px' }}>
                  추천 대상 · {m.modelName}
                </div>
                <div style={{ fontSize: isWide ? '14.5px' : '15.5px', fontWeight: 800, lineHeight: 1.32, wordBreak: 'keep-all' }}>
                  “{m.recommendTarget}”
                </div>
              </div>
            ))}
          </div>
        </div>

        {renderFooter('실물 비교 상담 문의')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 4-A (가로 상단 홀더 매트릭스) & 시안 4-B (세로 스탠드 BEST 3 보드)]
     ═══════════════════════════════════════════════════════════════════ */
  const headPx = Math.round(
    calcHeadlineFontPx(cmp.boardTitle, isWide ? 42 : 44, 28) * titleScale
  );

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {/* 상단 타이틀 헤더 */}
      <header
        style={{
          background: headerBg,
          color: headerOnText,
          padding: isWide ? '18px 42px 16px' : '24px 38px 20px',
          borderBottom: `4px solid ${theme.gold}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          zIndex: 2,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <HimartOfficialCiSvg white={isDarkHexColor(headerBg)} heightPx={22} />
            <span style={{ fontSize: '15px', fontWeight: 900, opacity: 0.92 }}>
              {spec.store.branchName} · BEST 3 스펙 & 추천 가이드
            </span>
          </div>
          <h1
            data-pop-role="headline"
            style={{
              fontFamily: headlineFontFamily,
              fontSize: `${headPx}px`,
              fontWeight: 900,
              margin: 0,
              letterSpacing: '-0.035em',
              lineHeight: 1.1,
              wordBreak: 'keep-all',
            }}
          >
            {cmp.boardTitle}
          </h1>
          <div
            style={{
              fontSize: isWide ? '14.5px' : '15px',
              fontWeight: 600,
              opacity: 0.88,
              marginTop: '5px',
            }}
          >
            {cmp.boardSubtitle}
          </div>
        </div>

        <div
          style={{
            padding: '8px 16px',
            borderRadius: '14px',
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.25)',
            textAlign: 'center',
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 800, opacity: 0.85 }}>REAL RANKING</div>
          <div style={{ fontSize: '17px', fontWeight: 900, color: isDarkHexColor(headerBg) ? '#FDE047' : headerOnText }}>
            인기 TOP 3
          </div>
        </div>
      </header>

      {/* 본문: 3모델 카드 헤더 + 5행 스펙 매트릭스 + 3열 추천 대상 */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          padding: isWide ? '14px 36px 12px' : '18px 30px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isWide ? '10px' : '14px',
          zIndex: 2,
        }}
      >
        {/* 1단: 3열 모델 히어로 헤더 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isWide ? '148px 1fr 1fr 1fr' : '112px 1fr 1fr 1fr',
            gap: isWide ? '12px' : '10px',
            alignItems: 'stretch',
          }}
        >
          <div
            style={{
              background: isDark ? 'rgba(255,255,255,0.05)' : theme.surfaceTint,
              borderRadius: '18px',
              padding: '14px 12px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center',
              gap: '6px',
              border: `1.5px solid ${lineColor}`,
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 900, color: theme.accent }}>
              모델 & 혜택
            </span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: subColor, lineHeight: 1.35, wordBreak: 'keep-all' }}>
              매대 상단 순위 태그와 동일
            </span>
          </div>

          {cmp.models.map((m, idx) => {
            const isFirst = idx === 0;
            const chips = String(m.summaryChips || '')
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)
              .slice(0, 2);

            return (
              <div
                key={m.id}
                style={{
                  background: surfaceBg,
                  borderRadius: '18px',
                  padding: isWide ? '12px 16px' : '14px 12px',
                  border: isFirst
                    ? `2.5px solid ${theme.gold}`
                    : `1.5px solid ${lineColor}`,
                  boxShadow: isFirst
                    ? '0 10px 24px rgba(202,138,4,0.14)'
                    : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <RankCrownMedal rank={m.rankNum} size={isWide ? 42 : 38} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 900, color: theme.accent }}>
                      {m.brand} · {m.modelCode}
                    </div>
                    <div
                      style={{
                        fontFamily: headlineFontFamily,
                        fontSize: isWide ? '20px' : '18.5px',
                        fontWeight: 900,
                        color: inkColor,
                        letterSpacing: '-0.03em',
                        lineHeight: 1.15,
                        wordBreak: 'keep-all',
                      }}
                    >
                      {m.modelName}
                    </div>
                  </div>
                </div>

                {/* 제품 이미지 or 깔끔한 가전 벡터 아이콘 + 가격 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '12px',
                    background: isDark ? 'rgba(255,255,255,0.04)' : theme.bg,
                  }}
                >
                  <div style={{ height: isWide ? '56px' : '64px', display: 'flex', alignItems: 'center' }}>
                    {m.customImg ? (
                      <img
                        src={m.customImg}
                        alt={m.modelName}
                        style={{ maxHeight: '100%', maxWidth: '80px', objectFit: 'contain' }}
                      />
                    ) : (
                      <ApplianceMiniVector
                        title={`${cmp.boardTitle} ${m.modelName}`}
                        accent={isFirst ? theme.gold : theme.accent}
                        dark={isDark}
                        heightPx={isWide ? 50 : 56}
                      />
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontFamily: numberFontFamily,
                        fontSize: `${Math.round((isWide ? 22 : 20) * priceScale)}px`,
                        fontWeight: 900,
                        color: priceColor,
                        fontVariantNumeric: 'tabular-nums',
                        lineHeight: 1.05,
                      }}
                    >
                      {m.salePriceText}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 800, color: subColor, marginTop: '2px' }}>
                      {m.subMonthlyText}
                    </div>
                  </div>
                </div>

                {chips.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {chips.map((ch, cIdx) => (
                      <span
                        key={cIdx}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: isDark ? 'rgba(255,255,255,0.08)' : theme.surfaceTint,
                          color: inkColor,
                          fontSize: '11.5px',
                          fontWeight: 800,
                        }}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 2단: 5행 핵심 스펙 비교 매트릭스 */}
        <div
          style={{
            flex: 1,
            background: surfaceBg,
            borderRadius: '18px',
            border: `1.5px solid ${lineColor}`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-around',
          }}
        >
          {cmp.specRowLabels.map((label, rIdx) => (
            <div
              key={rIdx}
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: isWide ? '148px 1fr 1fr 1fr' : '112px 1fr 1fr 1fr',
                alignItems: 'center',
                borderTop: rIdx === 0 ? 'none' : `1px solid ${lineColor}`,
              }}
            >
              <div
                style={{
                  height: '100%',
                  padding: isWide ? '8px 14px' : '10px 10px',
                  background: isDark ? 'rgba(255,255,255,0.05)' : theme.surfaceTint,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  fontSize: isWide ? '13.5px' : '13px',
                  fontWeight: 900,
                  color: inkColor,
                  borderRight: `1px solid ${lineColor}`,
                  wordBreak: 'keep-all',
                }}
              >
                {label}
              </div>

              {cmp.models.map((m, cIdx) => {
                const isWin = m.winnerRows.includes(rIdx);
                return (
                  <div
                    key={m.id}
                    style={{
                      height: '100%',
                      padding: isWide ? '8px 14px' : '10px 10px',
                      borderLeft: cIdx === 0 ? 'none' : `1px solid ${lineColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      background: isWin
                        ? isDark
                          ? 'rgba(250,204,21,0.10)'
                          : 'rgba(230,0,18,0.05)'
                        : 'transparent',
                    }}
                  >
                    <span
                      style={{
                        fontSize: isWide ? '14.5px' : '14px',
                        fontWeight: isWin ? 900 : 700,
                        color: isWin ? priceColor : inkColor,
                        lineHeight: 1.3,
                        wordBreak: 'keep-all',
                      }}
                    >
                      {isWin ? '★ ' : ''}
                      {m.specValues[rIdx]}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* 3단: 하단 3열 "이런 고객님께 추천" 의사결정 결론 박스 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isWide ? '148px 1fr 1fr 1fr' : '112px 1fr 1fr 1fr',
            gap: isWide ? '12px' : '10px',
            alignItems: 'stretch',
          }}
        >
          <div
            style={{
              background: headerBg,
              color: headerOnText,
              borderRadius: '16px',
              padding: '12px 10px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '11.5px', fontWeight: 800, opacity: 0.85 }}>MATCHING</span>
            <span style={{ fontSize: '14.5px', fontWeight: 900, marginTop: '2px', wordBreak: 'keep-all' }}>
              이런 분께 추천!
            </span>
          </div>

          {cmp.models.map((m, idx) => (
            <div
              key={m.id}
              style={{
                background: idx === 0 ? headerBg : isDark ? '#1E2432' : '#181C24',
                color: '#FFFFFF',
                borderRadius: '16px',
                padding: isWide ? '12px 16px' : '14px 12px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#FDE047' }}>
                추천 {idx + 1} · {m.modelName}
              </div>
              <div
                style={{
                  fontSize: isWide ? '14px' : '13.5px',
                  fontWeight: 800,
                  lineHeight: 1.32,
                  wordBreak: 'keep-all',
                }}
              >
                {m.recommendTarget}
              </div>
              {!isWide && m.recommendReason && (
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'rgba(255,255,255,0.76)',
                    lineHeight: 1.3,
                    marginTop: '2px',
                    wordBreak: 'keep-all',
                  }}
                >
                  → {m.recommendReason}
                </div>
              )}
            </div>
          ))}
        </div>

        <div
          style={{
            fontSize: '12.5px',
            fontWeight: 700,
            color: subColor,
            textAlign: 'right',
          }}
        >
          {cmp.bottomNotice}
        </div>
      </div>

      {renderFooter('스펙 비교 · 맞춤 추천 문의')}
    </article>
  );
};

export default StorePopArtboardCompare;
