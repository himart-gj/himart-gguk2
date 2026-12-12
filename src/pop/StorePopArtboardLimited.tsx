import React from 'react';
import { ensureReadableTextOnBg, isMeaningfulPopValue } from './storePopPaletteAndTypo';
import {
  calcHeadlineFontPx,
  calcHeroPriceFontPx,
  formatManwonDisplay,
  parseManwonNumber,
} from './storePopStudioConfig';
import {
  ArtboardSharedCtx,
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
  VoucherBarcodeSvg,
} from './StorePopVectorParts';

export const StorePopArtboardLimited: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    inkColor,
    subColor,
    lineColor,
    baseBoardStyle,
    interactive,
    thumbnailMode,
    makeEdProps,
    renderMasthead,
    renderFooter,
    renderTicketNotches,
  } = ctx;

  const variant = spec.limitedVariant || 'A';
  const s = spec.single;


  const isSubSingle = spec.singleSaleKind === 'sub';
  const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * ctx.titleScale;
  const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * ctx.priceScale;
  const formatSingleHeroPrice = (raw: string): { prefix: string; num: string; unit: string } => {
    const clean = String(raw || '').trim();
    if (!clean || !isMeaningfulPopValue(clean)) {
      return thumbnailMode
        ? isSubSingle
          ? { prefix: '월 ', num: '42,900', unit: '원' }
          : { prefix: '', num: '249', unit: '만원' }
        : { prefix: '', num: '', unit: '' };
    }
    if (isSubSingle) {
      const stripped = clean.replace(/월|\s|원|만/g, '').replace(/,/g, '');
      const n = parseFloat(stripped);
      if (Number.isFinite(n) && n >= 500) {
        return { prefix: '월 ', num: Math.round(n).toLocaleString('ko-KR'), unit: '원' };
      }
      if (Number.isFinite(n) && n > 0) {
        return { prefix: '월 ', num: String(n), unit: '만원' };
      }
      return { prefix: clean.startsWith('월') ? '' : '월 ', num: clean.replace(/^월\s*/, ''), unit: '' };
    }
    return { prefix: '', num: formatManwonDisplay(clean), unit: '만원' };
  };
  const heroParts = formatSingleHeroPrice(s.finalPrice);
  const baseParts = isMeaningfulPopValue(s.basePrice) ? formatSingleHeroPrice(s.basePrice) : { prefix: '', num: '', unit: '' };

  const nBase = parseManwonNumber(s.basePrice);
  const nFin = parseManwonNumber(s.finalPrice);
  const dispFinalNum = heroParts.num ? `${heroParts.prefix}${heroParts.num}` : '';
  const hasPriceText = Boolean(dispFinalNum);
  const dispPriceUnit = heroParts.unit;
  const dispBaseNum = baseParts.num ? `${baseParts.prefix}${baseParts.num}${baseParts.unit}` : '';
  const showPriceUnit = Boolean(dispFinalNum && dispPriceUnit);
  const hasModelInfo = Boolean(isMeaningfulPopValue(s.brandCat) || isMeaningfulPopValue(s.modelCode) || thumbnailMode);

  const diffAmt =
    !isSubSingle && Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin && nFin > 0
      ? Math.round((nBase - nFin) * 10) / 10
      : thumbnailMode && !isSubSingle
      ? 50
      : 0;

  const discPct =
    !isSubSingle && Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin && nBase > 0 && nFin > 0
      ? Math.round(((nBase - nFin) / nBase) * 100)
      : thumbnailMode && !isSubSingle
      ? 20
      : 0;

  const saveLabel =
    (isMeaningfulPopValue(s.saveOverride) ? s.saveOverride : '') ||
    (diffAmt > 0 ? `-${diffAmt}만원 파격혜택` : isSubSingle ? `${spec.salesCalc.subPeriod}개월 가전구독` : '');

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 프라이빗 VIP 바우처 (좌측 수직 블랙·골드 스파인 + 바코드 타공 특가권)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 110 : 134, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 58 : 70, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: theme.bg,
          color: inkColor,
          flexDirection: 'row',
        }}
      >
        {/* 좌측 수직 블랙·골드 VIP 스파인 */}
        <aside
          style={{
            width: isWide ? '52px' : '58px',
            background: theme.primary,
            color: '#FDE68A',
            borderRight: `3px solid ${theme.gold}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '24px 0',
            flexShrink: 0,
            zIndex: 4,
          }}
        >
          <span style={{ fontSize: '14px', fontWeight: 900, color: '#FFE600' }}>★</span>
          <span
            style={{
              writingMode: 'vertical-rl',
              fontFamily: 'Inter, sans-serif',
              fontSize: '12.5px',
              fontWeight: 900,
              letterSpacing: '0.26em',
              color: '#FDE68A',
            }}
          >
            PRIVATE VIP VOUCHER · SPECIAL PRICE
          </span>
          <span style={{ fontSize: '14px', fontWeight: 900, color: '#FFE600' }}>★</span>
        </aside>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {renderMasthead(`${theme.en} · VIP VOUCHER`, { rightColor: theme.accent })}

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              flex: 1,
              minHeight: 0,
              padding: isWide ? '16px 44px 14px' : '22px 44px 18px',
              display: isWide ? 'grid' : 'flex',
              flexDirection: 'column',
              gridTemplateColumns: isWide ? '54% 46%' : undefined,
              gridTemplateRows: isWide ? '1fr auto' : undefined,
              gap: isWide ? '14px 28px' : undefined,
            }}
          >
            <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <span
                  {...makeEdProps('single', 'stockBadge')}
                  style={{
                    background: theme.primary,
                    color: '#FFE600',
                    fontSize: '14.5px',
                    fontWeight: 900,
                    padding: '5px 15px',
                    borderRadius: '6px',
                  }}
                >
                  {s.stockBadge}
                </span>
                <span
                  {...makeEdProps('single', 'kicker')}
                  style={{ fontSize: '15px', fontWeight: 900, color: theme.accent }}
                >
                  {s.kicker}
                </span>
              </div>

              <h1
                data-pop-role="headline"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.04,
                  letterSpacing: '-0.046em',
                  color: '#111827',
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline}
              </h1>

              {hasModelInfo && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: '#475569' }}>
                    {s.brandCat || (thumbnailMode ? 'VIP 배정 모델' : interactive ? '브랜드 · 품목' : '')}
                  </span>
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '16.5px', fontWeight: 900, color: theme.accent }}
                  >
                    {s.modelCode || (thumbnailMode ? 'VIP-02' : interactive ? '모델코드' : '')}
                  </code>
                </div>
              )}
            </div>

            <div
              style={
                isWide
                  ? {
                      gridColumn: 2,
                      gridRow: '1 / 3',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }
                  : {
                      flex: 1,
                      minHeight: 0,
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '10px 0',
                    }
              }
            >
              <div
                style={{
                  position: 'absolute',
                  width: isWide ? '340px' : '400px',
                  height: isWide ? '340px' : '400px',
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 72%)`,
                }}
              />
              {s.customImg ? (
                <img
                  data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '395px' : '400px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 2,
                    filter: 'drop-shadow(0 24px 34px rgba(15,23,42,0.24))',
                  }}
                />
              ) : (
                <EmptyProductStagePrompt
                  interactive={interactive}
                  thumbnailMode={thumbnailMode}
                  accentColor={theme.accent}
                />
              )}
            </div>

            {/* 하단 바코드 절취 VIP 바우처 */}
            <div
              style={{
                ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
                position: 'relative',
                background: ctx.surfaceBg,
                borderRadius: '20px',
                border: '2.5px solid #111318',
                padding: isWide ? '16px 26px' : '20px 28px',
                boxShadow: '0 16px 34px rgba(15,23,42,0.12)',
              }}
            >
              {renderTicketNotches('#111318', '#FAF8F4')}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '10px',
                  borderBottom: '1.5px dashed #CBD5E1',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '17.5px',
                      fontWeight: 900,
                      padding: '4px 13px',
                      borderRadius: '6px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {saveLabel}
                  </span>
                  {dispBaseNum && (
                    <span
                      style={{
                        fontSize: '17.5px',
                        fontWeight: 800,
                        color: subColor,
                        textDecoration: 'line-through',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                    </span>
                  )}
                </div>
                <div style={{ width: '92px', flexShrink: 0 }}>
                  <VoucherBarcodeSvg color="#111318" />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  marginTop: '10px',
                  gap: '12px',
                }}
              >
                <div>
                  <span style={{ display: 'block', fontSize: '17px', fontWeight: 900, color: '#111318' }}>
                    VIP 바우처 특별행사가
                  </span>
                  <div
                    {...makeEdProps('single', 'benefit')}
                    style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', marginTop: '3px', lineHeight: 1.3 }}
                  >
                    {s.benefit}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: theme.accent, flexShrink: 0 }}>
                  <span
                    data-pop-role="hero-price"
                    {...makeEdProps('single', 'finalPrice')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: hasPriceText || thumbnailMode ? `${heroFontPx}px` : '50px',
                      whiteSpace: 'nowrap',
                      fontWeight: 900,
                      lineHeight: 0.86,
                      letterSpacing: '-0.052em',
                      fontVariantNumeric: 'tabular-nums',
                      opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                    }}
                  >
                    {dispFinalNum}
                  </span>
                  {showPriceUnit && (
                    <span style={{ fontSize: isWide ? '33px' : '38px', fontWeight: 900, color: '#111318' }}>
                      {dispPriceUnit}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {renderFooter('바우처 특가 문의', false)}
        </div>
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 자이언트 사선 슬래시 (대각선 컬러 슬래시 + 82px 타이틀 + 150px 행사가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 124 : 150, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 66 : 82, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={baseBoardStyle}
      >
        {/* 대각선 컬러 슬래시 기하학 배경 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '-120px',
            top: '22%',
            width: '620px',
            height: '380px',
            transform: 'rotate(-16deg)',
            background: `linear-gradient(135deg, ${theme.surfaceTint} 0%, ${theme.aura} 100%)`,
            borderLeft: `10px solid ${theme.accent}`,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {renderMasthead(`${theme.en} · GIANT SLASH DEAL`, { rightColor: theme.accent })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 50px 14px' : '24px 50px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '12px 34px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('single', 'stockBadge')}
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 900,
                  padding: '5px 15px',
                  borderRadius: '6px',
                  transform: 'skewX(-8deg)',
                }}
              >
                ⚡ {s.stockBadge}
              </span>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{ fontSize: '15.5px', fontWeight: 900, color: theme.primary }}
              >
                {s.kicker}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${headFontPx}px`,
                fontWeight: 900,
                lineHeight: 1.01,
                letterSpacing: '-0.05em',
                color: '#0F172A',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            {hasModelInfo && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15.5px', fontWeight: 800, color: '#334155' }}>
                  {s.brandCat || (thumbnailMode ? '인기 집중특가 모델' : interactive ? '브랜드 · 품목' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900, color: theme.accent }}
                >
                  {s.modelCode || (thumbnailMode ? 'HOT-03' : interactive ? '모델코드' : '')}
                </code>
                {specList.length > 0 && (
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>
                    · {specList.join(' · ')}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 오픈 무대 + 원형 혜택 스탬프 */}
          <div
            style={
              isWide
                ? {
                    gridColumn: 2,
                    gridRow: '1 / 3',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }
                : {
                    flex: 1,
                    minHeight: 0,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '10px 0',
                  }
            }
          >
            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '415px' : '425px',
                  maxWidth: '94%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 26px 36px rgba(15,23,42,0.26))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                accentColor={theme.accent}
              />
            )}

            {(diffAmt > 0 || discPct > 0) && (
              <div
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '10px',
                  width: '124px',
                  height: '124px',
                  borderRadius: '50%',
                  background: theme.primary,
                  color: '#FFE600',
                  border: `4px solid ${theme.accent}`,
                  boxShadow: '0 16px 30px rgba(15,23,42,0.28)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: 'rotate(8deg)',
                  zIndex: 3,
                }}
              >
                <span style={{ fontSize: '11.5px', fontWeight: 900, color: '#FFFFFF' }}>즉시 체감혜택</span>
                <b style={{ fontFamily: 'Inter, sans-serif', fontSize: '28px', fontWeight: 900, lineHeight: 1.05 }}>
                  {diffAmt > 0 ? `-${diffAmt}만` : `-${discPct}%`}
                </b>
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FDE68A' }}>HOT DEAL</span>
              </div>
            )}
          </div>

          {/* 하단 무박스 극태 행사가 존 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              paddingTop: '14px',
              borderTop: `5px solid #0F172A`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '20px', fontWeight: 900, color: '#0F172A' }}>
                  선착순 최종 특가가
                </span>
                <span
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '18.5px',
                    fontWeight: 900,
                    padding: '4px 14px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {saveLabel}
                </span>
              </div>
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '18.5px',
                    fontWeight: 800,
                    color: '#64748B',
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    marginTop: '4px',
                  }}
                >
                  {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              <div
                {...makeEdProps('single', 'benefit')}
                style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748B', marginTop: '4px', lineHeight: 1.3 }}
              >
                {s.benefit} ({s.period})
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: theme.accent, flexShrink: 0 }}>
              <span
                data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: hasPriceText || thumbnailMode ? `${heroFontPx}px` : '56px',
                  whiteSpace: 'nowrap',
                  fontWeight: 900,
                  lineHeight: 0.83,
                  letterSpacing: '-0.056em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {dispFinalNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: '#0F172A' }}>
                  {dispPriceUnit}
                </span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('긴급특가 문의', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 하이볼티지 풀컬러 페스타 (풀블리드 비비드 시즌 컬러 + 순백색 쇼케이스 카드)
     - 기존 중복 올다크 시안을 완전 폐기하고 매장 멀리서도 단번에 눈에 띄는 풀컬러 페스타 포스터로 재탄생
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 116 : 140, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 62 : 74, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: `linear-gradient(155deg, ${theme.accent} 0%, ${theme.primary} 92%)`,
          color: '#FFFFFF',
        }}
      >
        {/* 상단 페스타 헤더 */}
        {renderMasthead(`${theme.en} · FESTA SPECIAL`, {
          darkBg: true,
          rightColor: '#FFE600',
          noBorder: true,
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '10px 48px 16px' : '14px 46px 18px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '53% 47%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '14px 30px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : { textAlign: 'center' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: isWide ? 'flex-start' : 'center',
                gap: '10px',
                marginBottom: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span
                {...makeEdProps('single', 'stockBadge')}
                style={{
                  background: theme.gold,
                  color: '#0F172A',
                  fontSize: '15px',
                  fontWeight: 900,
                  padding: '5px 16px',
                  borderRadius: '99px',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
                }}
              >
                🔥 {s.stockBadge}
              </span>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 900,
                  padding: '5px 14px',
                  borderRadius: '99px',
                  border: '1px solid rgba(255,255,255,0.28)',
                }}
              >
                {s.kicker}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${headFontPx}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.046em',
                color: '#FFFFFF',
                wordBreak: 'keep-all',
                textShadow: '0 6px 20px rgba(0,0,0,0.22)',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: '15.5px',
                fontWeight: 700,
                color: 'rgba(255,255,255,0.9)',
                marginTop: '8px',
              }}
            >
              {s.lead}
            </div>
          </div>

          {/* 순백색 플로팅 제품 쇼케이스 카드 (어두운 배경과 겹치지 않고 실사가 100% 선명 돌출) */}
          <div
            style={
              isWide
                ? {
                    gridColumn: 2,
                    gridRow: '1 / 3',
                    background: ctx.surfaceBg,
                    color: '#0F172A',
                    borderRadius: '28px',
                    padding: '18px',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 24px 50px rgba(0,0,0,0.34)',
                  }
                : {
                    flex: 1,
                    minHeight: 0,
                    margin: '12px 0',
                    background: ctx.surfaceBg,
                    color: '#0F172A',
                    borderRadius: '28px',
                    padding: '16px 20px',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 22px 46px rgba(0,0,0,0.28)',
                  }
            }
          >
            {hasModelInfo && (
              <div
                style={{
                  alignSelf: 'stretch',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '8px',
                  borderBottom: '1.5px solid #E2E8F0',
                  marginBottom: '8px',
                  gap: '8px',
                }}
              >
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14px', fontWeight: 800, color: '#475569' }}>
                  {s.brandCat || (thumbnailMode ? '페스타 주력 가전' : interactive ? '브랜드 · 품목' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: theme.accent }}
                >
                  {s.modelCode || (thumbnailMode ? 'FESTA-04' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}

            <div style={{ flex: 1, minHeight: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {s.customImg ? (
                <img
                  data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '370px' : '350px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 20px 28px rgba(15,23,42,0.2))',
                  }}
                />
              ) : (
                <EmptyProductStagePrompt
                  interactive={interactive}
                  thumbnailMode={thumbnailMode}
                  accentColor={theme.accent}
                />
              )}
            </div>
          </div>

          {/* 하단 다크·네온골드 페스타 빅프라이스 바 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: theme.primary,
              color: '#FFFFFF',
              borderRadius: '22px',
              border: '2px solid rgba(255,230,0,0.55)',
              padding: isWide ? '16px 26px' : '20px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.32)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-block',
                  background: theme.gold,
                  color: '#0B0F19',
                  fontSize: '18.5px',
                  fontWeight: 900,
                  padding: '4px 14px',
                  borderRadius: '8px',
                  marginBottom: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                {saveLabel}
              </span>
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '17.5px',
                    fontWeight: 700,
                    color: 'rgba(255,255,255,0.72)',
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              <div
                {...makeEdProps('single', 'benefit')}
                style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.82)', marginTop: '4px', lineHeight: 1.3 }}
              >
                {s.benefit}
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: '#FFE600' }}>
                페스타 최종 행사가
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: '#FFE600' }}>
                <span
                  data-pop-role="hero-price"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasPriceText || thumbnailMode ? `${heroFontPx}px` : '52px',
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.85,
                    letterSpacing: '-0.054em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.32 : 0,
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '34px' : '40px', fontWeight: 900, color: '#FFFFFF' }}>
                    {dispPriceUnit}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('페스타 특가 문의', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 메가 도어버스터 볼트 (긴급 도어버스터 헤더 + 듀얼 헤일로 + 풀블리드 네온골드 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  const aHeroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 118 : 144, 14) * priceSectorScale));
  const aHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 62 : 76, 12) * headSectorScale));

  return (
    <article
      className="store-pop-artboard"
      style={baseBoardStyle}
    >
      {/* 상단 도어버스터 긴급 바 */}
      <header
        style={{
          background: theme.primary,
          color: '#FFFFFF',
          borderBottom: `4px solid ${theme.accent}`,
          padding: isWide ? '16px 48px' : '20px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <HimartOfficialCiSvg white heightPx={26} />
          <span
            {...makeEdProps('store', 'branchName')}
            style={{
              fontSize: '18px',
              fontWeight: 900,
              paddingLeft: '12px',
              borderLeft: '1.5px solid rgba(255,255,255,0.35)',
            }}
          >
            {spec.store.branchName}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            {...makeEdProps('single', 'kicker')}
            style={{ fontSize: '13.5px', fontWeight: 900, letterSpacing: '0.08em', color: '#FFE600' }}
          >
            {s.kicker}
          </span>
          <span
            {...makeEdProps('single', 'stockBadge')}
            style={{
              background: theme.accent,
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 900,
              padding: '6px 15px',
              borderRadius: '6px',
            }}
          >
            {s.stockBadge}
          </span>
        </div>
      </header>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '18px 48px' : '26px 48px 18px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '52% 48%' : undefined,
          alignItems: 'center',
          gap: isWide ? '28px' : undefined,
        }}
      >
        <div style={{ width: '100%' }}>
          <div
            {...makeEdProps('single', 'lead')}
            style={{ fontSize: '16px', fontWeight: 800, color: theme.accent, marginBottom: '6px' }}
          >
            {s.lead}
          </div>

          <h1
            data-pop-role="headline"
            {...makeEdProps('single', 'headline')}
            style={{
              fontSize: `${aHeadPx}px`,
              fontWeight: 900,
              lineHeight: 1.03,
              letterSpacing: '-0.048em',
              color: '#0F172A',
              wordBreak: 'keep-all',
            }}
          >
            {s.headline}
          </h1>

          {hasModelInfo && (
            <div
              style={{
                marginTop: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 16px',
                borderRadius: '10px',
                background: ctx.surfaceBg,
                border: '1.5px solid #CBD5E1',
                flexWrap: 'wrap',
              }}
            >
              <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: '#334155' }}>
                {s.brandCat || (thumbnailMode ? '선착순 특가 주력가전' : interactive ? '브랜드 · 품목' : '')}
              </span>
              <code
                {...makeEdProps('single', 'modelCode')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900, color: theme.accent }}
              >
                {s.modelCode || (thumbnailMode ? 'DOOR-01' : interactive ? '모델코드' : '')}
              </code>
              {specList.length > 0 && (
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748B' }}>
                  | {specList.join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>

        {/* 듀얼 원형 헤일로 실사 스테이지 */}
        <div
          style={{
            flex: 1,
            width: '100%',
            minHeight: 0,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: isWide ? 0 : '12px 0',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: isWide ? '350px' : '420px',
              height: isWide ? '350px' : '420px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.surfaceTint} 0%, ${theme.aura} 52%, rgba(255,255,255,0) 72%)`,
              border: `1.5px dashed ${lineColor}`,
            }}
          />
          {s.customImg ? (
            <img
              data-pop-role="product-img"
              src={s.customImg}
              alt={s.modelCode || '제품 실사'}
              style={{
                maxHeight: isWide ? '365px' : '410px',
                maxWidth: '92%',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 24px 34px rgba(15,23,42,0.25))',
              }}
            />
          ) : (
            <EmptyProductStagePrompt
              interactive={interactive}
              thumbnailMode={thumbnailMode}
              accentColor={theme.accent}
            />
          )}
        </div>
      </div>

      {/* 하단 풀블리드 다크·네온골드 프라이스 볼트 */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          background: theme.primary,
          color: '#FFFFFF',
          borderTop: `6px solid ${theme.accent}`,
          padding: isWide ? '16px 48px' : '22px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span
              style={{
                background: theme.accent,
                color: '#FFFFFF',
                fontSize: '21px',
                fontWeight: 900,
                padding: '5px 16px',
                borderRadius: '8px',
                whiteSpace: 'nowrap',
              }}
            >
              {saveLabel}
            </span>
            {dispBaseNum && (
              <span
                style={{
                  fontSize: '19px',
                  fontWeight: 700,
                  color: '#94A3B8',
                  textDecoration: 'line-through',
                  whiteSpace: 'nowrap',
                }}
              >
                {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
              </span>
            )}
          </div>
          <div
            {...makeEdProps('single', 'benefit')}
            style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.84)' }}
          >
            {s.benefit} · 행사기간: <span {...makeEdProps('single', 'period')}>{s.period}</span>
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <span style={{ display: 'block', fontSize: '17.5px', fontWeight: 900, color: '#FFE600' }}>
            선착순 도어버스터 행사가
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
            <span
              data-pop-role="hero-price"
              {...makeEdProps('single', 'finalPrice')}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: hasPriceText || thumbnailMode ? `${aHeroPx}px` : '54px',
                whiteSpace: 'nowrap',
                fontWeight: 900,
                lineHeight: 0.84,
                letterSpacing: '-0.055em',
                fontVariantNumeric: 'tabular-nums',
                opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.32 : 0,
              }}
            >
              {dispFinalNum}
            </span>
            {showPriceUnit && (
              <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: '#FFFFFF' }}>
                {dispPriceUnit}
              </span>
            )}
          </div>
        </div>
      </div>

      {renderFooter('한정특가 문의', true)}
    </article>
  );
};
