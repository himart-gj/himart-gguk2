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
  SignatureEditorialSeal,
} from './StorePopVectorParts';

const AtelierFrameOverlay: React.FC<{ lineColor: string; markColor: string }> = ({
  lineColor,
  markColor,
}) => (
  <div
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: '14px',
      border: `1px solid ${lineColor}`,
      pointerEvents: 'none',
      zIndex: 1,
    }}
  >
    <span style={{ position: 'absolute', top: '-1px', left: '-1px', width: '16px', height: '16px', borderTop: `2.5px solid ${markColor}`, borderLeft: `2.5px solid ${markColor}` }} />
    <span style={{ position: 'absolute', top: '-1px', right: '-1px', width: '16px', height: '16px', borderTop: `2.5px solid ${markColor}`, borderRight: `2.5px solid ${markColor}` }} />
    <span style={{ position: 'absolute', bottom: '-1px', left: '-1px', width: '16px', height: '16px', borderBottom: `2.5px solid ${markColor}`, borderLeft: `2.5px solid ${markColor}` }} />
    <span style={{ position: 'absolute', bottom: '-1px', right: '-1px', width: '16px', height: '16px', borderBottom: `2.5px solid ${markColor}`, borderRight: `2.5px solid ${markColor}` }} />
  </div>
);

