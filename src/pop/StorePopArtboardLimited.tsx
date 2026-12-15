import React from 'react';
import {
  ensureHighlightOnAnchor,
  ensureReadableTextOnBg,
  hexToHslTuple,
  hueCircularDistance,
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
  VoucherBarcodeSvg,
} from './StorePopVectorParts';

export const StorePopArtboardLimited: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const rawSvgUid = React.useId();
  const svgUid = rawSvgUid.replace(/[^a-zA-Z0-9_-]/g, '') || 'lim';
  const vipBeamLId = `vip-beam-l-${svgUid}`;
  const vipBeamRId = `vip-beam-r-${svgUid}`;
  const {
    spec,
    theme,
    isWide,
    inkColor,
    subColor,
    priceColor,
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

  const saveLabel = isMeaningfulPopValue(s.saveOverride)
    ? s.saveOverride
    : diffAmt > 0
    ? `-${diffAmt}만원 파격혜택`
    : isSubSingle && isMeaningfulPopValue(s.finalPrice) && s.saveOverride === undefined
    ? `${spec.salesCalc.subPeriod}개월 가전구독`
    : '';

  const resolvedPriceLabel =
    s.priceLabel !== undefined
      ? s.priceLabel
      : isSubSingle
      ? '월 체감 구독료'
      : '선착순 특별 행사가';

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 E (NEW)] 더블 스포트라이트 VIP 옥션 무대 (Dual Theatrical Spotlight Stage)
     - 양측 천장 핀조명 빔이 중앙 포디움 실사를 비추고 골드 경매 패들 가격표가 빛나는 시어터 보드
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'E') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 110 : 134, 14) * priceSectorScale));
    const headFontPx = Math.max(14, Math.round(calcHeadlineFontPx(s.headline || 'VIP STAGE', isWide ? 58 : 72, 12) * headSectorScale));
    const stageDarkBg = '#090E1A';

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: `radial-gradient(circle at 50% 42%, #19243B 0%, ${stageDarkBg} 75%)`,
          color: '#FFFFFF',
        }}
      >
        {/* 극장 더블 핀조명 콘(Cone) 벡터 광선 */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 900"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }}
        >
          <defs>
            <linearGradient id={vipBeamLId} x1="0%" y1="0%" x2="65%" y2="100%">
              <stop offset="0%" stopColor={theme.gold} stopOpacity="0.34" />
              <stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={vipBeamRId} x1="100%" y1="0%" x2="35%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="70,0 210,0 590,640 240,640" fill={`url(#${vipBeamLId})`} />
          <polygon points="730,0 590,0 210,640 560,640" fill={`url(#${vipBeamRId})`} />
          <ellipse cx="400" cy="615" rx="235" ry="34" fill={theme.gold} fillOpacity="0.16" stroke={theme.gold} strokeOpacity="0.45" strokeWidth="2" />
        </svg>

        {renderMasthead('', { darkBg: true, rightColor: '#FDE047', noBorder: true })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '8px 48px 16px' : '14px 48px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '53% 47%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '14px 30px' : '12px',
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : { textAlign: 'center' }}>
            {(isMeaningfulPopValue(s.stockBadge) || isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: isWide ? 'flex-start' : 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(s.stockBadge) && (
                  <span
                    {...makeEdProps('single', 'stockBadge')}
                    style={{
                      padding: '5px 15px',
                      borderRadius: '99px',
                      background: `linear-gradient(135deg, ${theme.gold} 0%, #F59E0B 100%)`,
                      color: '#0F172A',
                      fontSize: '14px',
                      fontWeight: 900,
                      boxShadow: '0 6px 18px rgba(250,204,21,0.32)',
                    }}
                  >
                    ★ {s.stockBadge}
                  </span>
                )}
                {isMeaningfulPopValue(s.kicker) && (
                  <span {...makeEdProps('single', 'kicker')} style={{ fontSize: '14px', fontWeight: 900, color: '#FDE68A', letterSpacing: '0.06em' }}>
                    {s.kicker}
                  </span>
                )}
                {isMeaningfulPopValue(s.period) && (
                  <span {...makeEdProps('single', 'period')} style={{ fontSize: '13px', fontWeight: 800, color: 'rgba(255,255,255,0.75)' }}>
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
                  margin: 0,
                  textShadow: '0 8px 26px rgba(0,0,0,0.55)',
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? '핀조명 VIP 스페셜 특가' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
              <div {...makeEdProps('single', 'lead')} style={{ fontSize: '15.5px', fontWeight: 700, color: '#CBD5E1', marginTop: '8px' }}>
                {s.lead}
              </div>
            )}

            {(hasModelInfo || specList.length > 0) && (
              <div
                style={{
                  marginTop: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: isWide ? 'flex-start' : 'center',
                  alignSelf: isWide ? 'flex-start' : 'center',
                  gap: '10px',
                  padding: '6px 16px',
                  borderRadius: '99px',
                  background: 'rgba(255,255,255,0.08)',
                  border: `1px solid rgba(253,224,71,0.35)`,
                  flexWrap: 'wrap',
                }}
              >
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#F8FAFC' }}>
                    {s.brandCat || (thumbnailMode ? 'VIP EDITION' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: '#FDE047' }}>
                    {s.modelCode || (thumbnailMode ? 'STAGE-VIP' : '')}
                  </code>
                )}
                {specList.map((sp, i) => (
                  <span key={i} data-pop-sector="body" style={{ fontSize: '12.5px', fontWeight: 800, color: '#E2E8F0' }}>
                    · {sp}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 핀조명 포디움 무대 */}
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
                  }
            }
          >
            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '390px' : '380px',
                  maxWidth: '92%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 28px 36px rgba(0,0,0,0.65))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark
                accentColor="#FDE047"
              />
            )}
          </div>

          {/* 골드 테두리 VIP 옥션 프라이스 볼트 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: 'linear-gradient(135deg, rgba(15,23,42,0.94) 0%, rgba(30,41,59,0.94) 100%)',
              borderRadius: '24px',
              border: `2.5px solid ${theme.gold}`,
              padding: isWide ? '16px 28px' : '20px 30px',
              boxShadow: '0 22px 46px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              {isMeaningfulPopValue(saveLabel) && (
                <span
                  {...makeEdProps('single', 'saveOverride')}
                  style={{
                    display: 'inline-block',
                    padding: '4px 14px',
                    borderRadius: '8px',
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '18px',
                    fontWeight: 900,
                    marginBottom: '6px',
                  }}
                >
                  {saveLabel}
                </span>
              )}
              {dispBaseNum && (
                <div style={{ fontSize: '17.5px', fontWeight: 700, color: '#94A3B8', textDecoration: 'line-through' }}>
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '12.5px', fontWeight: 700, color: '#CBD5E1', marginTop: '4px' }}>
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              {isMeaningfulPopValue(resolvedPriceLabel) && (
                <span {...makeEdProps('single', 'priceLabel')} style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: '#FDE68A' }}>
                  {resolvedPriceLabel}
                </span>
              )}
              {hasPriceText && (
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
                  <span
                    data-pop-role="hero-price"
                    data-pop-sized="1"
                    {...makeEdProps('single', 'finalPrice')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: `${heroFontPx}px`,
                      fontWeight: 900,
                      lineHeight: 0.85,
                      letterSpacing: '-0.054em',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {dispFinalNum}
                  </span>
                  {showPriceUnit && (
                    <span style={{ fontSize: isWide ? '32px' : '38px', fontWeight: 900, color: '#FFFFFF' }}>
                      {dispPriceUnit}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {renderFooter('', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 F (NEW)] 팝아트 하프톤 코믹 붐 포스터 (Pop-Art Halftone Comic Boom)
     - 리히텐슈타인 하프톤 망점 + 만화 액션 프레임 + 폭발 스피드라인 + 스타 가격 티켓
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'F') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 112 : 138, 14) * priceSectorScale));
    const headFontPx = Math.max(14, Math.round(calcHeadlineFontPx(s.headline || 'SUPER BOOM', isWide ? 58 : 74, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: '#FFE600',
          color: '#0F172A',
        }}
      >
        {/* 팝아트 코믹 하프톤 망점 & 방사형 액션 라인 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(220,38,38,0.24) 2.6px, transparent 2.6px)',
            backgroundSize: '18px 18px',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {renderMasthead('', { darkBg: false, rightColor: '#0F172A' })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '10px 44px 14px' : '16px 42px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {/* 상단 코믹 말풍선 배지 & 경사 액션 타이틀 */}
          <div>
            {(isMeaningfulPopValue(s.stockBadge) || isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                {isMeaningfulPopValue(s.stockBadge) && (
                  <span
                    {...makeEdProps('single', 'stockBadge')}
                    style={{
                      padding: '5px 16px',
                      background: theme.accent,
                      color: '#FFFFFF',
                      border: '3px solid #0F172A',
                      borderRadius: '10px',
                      fontSize: '15px',
                      fontWeight: 900,
                      transform: 'rotate(-2deg)',
                      boxShadow: '4px 4px 0 #0F172A',
                    }}
                  >
                    💥 {s.stockBadge}
                  </span>
                )}
                {isMeaningfulPopValue(s.kicker) && (
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      padding: '4px 13px',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      border: '2.5px solid #0F172A',
                      borderRadius: '99px',
                      fontSize: '13.5px',
                      fontWeight: 900,
                    }}
                  >
                    {s.kicker}
                  </span>
                )}
                {isMeaningfulPopValue(s.period) && (
                  <span {...makeEdProps('single', 'period')} style={{ fontSize: '13.5px', fontWeight: 900, color: '#0F172A' }}>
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
                  lineHeight: 1.0,
                  letterSpacing: '-0.048em',
                  color: '#0F172A',
                  margin: 0,
                  textShadow: '4px 4px 0 #FFFFFF',
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? '초특가 폭발! 단독 찬스' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
              <div {...makeEdProps('single', 'lead')} style={{ fontSize: '15.5px', fontWeight: 900, color: '#1E293B', marginTop: '6px' }}>
                {s.lead}
              </div>
            )}
          </div>

          {/* 중앙 만화 액션 컷 패널 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              background: '#FFFFFF',
              border: '4px solid #0F172A',
              borderRadius: '24px',
              boxShadow: '10px 10px 0 #0F172A',
              padding: '16px 22px',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {/* 만화 집중선 배경 */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 400"
              preserveAspectRatio="none"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.12, pointerEvents: 'none' }}
            >
              {Array.from({ length: 20 }).map((_, idx) => {
                const ang = (idx * 18 * Math.PI) / 180;
                return (
                  <polygon
                    key={idx}
                    points={`300,200 ${(300 + Math.cos(ang) * 500).toFixed(1)},${(200 + Math.sin(ang) * 500).toFixed(1)} ${(300 + Math.cos(ang + 0.09) * 500).toFixed(1)},${(200 + Math.sin(ang + 0.09) * 500).toFixed(1)}`}
                    fill={theme.accent}
                  />
                );
              })}
            </svg>

            {hasModelInfo && (
              <div
                style={{
                  position: 'absolute',
                  left: '16px',
                  top: '14px',
                  zIndex: 3,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '5px 13px',
                  background: '#0F172A',
                  color: '#FFFFFF',
                  borderRadius: '10px',
                }}
              >
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '13.5px', fontWeight: 900 }}>
                    {s.brandCat || (thumbnailMode ? 'POP PICK' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '15px', fontWeight: 900, color: '#FFE600' }}>
                    {s.modelCode || (thumbnailMode ? 'BOOM-06' : '')}
                  </code>
                )}
              </div>
            )}

            {s.customImg ? (
              <img
                data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '280px' : '340px',
                  maxWidth: '90%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 20px 26px rgba(15,23,42,0.26))',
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

          {/* 하단 팝아트 폭발 가격 볼트 */}
          <div
            style={{
              background: '#0F172A',
              color: '#FFFFFF',
              border: '4px solid #0F172A',
              borderRadius: '22px',
              padding: isWide ? '14px 26px' : '18px 28px',
              boxShadow: `8px 8px 0 ${theme.accent}`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              {isMeaningfulPopValue(saveLabel) && (
                <span
                  {...makeEdProps('single', 'saveOverride')}
                  style={{
                    display: 'inline-block',
                    padding: '4px 14px',
                    background: '#FFE600',
                    color: '#0F172A',
                    borderRadius: '8px',
                    fontSize: '18px',
                    fontWeight: 900,
                    marginBottom: '5px',
                  }}
                >
                  {saveLabel}
                </span>
              )}
              {dispBaseNum && (
                <div style={{ fontSize: '17px', fontWeight: 800, color: '#94A3B8', textDecoration: 'line-through' }}>
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '12.5px', fontWeight: 700, color: '#E2E8F0', marginTop: '4px' }}>
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              {isMeaningfulPopValue(resolvedPriceLabel) && (
                <span {...makeEdProps('single', 'priceLabel')} style={{ display: 'block', fontSize: '16px', fontWeight: 900, color: '#FFE600' }}>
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
                      fontWeight: 900,
                      lineHeight: 0.84,
                      letterSpacing: '-0.054em',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {dispFinalNum}
                  </span>
                  {showPriceUnit && (
                    <span style={{ fontSize: isWide ? '32px' : '38px', fontWeight: 900, color: '#FFFFFF' }}>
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
     [시안 B] 프라이빗 VIP 바우처 (좌측 수직 블랙·골드 스파인 + 바코드 타공 특가권)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 110 : 134, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 58 : 70, 12) * headSectorScale));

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
          {renderMasthead('', { rightColor: theme.accent })}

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
              {(isMeaningfulPopValue(s.stockBadge) || isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  {isMeaningfulPopValue(s.stockBadge) && (
                    <span
                      {...makeEdProps('single', 'stockBadge')}
                      style={{
                        background: theme.primary,
                        color: ensureHighlightOnAnchor(theme.primary, '#FFE600'),
                        fontSize: '14.5px',
                        fontWeight: 900,
                        padding: '5px 15px',
                        borderRadius: '6px',
                      }}
                    >
                      {s.stockBadge}
                    </span>
                  )}
                  {isMeaningfulPopValue(s.kicker) && (
                    <span
                      {...makeEdProps('single', 'kicker')}
                      style={{ fontSize: '15px', fontWeight: 900, color: theme.accent }}
                    >
                      {s.kicker}
                    </span>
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
                    lineHeight: 1.04,
                    letterSpacing: '-0.046em',
                    color: ctx.titleColor,
                    wordBreak: 'keep-all',
                  }}
                >
                  {s.headline || (thumbnailMode ? 'VIP 바우처 특별행사가' : '')}
                </h1>
              )}

              {isMeaningfulPopValue(s.lead) && (
                <div {...makeEdProps('single', 'lead')} style={{ fontSize: '15px', fontWeight: 700, color: subColor, marginTop: '6px' }}>
                  {s.lead}
                </div>
              )}

              {hasModelInfo && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                  {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                    <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: subColor }}>
                      {s.brandCat || (thumbnailMode ? 'VIP 배정 모델' : '')}
                    </span>
                  )}
                  {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                    <code
                      {...makeEdProps('single', 'modelCode')}
                      style={{ fontFamily: 'Inter, sans-serif', fontSize: '16.5px', fontWeight: 900, color: theme.accent }}
                    >
                      {s.modelCode || (thumbnailMode ? 'VIP-02' : '')}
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
                  dark={ctx.isDark}
                  accentColor={theme.accent}
                />
              )}
            </div>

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
              {renderTicketNotches('#111318', theme.bg)}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '10px',
                  borderBottom: `1.5px dashed ${lineColor}`,
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {isMeaningfulPopValue(saveLabel) && (
                    <span
                      {...makeEdProps('single', 'saveOverride')}
                      style={{
                        background: theme.accent,
                        color: '#FFFFFF',
                        fontSize: '17.5px',
                        fontWeight: 900,
                        padding: '4px 13px',
                        borderRadius: '6px',
                        whiteSpace: saveLabel.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
                      }}
                    >
                      {saveLabel}
                    </span>
                  )}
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
                      {isSubSingle ? '월 기본료 ' : '기준가 '}
                      <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                    </span>
                  )}
                </div>
                <div style={{ width: '92px', flexShrink: 0 }}>
                  <VoucherBarcodeSvg color={isDarkHexColor(ctx.surfaceBg) ? '#F8FAFC' : '#111318'} />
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
                  {isMeaningfulPopValue(resolvedPriceLabel) && (
                    <span
                      {...makeEdProps('single', 'priceLabel')}
                      style={{ display: 'block', fontSize: '17px', fontWeight: 900, color: inkColor }}
                    >
                      {resolvedPriceLabel}
                    </span>
                  )}
                  {isMeaningfulPopValue(s.benefit) && (
                    <div
                      {...makeEdProps('single', 'benefit')}
                      style={{ fontSize: '12px', fontWeight: 700, color: subColor, marginTop: '3px', lineHeight: 1.3 }}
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
                        lineHeight: 0.86,
                        letterSpacing: '-0.052em',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {dispFinalNum}
                    </span>
                    {showPriceUnit && (
                      <span style={{ fontSize: isWide ? '33px' : '38px', fontWeight: 900, color: inkColor }}>
                        {dispPriceUnit}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {renderFooter('', false)}
        </div>
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 자이언트 사선 슬래시 (대각선 컬러 슬래시 + 82px 타이틀 + 150px 행사가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 124 : 150, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 66 : 82, 12) * headSectorScale));
    const benefitPeriodLine = [
      isMeaningfulPopValue(s.benefit) ? s.benefit : '',
      isMeaningfulPopValue(s.period) ? s.period : '',
    ].filter(Boolean);

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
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

        {renderMasthead('', { rightColor: theme.accent })}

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
            {(isMeaningfulPopValue(s.stockBadge) || isMeaningfulPopValue(s.kicker)) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(s.stockBadge) && (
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
                )}
                {isMeaningfulPopValue(s.kicker) && (
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{ fontSize: '15.5px', fontWeight: 900, color: theme.primary }}
                  >
                    {s.kicker}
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
                  lineHeight: 1.01,
                  letterSpacing: '-0.05em',
                  color: ctx.titleColor,
                  wordBreak: 'keep-all',
                }}
              >
                {s.headline || (thumbnailMode ? '사선 슬래시 단독 집중특가' : '')}
              </h1>
            )}

            {(hasModelInfo || specList.length > 0) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15.5px', fontWeight: 800, color: inkColor }}>
                    {s.brandCat || (thumbnailMode ? '인기 집중특가 모델' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900, color: theme.accent }}
                  >
                    {s.modelCode || (thumbnailMode ? 'HOT-03' : '')}
                  </code>
                )}
                {specList.length > 0 && (
                  <span data-pop-sector="body" style={{ fontSize: '13px', fontWeight: 700, color: subColor }}>
                    · {specList.join(' · ')}
                  </span>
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
                dark={ctx.isDark}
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
                <b style={{ fontFamily: 'Inter, sans-serif', fontSize: '30px', fontWeight: 900, lineHeight: 1.05 }}>
                  {diffAmt > 0 ? `-${diffAmt}만` : `-${discPct}%`}
                </b>
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FDE68A' }}>SAVE</span>
              </div>
            )}
          </div>

          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              paddingTop: '14px',
              borderTop: `5px solid ${inkColor}`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span {...makeEdProps('single', 'priceLabel')} style={{ fontSize: '20px', fontWeight: 900, color: inkColor }}>
                    {resolvedPriceLabel}
                  </span>
                )}
                {isMeaningfulPopValue(saveLabel) && (
                  <span
                    {...makeEdProps('single', 'saveOverride')}
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '18.5px',
                      fontWeight: 900,
                      padding: '4px 14px',
                      borderRadius: '6px',
                      whiteSpace: saveLabel.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
                    }}
                  >
                    {saveLabel}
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
                    marginTop: '4px',
                  }}
                >
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {benefitPeriodLine.length > 0 && (
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: subColor, marginTop: '4px', lineHeight: 1.3 }}>
                  {isMeaningfulPopValue(s.benefit) && <span {...makeEdProps('single', 'benefit')}>{s.benefit}</span>}
                  {isMeaningfulPopValue(s.benefit) && isMeaningfulPopValue(s.period) ? ' · ' : ''}
                  {isMeaningfulPopValue(s.period) && <span {...makeEdProps('single', 'period')}>{s.period}</span>}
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
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.83,
                    letterSpacing: '-0.056em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: inkColor }}>
                    {dispPriceUnit}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {renderFooter('', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 하이볼티지 풀컬러 페스타 (풀블리드 비비드 시즌 컬러 + 순백색 쇼케이스 카드)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 116 : 140, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 62 : 74, 12) * headSectorScale));

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: (() => {
            const [hA, sA] = hexToHslTuple(theme.accent);
            const [hP] = hexToHslTuple(theme.primary);
            const isAnalogous = sA >= 25 && hueCircularDistance(hA, hP) <= 48 && isDarkHexColor(theme.accent);
            return isAnalogous
              ? `linear-gradient(155deg, ${theme.accent} 0%, ${theme.primary} 92%)`
              : `linear-gradient(155deg, ${mixHexColors(theme.primary, '#FFFFFF', 0.11)} 0%, ${theme.primary} 52%, ${mixHexColors(theme.primary, '#070A12', 0.44)} 100%)`;
          })(),
          color: '#FFFFFF',
        }}
      >
        {renderMasthead('', {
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
            {(isMeaningfulPopValue(s.stockBadge) || isMeaningfulPopValue(s.kicker) || isMeaningfulPopValue(s.period)) && (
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
                {isMeaningfulPopValue(s.stockBadge) && (
                  <span
                    {...makeEdProps('single', 'stockBadge')}
                    style={{
                      background: theme.gold,
                      color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                      fontSize: '15px',
                      fontWeight: 900,
                      padding: '5px 16px',
                      borderRadius: '99px',
                      boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
                    }}
                  >
                    🔥 {s.stockBadge}
                  </span>
                )}
                {isMeaningfulPopValue(s.kicker) && (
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
                )}
                {isMeaningfulPopValue(s.period) && (
                  <span {...makeEdProps('single', 'period')} style={{ fontSize: '13.5px', fontWeight: 800, color: '#FFFFFF' }}>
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
                  letterSpacing: '-0.046em',
                  color: '#FFFFFF',
                  wordBreak: 'keep-all',
                  textShadow: '0 6px 20px rgba(0,0,0,0.22)',
                }}
              >
                {s.headline || (thumbnailMode ? '페스타 집중 특가 대전' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(s.lead) && (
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
            )}
          </div>

          <div
            style={
              isWide
                ? {
                    gridColumn: 2,
                    gridRow: '1 / 3',
                    background: ctx.surfaceBg,
                    color: inkColor,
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
                    color: inkColor,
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
                  borderBottom: `1.5px solid ${lineColor}`,
                  marginBottom: '8px',
                  gap: '8px',
                }}
              >
                {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '14px', fontWeight: 800, color: subColor }}>
                    {s.brandCat || (thumbnailMode ? '페스타 주력 가전' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: theme.accent }}
                  >
                    {s.modelCode || (thumbnailMode ? 'FESTA-04' : '')}
                  </code>
                )}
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
                  dark={isDarkHexColor(ctx.surfaceBg)}
                  accentColor={theme.accent}
                />
              )}
            </div>
          </div>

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
              {isMeaningfulPopValue(saveLabel) && (
                <span
                  {...makeEdProps('single', 'saveOverride')}
                  style={{
                    display: 'inline-block',
                    background: theme.gold,
                    color: ensureReadableTextOnBg('#0B0F19', theme.gold, 4.5),
                    fontSize: '18.5px',
                    fontWeight: 900,
                    padding: '4px 14px',
                    borderRadius: '8px',
                    marginBottom: '6px',
                    whiteSpace: saveLabel.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
                  }}
                >
                  {saveLabel}
                </span>
              )}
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
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </div>
              )}
              {isMeaningfulPopValue(s.benefit) && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.82)', marginTop: '4px', lineHeight: 1.3 }}
                >
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              {isMeaningfulPopValue(resolvedPriceLabel) && (
                <span {...makeEdProps('single', 'priceLabel')} style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: ensureHighlightOnAnchor(theme.primary, '#FFE600') }}>
                  {resolvedPriceLabel}
                </span>
              )}
              {hasPriceText && (
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: ensureHighlightOnAnchor(theme.primary, '#FFE600') }}>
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

        {renderFooter('', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 메가 도어버스터 볼트 (긴급 도어버스터 헤더 + 듀얼 헤일로 + 풀블리드 네온골드 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  const aHeroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '249', isWide ? 118 : 144, 14) * priceSectorScale));
  const aHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(s.headline || '타이틀', isWide ? 62 : 76, 12) * headSectorScale));
  const hasBenefitOrPeriod = isMeaningfulPopValue(s.benefit) || isMeaningfulPopValue(s.period);

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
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
          {isMeaningfulPopValue(spec.store.branchName) && (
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
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isMeaningfulPopValue(s.kicker) && (
            <span
              {...makeEdProps('single', 'kicker')}
              style={{ fontSize: '13.5px', fontWeight: 900, letterSpacing: '0.08em', color: ensureHighlightOnAnchor(theme.primary, '#FFE600') }}
            >
              {s.kicker}
            </span>
          )}
          {isMeaningfulPopValue(s.stockBadge) && (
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
          )}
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
          {isMeaningfulPopValue(s.lead) && (
            <div
              {...makeEdProps('single', 'lead')}
              style={{ fontSize: '16px', fontWeight: 800, color: theme.accent, marginBottom: '6px' }}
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
                fontSize: `${aHeadPx}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.048em',
                color: ctx.titleColor,
                wordBreak: 'keep-all',
              }}
            >
              {s.headline || (thumbnailMode ? '선착순 도어버스터 특가' : '')}
            </h1>
          )}

          {(hasModelInfo || specList.length > 0) && (
            <div
              style={{
                marginTop: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 16px',
                borderRadius: '10px',
                background: ctx.surfaceBg,
                border: `1.5px solid ${lineColor}`,
                flexWrap: 'wrap',
              }}
            >
              {(isMeaningfulPopValue(s.brandCat) || thumbnailMode) && (
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '15px', fontWeight: 800, color: inkColor }}>
                  {s.brandCat || (thumbnailMode ? '선착순 특가 주력가전' : '')}
                </span>
              )}
              {(isMeaningfulPopValue(s.modelCode) || thumbnailMode) && (
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '17px', fontWeight: 900, color: theme.accent }}
                >
                  {s.modelCode || (thumbnailMode ? 'DOOR-01' : '')}
                </code>
              )}
              {specList.length > 0 && (
                <span data-pop-sector="body" style={{ fontSize: '12.5px', fontWeight: 700, color: subColor }}>
                  | {specList.join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>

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
              dark={ctx.isDark}
              accentColor={theme.accent}
            />
          )}
        </div>
      </div>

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
          {(isMeaningfulPopValue(saveLabel) || Boolean(dispBaseNum)) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(saveLabel) && (
                <span
                  {...makeEdProps('single', 'saveOverride')}
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '21px',
                    fontWeight: 900,
                    padding: '5px 16px',
                    borderRadius: '8px',
                    whiteSpace: saveLabel.length > 14 ? 'normal' : 'nowrap', wordBreak: 'keep-all', maxWidth: '100%',
                  }}
                >
                  {saveLabel}
                </span>
              )}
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
                  {isSubSingle ? '월 기본료 ' : '기준가 '}
                  <span {...makeEdProps('single', 'basePrice')}>{dispBaseNum}</span>
                </span>
              )}
            </div>
          )}
          {hasBenefitOrPeriod && (
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.84)' }}>
              {isMeaningfulPopValue(s.benefit) && <span {...makeEdProps('single', 'benefit')}>{s.benefit}</span>}
              {isMeaningfulPopValue(s.benefit) && isMeaningfulPopValue(s.period) ? ' · ' : ''}
              {isMeaningfulPopValue(s.period) && <span {...makeEdProps('single', 'period')}>{s.period}</span>}
            </div>
          )}
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          {isMeaningfulPopValue(resolvedPriceLabel) && (
            <span {...makeEdProps('single', 'priceLabel')} style={{ display: 'block', fontSize: '17.5px', fontWeight: 900, color: '#FFE600' }}>
              {resolvedPriceLabel}
            </span>
          )}
          {hasPriceText && (
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: `${aHeroPx}px`,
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
                <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: '#FFFFFF' }}>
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
};
