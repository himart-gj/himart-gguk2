import React from 'react';
import {
  ensureReadableTextOnBg,
  getContrastRatio,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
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
    priceColor,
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

  const autoSave = isMeaningfulPopValue(s.saveOverride)
    ? s.saveOverride
    : diffAmt > 0
    ? `-${diffAmt}만원 특별혜택`
    : isSubSingle && isMeaningfulPopValue(s.finalPrice) && s.saveOverride === undefined
    ? `${spec.salesCalc.subPeriod}개월 가전구독`
    : '';

  const resolvedPriceLabel =
    s.priceLabel !== undefined
      ? s.priceLabel
      : isSubSingle
      ? '월 체감 구독료'
      : '최대 혜택 행사가';

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 E (NEW)] 보그 매거진 에디토리얼 커버 (Vogue Editorial Magazine Cover)
     - 초대형 워터마크 마스트헤드 뒤로 겹쳐 올라오는 실사 누끼 & 코너 플로팅 프라이스 스탬프
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'E') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 104 : 128, 14) * priceSectorScale));
    const headFontPx = Math.max(14, Math.round(calcHeadlineFontPx(s.headline || 'EDITION', isWide ? 60 : 76, 12) * headSectorScale));
    const coverBg = isDark ? theme.bg : `linear-gradient(170deg, ${theme.bg} 0%, ${theme.surfaceTint} 100%)`;

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: coverBg,
        }}
      >
        {/* 잡지 표지 테두리 헤어라인 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '18px',
            border: `1.5px solid ${lineColor}`,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {renderMasthead('', { noBorder: true })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '6px 52px 14px' : '8px 50px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* 매거진 커버 거대 타이틀 존 */}
          <div style={{ position: 'relative', zIndex: 2 }}>
            {(isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
                {isMeaningfulPopValue(s.kicker) ? (
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      padding: '4px 14px',
                      background: theme.primary,
                      color: ensureReadableTextOnBg('#FFFFFF', theme.primary, 4.2),
                      fontSize: '13.5px',
                      fontWeight: 900,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {s.kicker}
                  </span>
                ) : (
                  <span />
                )}
                {isMeaningfulPopValue(s.period) && (
                  <span {...makeEdProps('single', 'period')} style={{ fontSize: '13.5px', fontWeight: 800, color: subColor }}>
                    {s.period}
                  </span>
                )}
              </div>
            )}

            {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 0.98,
                  letterSpacing: '-0.052em',
                  color: ctx.titleColor,
                  margin: 0,
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? 'HIGH-END LIVING EDITION' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
              <div
                {...makeEdProps('single', 'lead')}
                style={{
                  marginTop: '10px',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: subColor,
                  maxWidth: isWide ? '56%' : '88%',
                  lineHeight: 1.38,
                }}
              >
                {s.lead}
              </div>
            )}
          </div>

          {/* 중앙 화보 아레나: 좌측 잡지 칼럼 스펙 + 중앙 대형 실사 + 우하단 플로팅 프라이스 커버 스탬프 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: isWide ? '34% 66%' : '1fr',
              alignItems: 'center',
              margin: '8px 0',
            }}
          >
            {/* 좌측 에디토리얼 인덱스 칼럼 */}
            {(hasModelInfo || specList.length > 0) && (
              <div
                style={{
                  position: isWide ? 'relative' : 'absolute',
                  left: 0,
                  top: isWide ? undefined : '10px',
                  zIndex: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxWidth: isWide ? '100%' : '46%',
                }}
              >
                {hasModelInfo && (
                  <div style={{ borderLeft: `4px solid ${theme.accent}`, paddingLeft: '12px' }}>
                    {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                      <div {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 900, color: inkColor }}>
                        {s.brandCat || (thumbnailMode ? 'EDITORIAL PICK' : '')}
                      </div>
                    )}
                    {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                      <code
                        {...makeEdProps('single', 'modelCode')}
                        style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900, color: theme.accent }}
                      >
                        {s.modelCode || (thumbnailMode ? 'VOGUE-01' : '')}
                      </code>
                    )}
                  </div>
                )}
                {specList.length > 0 && (
                  <div data-pop-sector="body" style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '4px' }}>
                    {specList.map((sp, idx) => (
                      <span
                        key={idx}
                        style={{
                          alignSelf: 'flex-start',
                          padding: '4px 11px',
                          background: surfaceBg,
                          border: `1px solid ${lineColor}`,
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          color: inkColor,
                          boxShadow: '0 6px 14px rgba(15,23,42,0.06)',
                        }}
                      >
                        0{idx + 1} · {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 메인 제품 화보 무대 */}
            <div
              style={{
                height: '100%',
                minHeight: isWide ? '260px' : '340px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  width: isWide ? '340px' : '430px',
                  height: isWide ? '340px' : '430px',
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
                }}
              />
              {s.customImg ? (
                <img
                  data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '370px' : '430px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 3,
                    filter: 'drop-shadow(0 28px 40px rgba(15,23,42,0.28))',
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
          </div>

          {/* 하단 보그 에디토리얼 프라이스 바 */}
          <div
            style={{
              background: surfaceBg,
              border: `2px solid ${inkColor}`,
              padding: isWide ? '14px 26px' : '18px 28px',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '10px 10px 0 rgba(15,23,42,0.12)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span
                    {...makeEdProps('single', 'priceLabel')}
                    style={{ fontSize: '18.5px', fontWeight: 900, color: inkColor, letterSpacing: '-0.02em' }}
                  >
                    {resolvedPriceLabel}
                  </span>
                )}
                {isMeaningfulPopValue(autoSave) && (
                  <span
                    {...makeEdProps('single', 'saveOverride')}
                    style={{
                      padding: '4px 13px',
                      background: theme.accent,
                      color: ensureReadableTextOnBg('#FFFFFF', theme.accent, 4.2),
                      fontSize: '16.5px',
                      fontWeight: 900,
                    }}
                  >
                    {autoSave}
                  </span>
                )}
              </div>
              {dispBaseNum && (
                <div style={{ fontSize: '17px', fontWeight: 800, color: subColor, textDecoration: 'line-through', marginTop: '4px' }}>
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '12.5px', fontWeight: 700, color: subColor, marginTop: '4px' }}>
                  {s.benefit}
                </div>
              )}
            </div>

            {hasPriceText && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: priceColor, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.85,
                    letterSpacing: '-0.055em',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '32px' : '38px', fontWeight: 900, color: inkColor }}>
                    {dispPriceUnit}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {renderFooter('')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 F (NEW)] 사선 스플릿 네오 브루탈 그리드 (Neo-Brutalist 45° Diagonal Grid)
     - 굵은 블랙 키라인(3.5px) + 대각선 컬러 슬래시 무대 + 하드 섀도우 가격 블록
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'F') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 108 : 132, 14) * priceSectorScale));
    const headFontPx = Math.max(14, Math.round(calcHeadlineFontPx(s.headline || 'NEO GRID', isWide ? 56 : 70, 12) * headSectorScale));
    const brutalBorder = isDark ? '#F8FAFC' : '#0F172A';

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: theme.bg,
        }}
      >
        {/* 45도 사선 컬러 블록 배경 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(132deg, transparent 52%, ${theme.primary} 52.2%, ${theme.primary} 84%, ${theme.accent} 84.2%)`,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {renderMasthead('', { noBorder: false })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 44px 14px' : '20px 44px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          {/* 상단 브루탈리즘 타이틀 박스 */}
          <div
            style={{
              background: surfaceBg,
              border: `3.5px solid ${brutalBorder}`,
              borderRadius: '18px',
              padding: isWide ? '16px 24px' : '22px 26px',
              boxShadow: `8px 8px 0 ${brutalBorder}`,
            }}
          >
            {(isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(s.kicker) ? (
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      padding: '4px 14px',
                      background: theme.gold,
                      color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                      border: '2px solid #0F172A',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 900,
                    }}
                  >
                    {s.kicker}
                  </span>
                ) : (
                  <span />
                )}
                {isMeaningfulPopValue(s.period) && (
                  <span {...makeEdProps('single', 'period')} style={{ fontSize: '13.5px', fontWeight: 900, color: subColor }}>
                    {s.period}
                  </span>
                )}
              </div>
            )}

            {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.02,
                  letterSpacing: '-0.048em',
                  color: inkColor,
                  margin: 0,
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? '사선 스플릿 브루탈 쇼카드' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
              <div {...makeEdProps('single', 'lead')} style={{ fontSize: '15.5px', fontWeight: 800, color: subColor, marginTop: '8px' }}>
                {s.lead}
              </div>
            )}
          </div>

          {/* 중단: 좌측 스펙 스티커 칩 + 우측 사선 위 플로팅 실사 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: isWide ? 'grid' : 'flex',
              flexDirection: 'column',
              gridTemplateColumns: isWide ? '40% 60%' : undefined,
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            {(hasModelInfo || specList.length > 0) && (
              <div style={{ alignSelf: isWide ? 'center' : 'flex-start', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 3 }}>
                {hasModelInfo && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 16px',
                      background:
                        spec.colorConfig?.mood === 'impact'
                          ? '#FFE600'
                          : mixHexColors(theme.gold, '#FFFDF5', isDarkHexColor(theme.gold) ? 0.82 : 0.42),
                      color: '#0F172A',
                      border: '2.5px solid #0F172A',
                      borderRadius: '12px',
                      boxShadow: '5px 5px 0 #0F172A',
                      flexWrap: 'wrap',
                    }}
                  >
                    {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                      <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 900 }}>
                        {s.brandCat || (thumbnailMode ? 'SIGNATURE' : '')}
                      </span>
                    )}
                    {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                      <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '16.5px', fontWeight: 900 }}>
                        {s.modelCode || (thumbnailMode ? 'BRUTAL-06' : '')}
                      </code>
                    )}
                  </div>
                )}
                {specList.length > 0 && (
                  <div data-pop-sector="body" style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                    {specList.map((sp, i) => (
                      <span
                        key={i}
                        style={{
                          padding: '6px 13px',
                          background: surfaceBg,
                          color: inkColor,
                          border: `2.5px solid ${brutalBorder}`,
                          borderRadius: '99px',
                          fontSize: '13.5px',
                          fontWeight: 900,
                          boxShadow: `3px 3px 0 ${brutalBorder}`,
                        }}
                      >
                        ✓ {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ flex: 1, width: '100%', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {s.customImg ? (
                <img
                  data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '320px' : '360px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 24px 32px rgba(0,0,0,0.38))',
                  }}
                />
              ) : (
                <EmptyProductStagePrompt
                  interactive={interactive}
                  thumbnailMode={thumbnailMode}
                  dark
                  accentColor="#FFE600"
                />
              )}
            </div>
          </div>

          {/* 하단 브루탈 가격 티켓 */}
          <div
            style={{
              background: surfaceBg,
              border: `3.5px solid ${brutalBorder}`,
              borderRadius: '20px',
              padding: isWide ? '14px 26px' : '18px 28px',
              boxShadow: `9px 9px 0 ${brutalBorder}`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span {...makeEdProps('single', 'priceLabel')} style={{ fontSize: '19px', fontWeight: 900, color: inkColor }}>
                    {resolvedPriceLabel}
                  </span>
                )}
                {isMeaningfulPopValue(autoSave) && (
                  <span
                    {...makeEdProps('single', 'saveOverride')}
                    style={{
                      padding: '4px 13px',
                      background: theme.accent,
                      color: '#FFFFFF',
                      border: '2px solid #0F172A',
                      borderRadius: '8px',
                      fontSize: '17px',
                      fontWeight: 900,
                    }}
                  >
                    {autoSave}
                  </span>
                )}
              </div>
              {dispBaseNum && (
                <div style={{ fontSize: '17.5px', fontWeight: 800, color: subColor, textDecoration: 'line-through', marginTop: '4px' }}>
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '12.5px', fontWeight: 800, color: subColor, marginTop: '4px' }}>
                  {s.benefit}
                </div>
              )}
            </div>

            {hasPriceText && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: priceColor, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.85,
                    letterSpacing: '-0.055em',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '32px' : '38px', fontWeight: 900, color: inkColor }}>
                    {dispPriceUnit}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {renderFooter('', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 스위스 자이언트 포스터 (무박스 · 초극태 메인 타이틀 + 146px 오픈 행사가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 120 : 146, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 64 : 78, 12) * headSectorScale));

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead('')}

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
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            {(isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                {isMeaningfulPopValue(s.kicker) ? (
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
                ) : (
                  <span />
                )}
                {isMeaningfulPopValue(s.period) && (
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
                )}
              </div>
            )}

            {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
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
                {s.headline || (thumbnailMode ? '베스트 주력 추천 가전' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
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
            )}

            {(hasModelInfo || specList.length > 0) && (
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
                  {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                    <span
                      {...makeEdProps('single', 'brandCat')}
                      style={{
                        fontSize: '15.5px',
                        fontWeight: 800,
                        color: inkColor,
                      }}
                    >
                      {s.brandCat || (thumbnailMode ? '삼성 · LG 주력 모델' : '')}
                    </span>
                  )}
                  {specList.length > 0 && (
                    <span data-pop-sector="body" style={{ fontSize: '13px', fontWeight: 700, color: subColor }}>
                      {isMeaningfulPopValue(s.brandCat) ? '| ' : ''}
                      {specList.join(' · ')}
                    </span>
                  )}
                </div>
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '17px',
                      fontWeight: 900,
                      color: theme.accent,
                    }}
                  >
                    {s.modelCode || (thumbnailMode ? 'MODEL-01' : '')}
                  </code>
                )}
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

            {spec.signature.editorialSeal && (diffAmt > 0 || thumbnailMode) && (
              <div style={{ position: 'absolute', right: '6px', top: '6px', zIndex: 3 }}>
                <SignatureEditorialSeal
                  color={ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 3.8)}
                  sub={theme.sealSub}
                  badgeText={diffAmt > 0 ? `-${diffAmt}만` : 'BEST'}
                />
              </div>
            )}
          </div>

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
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span
                    {...makeEdProps('single', 'priceLabel')}
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      color: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 4.2),
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {resolvedPriceLabel}
                  </span>
                )}
                {isMeaningfulPopValue(autoSave) && (
                  <span
                    {...makeEdProps('single', 'saveOverride')}
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '19px',
                      fontWeight: 900,
                      padding: '5px 14px',
                      borderRadius: '8px',
                      whiteSpace: autoSave.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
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
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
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

            {hasPriceText && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '6px',
                  color: priceColor,
                  flexShrink: 0,
                }}
              >
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.84,
                    letterSpacing: '-0.055em',
                    fontVariantNumeric: 'tabular-nums',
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
            )}
          </div>
        </div>

        {renderFooter('')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 투톤 컬러블록 쇼윈도 (상단 진한 시즌 컬러 벽면 + 하단 화이트 빅프라이스 데크)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 114 : 138, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 60 : 72, 12) * headSectorScale));

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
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

        {renderMasthead('', {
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
            {(isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(s.kicker) && (
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      background: theme.gold,
                      color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                      fontSize: '14.5px',
                      fontWeight: 900,
                      padding: '5px 15px',
                      borderRadius: '99px',
                    }}
                  >
                    {s.kicker}
                  </span>
                )}
                {isMeaningfulPopValue(s.period) && (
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
                )}
              </div>
            )}

            {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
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
                {s.headline || (thumbnailMode ? '투톤 컬러블록 쇼카드' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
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
            )}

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
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#F8FAFC' }}>
                    {s.brandCat || (thumbnailMode ? '프리미엄 추천 모델' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: '#FDE68A' }}
                  >
                    {s.modelCode || (thumbnailMode ? 'SHOW-02' : '')}
                  </code>
                )}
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
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span {...makeEdProps('single', 'priceLabel')} style={{ fontSize: '19px', fontWeight: 900, color: inkColor }}>
                    {resolvedPriceLabel}
                  </span>
                )}
                {isMeaningfulPopValue(autoSave) && (
                  <span
                    {...makeEdProps('single', 'saveOverride')}
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '17.5px',
                      fontWeight: 900,
                      padding: '4px 13px',
                      borderRadius: '8px',
                      whiteSpace: autoSave.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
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
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    marginTop: '4px',
                  }}
                >
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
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

            {hasPriceText && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: priceColor, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.85,
                    letterSpacing: '-0.054em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '34px' : '40px', fontWeight: 900, color: inkColor }}>
                    {dispPriceUnit}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {renderFooter('', isWide)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 센터 포커스 시그니처 배너 (중앙 대칭 초대형 타이틀 + 풀폭 다크·네온골드 프라이스 독)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 116 : 142, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 62 : 74, 12) * headSectorScale));

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        <header
          style={{
            background: getContrastRatio('#FFFFFF', theme.accent) >= 3.8 ? theme.accent : theme.primary,
            color: ensureReadableTextOnBg(
              '#FFFFFF',
              getContrastRatio('#FFFFFF', theme.accent) >= 3.8 ? theme.accent : theme.primary,
              4.5
            ),
            padding: isWide ? '15px 48px' : '18px 48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <HimartOfficialCiSvg white heightPx={25} />
            {isMeaningfulPopValue(spec.store.branchName) && (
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
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isMeaningfulPopValue(s.kicker) && (
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  background: theme.gold,
                  color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                  fontSize: '14px',
                  fontWeight: 900,
                  padding: '5px 14px',
                  borderRadius: '99px',
                }}
              >
                {s.kicker}
              </span>
            )}
            {isMeaningfulPopValue(s.period) && (
              <span
                {...makeEdProps('single', 'period')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: '#FFFFFF' }}
              >
                {s.period}
              </span>
            )}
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
          <div
            style={
              isWide
                ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }
                : { textAlign: 'center' }
            }
          >
            {isMeaningfulPopValue(s.lead) && (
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
            )}

            {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.04,
                  letterSpacing: '-0.048em',
                  color: ctx.titleColor,
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? '센터 포커스 시그니처' : '')}
              </h1>
            )}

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
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14px', fontWeight: 800, color: inkColor }}>
                    {s.brandCat || (thumbnailMode ? '주력 인기 가전' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '15.5px', fontWeight: 900, color: theme.accent }}
                  >
                    {s.modelCode || (thumbnailMode ? 'BEST-03' : '')}
                  </code>
                )}
                {specList.map((sp, i) => (
                  <span
                    key={i}
                    data-pop-sector="body"
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 800,
                      color: inkColor,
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
                dark={isDarkHexColor(surfaceBg)}
                accentColor={theme.accent}
              />
            )}
          </div>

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
              {isMeaningfulPopValue(autoSave) && (
                <span
                  {...makeEdProps('single', 'saveOverride')}
                  style={{
                    display: 'inline-block',
                    background: theme.gold,
                    color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                    fontSize: '18.5px',
                    fontWeight: 900,
                    padding: '4px 14px',
                    borderRadius: '8px',
                    marginBottom: '6px',
                    whiteSpace: autoSave.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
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
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginTop: '4px', lineHeight: 1.3 }}
                >
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              {isMeaningfulPopValue(resolvedPriceLabel) && (
                <span
                  {...makeEdProps('single', 'priceLabel')}
                  style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: '#FDE68A' }}
                >
                  {resolvedPriceLabel}
                </span>
              )}
              {hasPriceText && (
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: '#FFE600' }}>
                  <span
                    data-pop-role="hero-price"
                    data-pop-sized="1"
                    {...makeEdProps('single', 'finalPrice')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: `${heroFontPx}px`,
                      whiteSpace: 'nowrap',
                      fontWeight: 900,
                      lineHeight: 0.85,
                      letterSpacing: '-0.054em',
                      fontVariantNumeric: 'tabular-nums',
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
              )}
            </div>
          </div>
        </div>

        {renderFooter('', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 아틀리에 아치 & 프라이스 티켓 (곡선 아치 쇼룸 + 타공 절취 티켓)
     ═══════════════════════════════════════════════════════════════════ */
  const dHeroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 112 : 136, 14) * priceSectorScale));
  const dHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 58 : 70, 12) * headSectorScale));

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {spec.signature.atelierFrame && (
        <AtelierFrameOverlay lineColor={lineColor} markColor={theme.gold} />
      )}
      {ornamentLayer}
      {renderMasthead('')}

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
          {(isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(s.kicker) && (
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
              )}
              {isMeaningfulPopValue(s.period) && (
                <span
                  {...makeEdProps('single', 'period')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: subColor }}
                >
                  {s.period}
                </span>
              )}
            </div>
          )}

          {(isMeaningfulPopValue(s.headline) || thumbnailMode) && (
            <h1
              data-pop-role="headline"
              data-pop-sized="1"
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
              {s.headline || (thumbnailMode ? '아틀리에 아치 쇼윈도' : '')}
            </h1>
          )}

          {isMeaningfulPopValue(s.lead) && (
            <div
              {...makeEdProps('single', 'lead')}
              style={{ fontSize: '15.5px', fontWeight: 700, color: subColor, marginTop: '8px' }}
            >
              {s.lead}
            </div>
          )}

          {hasModelInfo && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
              {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: ctx.titleColor }}>
                  {s.brandCat || (thumbnailMode ? '아틀리에 추천 가전' : '')}
                </span>
              )}
              {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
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
                  {s.modelCode || (thumbnailMode ? 'ARCH-04' : '')}
                </code>
              )}
            </div>
          )}
        </div>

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
            {isMeaningfulPopValue(autoSave) && (
              <span
                {...makeEdProps('single', 'saveOverride')}
                style={{
                  display: 'inline-block',
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '18px',
                  fontWeight: 900,
                  padding: '4px 13px',
                  borderRadius: '7px',
                  marginBottom: '6px',
                  whiteSpace: autoSave.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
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
                {isSubSingle ? '월 기본료 ' : '기준가 '}
                <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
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
            {isMeaningfulPopValue(resolvedPriceLabel) && (
              <span
                {...makeEdProps('single', 'priceLabel')}
                style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, surfaceBg, 4.2) }}
              >
                {resolvedPriceLabel}
              </span>
            )}
            {hasPriceText && (
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: priceColor }}>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: `${dHeroPx}px`,
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.86,
                    letterSpacing: '-0.052em',
                    fontVariantNumeric: 'tabular-nums',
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
            )}
          </div>
        </div>
      </div>

      {renderFooter('')}
    </article>
  );
};