export const StorePopArtboardEveryday: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    isDark,
    surfaceBg,
    inkColor,
    subColor,
    lineColor,
    baseBoardStyle,
    ornamentLayer,
    interactive,
    thumbnailMode,
    makeEdProps,
    renderMasthead,
    renderFooter,
    renderTicketNotches,
  } = ctx;

  const variant = spec.everydayVariant || 'A';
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
      ? 40
      : 0;

  const autoSave =
    (isMeaningfulPopValue(s.saveOverride) ? s.saveOverride : '') ||
    (diffAmt > 0 ? `-${diffAmt}만원 특별혜택` : isSubSingle && isMeaningfulPopValue(s.finalPrice) ? `${spec.salesCalc.subPeriod}개월 가전구독` : '');

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 스위스 자이언트 포스터 (무박스 · 초극태 메인 타이틀 + 146px 오픈 행사가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 120 : 146, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 64 : 78, 12) * headSectorScale));

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead(`${theme.en} · SWISS HERO EDITION`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 50px 14px' : '24px 50px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '12px 34px' : undefined,
          }}
        >
          {/* 상단: 초대형 메인 타이틀 중심 ("이게 뭐야" 직관 전달) */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '15.5px',
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                  color: theme.accent,
                  textTransform: 'uppercase',
                }}
              >
                ● {s.kicker}
              </span>
              <span
                {...makeEdProps('single', 'period')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: subColor,
                }}
              >
                {s.period}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${headFontPx}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.048em',
                color: ctx.titleColor,
                marginTop: '10px',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: subColor,
                marginTop: '8px',
                lineHeight: 1.35,
              }}
            >
              {s.lead}
            </div>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '12px',
                  paddingTop: '10px',
                  borderTop: `1.5px solid ${inkColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span
                    {...makeEdProps('single', 'brandCat')}
                    style={{
                      fontSize: '15.5px',
                      fontWeight: 800,
                      color: s.brandCat ? inkColor : subColor,
                    }}
                  >
                    {s.brandCat || (thumbnailMode ? '삼성 · LG 주력 모델' : interactive ? '브랜드 · 품목명' : '')}
                  </span>
                  {specList.length > 0 && (
                    <span style={{ fontSize: '13px', fontWeight: 700, color: subColor }}>
                      | {specList.join(' · ')}
                    </span>
                  )}
                </div>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '17px',
                    fontWeight: 900,
                    color: s.modelCode ? theme.accent : subColor,
                  }}
                >
                  {s.modelCode || (thumbnailMode ? 'MODEL-01' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 중단 / 우측: 오픈 갤러리 실사 스테이지 */}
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
                width: isWide ? '390px' : '450px',
                height: isWide ? '390px' : '450px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.surfaceTint} 0%, ${theme.aura} 45%, rgba(255,255,255,0) 72%)`,
              }}
            />
            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '410px' : '430px',
                  maxWidth: '94%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 24px 36px rgba(15,23,42,0.22))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={isDark}
                accentColor={theme.accent}
              />
            )}

            {spec.signature.editorialSeal && (
              <div style={{ position: 'absolute', right: '6px', top: '6px', zIndex: 3 }}>
                <SignatureEditorialSeal
                  color={ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 3.8)}
                  sub={theme.sealSub}
                  badgeText={diffAmt > 0 ? `-${diffAmt}만` : 'BEST'}
                />
              </div>
            )}
          </div>

          {/* 하단: 무박스 초극태 행사가 + 혜택금액 ("얼마야" 직관 집중) */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              paddingTop: '14px',
              borderTop: `4.5px solid ${inkColor}`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '20px', fontWeight: 900, color: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 4.2), letterSpacing: '-0.02em' }}>
                  최대 혜택 행사가
                </span>
                {autoSave && (
                  <span
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '19px',
                      fontWeight: 900,
                      padding: '5px 14px',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {autoSave}
                  </span>
                )}
              </div>
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '18.5px',
                    fontWeight: 800,
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                    marginTop: '5px',
                  }}
                >
                  {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: subColor,
                    marginTop: '4px',
                    lineHeight: 1.3,
                  }}
                >
                  ※ {s.benefit}
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: '6px',
                color: theme.accent,
                flexShrink: 0,
              }}
            >
              <span
                data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: hasPriceText || thumbnailMode ? `${heroFontPx}px` : '56px',
                  whiteSpace: 'nowrap',
                  fontWeight: 900,
                  lineHeight: 0.84,
                  letterSpacing: '-0.055em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {dispFinalNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: ctx.titleColor }}>
                  {dispPriceUnit}
                </span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('주력상품 상담')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 투톤 컬러블록 쇼윈도 (상단 진한 시즌 컬러 벽면 + 하단 화이트 빅프라이스 데크)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 114 : 138, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 60 : 72, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={baseBoardStyle}
      >
        <div
          aria-hidden="true"
          style={
            isWide
              ? {
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(135deg, ${theme.primary} 0%, #0D1322 65%, ${theme.primary} 100%)`,
                  zIndex: 0,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: '53%',
                  background: `linear-gradient(165deg, ${theme.primary} 0%, #0C1220 75%, ${theme.primary} 100%)`,
                  zIndex: 0,
                }
          }
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '6px',
              background: `linear-gradient(90deg, ${theme.accent} 0%, ${theme.gold} 100%)`,
            }}
          />
        </div>

        {renderMasthead(`${theme.en} · COLORBLOCK SHOWCASE`, {
          darkBg: true,
          rightColor: '#FDE68A',
          noBorder: true,
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 48px 16px' : '18px 48px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '14px 32px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  background: theme.gold,
                  color: '#0F172A',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  padding: '5px 15px',
                  borderRadius: '99px',
                }}
              >
                {s.kicker}
              </span>
              <span
                {...makeEdProps('single', 'period')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: 'rgba(255,255,255,0.8)',
                }}
              >
                {s.period}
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
                color: '#FFFFFF',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: '15.5px',
                fontWeight: 700,
                color: 'rgba(255,255,255,0.82)',
                marginTop: '8px',
              }}
            >
              {s.lead}
            </div>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 15px',
                  borderRadius: '99px',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  alignSelf: 'flex-start',
                  flexWrap: 'wrap',
                }}
              >
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#F8FAFC' }}>
                  {s.brandCat || (thumbnailMode ? '프리미엄 추천 모델' : interactive ? '브랜드 · 품목' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: '#FDE68A' }}
                >
                  {s.modelCode || (thumbnailMode ? 'SHOW-02' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 컬러블록 경계를 가로지르는 오버랩 실사 무대 */}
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
                    background: 'rgba(255,255,255,0.96)',
                    borderRadius: '26px',
                    padding: '18px',
                    boxShadow: '0 24px 48px rgba(0,0,0,0.34)',
                  }
                : {
                    flex: 1,
                    minHeight: 0,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '8px 0',
                  }
            }
          >
            <div
              style={{
                position: 'absolute',
                width: isWide ? '340px' : '420px',
                height: isWide ? '340px' : '420px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.surfaceTint} 0%, rgba(255,255,255,0) 70%)`,
              }}
            />
            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '410px' : '420px',
                  maxWidth: '94%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 26px 36px rgba(15,23,42,0.28))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={!isWide}
                accentColor={theme.accent}
              />
            )}
          </div>

          {/* 하단 순백색 고대비 빅프라이스 데크 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: surfaceBg,
              borderRadius: '22px',
              border: `2.5px solid ${theme.primary}`,
              borderTop: `7px solid ${theme.accent}`,
              padding: isWide ? '16px 26px' : '20px 28px',
              boxShadow: '0 18px 36px rgba(15,23,42,0.14)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '19px', fontWeight: 900, color: theme.primary }}>
                  특별 혜택 행사가
                </span>
                {autoSave && (
                  <span
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '17.5px',
                      fontWeight: 900,
                      padding: '4px 13px',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {autoSave}
                  </span>
                )}
              </div>
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '17.5px',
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
              {isMeaningfulPopValue(s.benefit) && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', marginTop: '4px', lineHeight: 1.3 }}
                >
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: theme.accent, flexShrink: 0 }}>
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
                  opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {dispFinalNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: isWide ? '34px' : '40px', fontWeight: 900, color: '#0F172A' }}>
                  {dispPriceUnit}
                </span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('추천모델 상담', isWide)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 센터 포커스 시그니처 배너 (중앙 대칭 초대형 타이틀 + 풀폭 다크·네온골드 프라이스 독)
     - 기존 작은 2열 스펙 박스 구도를 폐기하고 멀리서도 타이틀과 행사가가 정면으로 꽂히는 백화점 히어로 배너형
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 116 : 142, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 62 : 74, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={baseBoardStyle}
      >
        {/* 상단 시그니처 액센트 스트립 */}
        <header
          style={{
            background: theme.accent,
            color: '#FFFFFF',
            padding: isWide ? '15px 48px' : '18px 48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <HimartOfficialCiSvg white heightPx={25} />
            <span
              {...makeEdProps('store', 'branchName')}
              style={{
                fontSize: '17.5px',
                fontWeight: 900,
                paddingLeft: '12px',
                borderLeft: '1.5px solid rgba(255,255,255,0.45)',
              }}
            >
              {spec.store.branchName}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              {...makeEdProps('single', 'kicker')}
              style={{
                background: theme.gold,
                color: '#0F172A',
                fontSize: '14px',
                fontWeight: 900,
                padding: '5px 14px',
                borderRadius: '99px',
              }}
            >
              {s.kicker}
            </span>
            <span
              {...makeEdProps('single', 'period')}
              style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: '#FFFFFF' }}
            >
              {s.period}
            </span>
          </div>
        </header>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 48px 14px' : '24px 48px 18px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '14px 32px' : undefined,
          }}
        >
          {/* 중앙 대칭 초대형 타이틀 블록 */}
          <div
            style={
              isWide
                ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }
                : { textAlign: 'center' }
            }
          >
            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: '16px',
                fontWeight: 800,
                color: theme.accent,
                marginBottom: '6px',
              }}
            >
              {s.lead}
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${headFontPx}px`,
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.048em',
                color: '#0F172A',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            {(hasModelInfo || specList.length > 0) && (
              <div
                style={{
                  marginTop: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: isWide ? 'flex-start' : 'center',
                  gap: '10px',
                  padding: '6px 16px',
                  borderRadius: '99px',
                  background: surfaceBg,
                  border: `1.5px solid ${lineColor}`,
                  flexWrap: 'wrap',
                  alignSelf: isWide ? 'flex-start' : 'center',
                }}
              >
                {hasModelInfo && (
                  <>
                    <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14px', fontWeight: 800, color: '#334155' }}>
                      {s.brandCat || (thumbnailMode ? '주력 인기 가전' : interactive ? '브랜드 · 품목' : '')}
                    </span>
                    <code
                      {...makeEdProps('single', 'modelCode')}
                      style={{ fontFamily: 'Inter, sans-serif', fontSize: '15.5px', fontWeight: 900, color: theme.accent }}
                    >
                      {s.modelCode || (thumbnailMode ? 'BEST-03' : interactive ? '모델코드' : '')}
                    </code>
                  </>
                )}
                {specList.map((sp, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 800,
                      color: theme.primary,
                      background: theme.surfaceTint,
                      padding: '2px 9px',
                      borderRadius: '99px',
                    }}
                  >
                    ✓ {sp}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 와이드 오픈 스포트라이트 스테이지 */}
          <div
            style={
              isWide
                ? {
                    gridColumn: 2,
                    gridRow: '1 / 3',
                    background: surfaceBg,
                    borderRadius: '26px',
                    border: `1.5px solid ${lineColor}`,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                  }
                : {
                    flex: 1,
                    minHeight: 0,
                    background: surfaceBg,
                    borderRadius: '28px',
                    border: `1.5px solid ${lineColor}`,
                    boxShadow: '0 14px 32px rgba(15,23,42,0.06)',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '12px 0',
                    padding: '14px',
                  }
            }
          >
            <div
              style={{
                position: 'absolute',
                width: isWide ? '350px' : '400px',
                height: isWide ? '350px' : '400px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.surfaceTint} 0%, rgba(255,255,255,0) 72%)`,
              }}
            />
            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '400px' : '395px',
                  maxWidth: '92%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 22px 32px rgba(15,23,42,0.22))',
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

          {/* 하단 다크·네온골드 시어터 프라이스 독 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: '#0F172A',
              color: '#FFFFFF',
              borderRadius: '22px',
              borderTop: '5px solid #FFE600',
              padding: isWide ? '16px 26px' : '20px 30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '0 20px 40px rgba(15,23,42,0.24)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              {autoSave && (
                <span
                  style={{
                    display: 'inline-block',
                    background: theme.gold,
                    color: '#0F172A',
                    fontSize: '18.5px',
                    fontWeight: 900,
                    padding: '4px 14px',
                    borderRadius: '8px',
                    marginBottom: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {autoSave}
                </span>
              )}
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '18px',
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
                style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginTop: '4px', lineHeight: 1.3 }}
              >
                {s.benefit}
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: '#FDE68A' }}>
                매장 특별 행사가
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
                    opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.3 : 0,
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

        {renderFooter('주력상품 문의', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 아틀리에 아치 & 프라이스 티켓 (곡선 아치 쇼룸 + 타공 절취 티켓)
     ═══════════════════════════════════════════════════════════════════ */
  const dHeroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, isWide ? 112 : 136, 14) * priceSectorScale));
  const dHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline, isWide ? 58 : 70, 12) * headSectorScale));

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {spec.signature.atelierFrame && (
        <AtelierFrameOverlay lineColor={lineColor} markColor={theme.gold} />
      )}
      {ornamentLayer}
      {renderMasthead(`${theme.en} · ATELIER ARCH EDITION`)}

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '16px 50px 14px' : '22px 50px 20px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '54% 46%' : undefined,
          gridTemplateRows: isWide ? '1fr auto' : undefined,
          gap: isWide ? '14px 32px' : undefined,
        }}
      >
        <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <span
              {...makeEdProps('single', 'kicker')}
              style={{
                background: theme.primary,
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 900,
                padding: '5px 15px',
                borderRadius: '99px',
              }}
            >
              {s.kicker}
            </span>
            <span
              {...makeEdProps('single', 'period')}
              style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: subColor }}
            >
              {s.period}
            </span>
          </div>

          <h1
            data-pop-role="headline"
            {...makeEdProps('single', 'headline')}
            style={{
              fontSize: `${dHeadPx}px`,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.046em',
              color: ctx.titleColor,
              wordBreak: 'keep-all',
            }}
          >
            {s.headline}
          </h1>

          <div
            {...makeEdProps('single', 'lead')}
            style={{ fontSize: '15.5px', fontWeight: 700, color: subColor, marginTop: '8px' }}
          >
            {s.lead}
          </div>

          {hasModelInfo && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
              <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: ctx.titleColor }}>
                {s.brandCat || (thumbnailMode ? '아틀리에 추천 가전' : interactive ? '브랜드 · 품목' : '')}
              </span>
              <code
                {...makeEdProps('single', 'modelCode')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '16px',
                  fontWeight: 900,
                  color: theme.accent,
                  background: surfaceBg,
                  padding: '2px 10px',
                  borderRadius: '6px',
                  border: `1px solid ${lineColor}`,
                }}
              >
                {s.modelCode || (thumbnailMode ? 'ARCH-04' : interactive ? '모델코드' : '')}
              </code>
            </div>
          )}
        </div>

        {/* 아틀리에 곡선 아치 무대 */}
        <div
          style={
            isWide
              ? {
                  gridColumn: 2,
                  gridRow: '1 / 3',
                  borderRadius: '180px 180px 26px 26px',
                  background: isDark ? `linear-gradient(180deg, ${theme.surfaceTint} 0%, rgba(15,23,42,0.88) 100%)` : `linear-gradient(180deg, ${theme.surfaceTint} 0%, #FFFFFF 100%)`,
                  border: `2px solid ${lineColor}`,
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '20px',
                }
              : {
                  flex: 1,
                  minHeight: 0,
                  margin: '12px 18px',
                  borderRadius: '210px 210px 26px 26px',
                  background: isDark ? `linear-gradient(180deg, ${theme.surfaceTint} 0%, rgba(15,23,42,0.88) 92%)` : `linear-gradient(180deg, ${theme.surfaceTint} 0%, #FFFFFF 92%)`,
                  border: `2px solid ${lineColor}`,
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '16px',
                }
          }
        >
          {s.customImg ? (
            <img
              data-pop-role="product-img"
              src={s.customImg}
              alt={s.modelCode || '제품 실사'}
              style={{
                maxHeight: isWide ? '395px' : '385px',
                maxWidth: '90%',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 22px 32px rgba(15,23,42,0.22))',
              }}
            />
          ) : (
            <EmptyProductStagePrompt
              interactive={interactive}
              thumbnailMode={thumbnailMode}
              dark={isDark}
              accentColor={theme.accent}
            />
          )}
        </div>

        {/* 절취선 타공 빅프라이스 티켓 */}
        <div
          style={{
            ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
            position: 'relative',
            background: surfaceBg,
            borderRadius: '20px',
            border: `2.5px solid ${theme.primary}`,
            padding: isWide ? '16px 28px' : '20px 30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            boxShadow: '0 14px 28px rgba(15,23,42,0.08)',
          }}
        >
          {renderTicketNotches(theme.primary)}

          <div style={{ paddingRight: '14px', borderRight: `1.5px dashed ${lineColor}`, minWidth: 0 }}>
            {autoSave && (
              <span
                style={{
                  display: 'inline-block',
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '18px',
                  fontWeight: 900,
                  padding: '4px 13px',
                  borderRadius: '7px',
                  marginBottom: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                {autoSave}
              </span>
            )}
            {dispBaseNum && (
              <div
                style={{
                  fontSize: '17.5px',
                  fontWeight: 800,
                  color: subColor,
                  textDecoration: 'line-through',
                  whiteSpace: 'nowrap',
                }}
              >
                {isSubSingle ? '월 기본료 ' : '기준가 '}<span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
              </div>
            )}
            {isMeaningfulPopValue(s.benefit) && (
              <div
                {...makeEdProps('single', 'benefit')}
                style={{ fontSize: '12px', fontWeight: 700, color: subColor, marginTop: '4px', lineHeight: 1.3 }}
              >
                {s.benefit}
              </div>
            )}
          </div>

          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <span style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, surfaceBg, 4.2) }}>
              최종 혜택 행사가
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: theme.accent }}>
              <span
                data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: hasPriceText || thumbnailMode ? `${dHeroPx}px` : '50px',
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
                <span style={{ fontSize: isWide ? '34px' : '38px', fontWeight: 900, color: ctx.titleColor }}>
                  {dispPriceUnit}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {renderFooter('프리미엄 상담')}
    </article>
  );
};
