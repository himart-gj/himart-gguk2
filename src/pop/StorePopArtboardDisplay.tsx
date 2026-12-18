import React from 'react';
import {
  ensureHighlightOnAnchor,
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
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

export const StorePopArtboardDisplay: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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
  } = ctx;

  const variant = spec.displayVariant || 'A';
  const dp = spec.display;

  const nList = parseManwonNumber(dp.listPrice);
  const nCard = parseManwonNumber(dp.extraCardPrice);
  const heroRaw =
    dp.showExtraCard && Number.isFinite(nCard) && nCard > 0 ? dp.extraCardPrice : dp.displayPrice;
  const nHero = parseManwonNumber(heroRaw);

  const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * ctx.titleScale;
  const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * ctx.priceScale;
  const dispHeroNum = isMeaningfulPopValue(heroRaw)
    ? formatManwonDisplay(heroRaw)
    : thumbnailMode
    ? '189'
    : '';
  const dispListNum = isMeaningfulPopValue(dp.listPrice)
    ? formatManwonDisplay(dp.listPrice)
    : thumbnailMode
    ? '259'
    : '';
  const dispMidNum = isMeaningfulPopValue(dp.displayPrice)
    ? formatManwonDisplay(dp.displayPrice)
    : thumbnailMode
    ? '204'
    : '';
  const hasHeroNum = Boolean(dispHeroNum);
  const showPriceUnit = Boolean(dispHeroNum);
  const hasModelInfo = Boolean(isMeaningfulPopValue(dp.brandCat) || isMeaningfulPopValue(dp.modelCode) || thumbnailMode);

  const discPct =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero && nList > 0 && nHero > 0
      ? Math.round(((nList - nHero) / nList) * 100)
      : thumbnailMode
      ? 27
      : 0;
  const diffAmt =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero && nHero > 0
      ? Math.round((nList - nHero) * 10) / 10
      : thumbnailMode
      ? 70
      : 0;

  const resolvedPriceLabel =
    dp.priceLabel !== undefined
      ? dp.priceLabel
      : dp.showExtraCard
      ? '제휴혜택 최종 진열특가'
      : '전시정품 최종 행사가';

  const trustArr = String(dp.trustPills || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  const specArr = String(dp.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 자이언트 할인율 워터마크 (무박스 거대 -XX% 배경 + 78px 타이틀 + 146px 특가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispHeroNum || '189', isWide ? 120 : 146, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(dp.headline || '진열특가', isWide ? 64 : 78, 12) * headSectorScale));

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {discPct > 0 && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: '24px',
              top: isWide ? '54px' : '74px',
              fontFamily: 'Inter, sans-serif',
              fontSize: isWide ? '185px' : '235px',
              fontWeight: 900,
              lineHeight: 0.8,
              letterSpacing: '-0.07em',
              color: theme.surfaceTint,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            -{discPct}%
          </div>
        )}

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
            gap: isWide ? '14px 34px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            {(isMeaningfulPopValue(dp.badgeText) || isMeaningfulPopValue(dp.conditionGrade)) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(dp.badgeText) && (
                  <span
                    {...makeEdProps('display', 'badgeText')}
                    style={{
                      fontSize: '17px',
                      fontWeight: 900,
                      color: theme.accent,
                    }}
                  >
                    ● {dp.badgeText}
                  </span>
                )}
                {isMeaningfulPopValue(dp.badgeText) && isMeaningfulPopValue(dp.conditionGrade) && (
                  <span style={{ color: '#CBD5E1', fontWeight: 900 }}>/</span>
                )}
                {isMeaningfulPopValue(dp.conditionGrade) && (
                  <span
                    {...makeEdProps('display', 'conditionGrade')}
                    style={{
                      fontSize: '16px',
                      fontWeight: 900,
                      color: theme.primary,
                      textDecoration: 'underline',
                      textDecorationColor: theme.gold,
                      textDecorationThickness: '3px',
                      textUnderlineOffset: '4px',
                    }}
                  >
                    {dp.conditionGrade}
                  </span>
                )}
              </div>
            )}

            {(isMeaningfulPopValue(dp.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('display', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.02,
                  letterSpacing: '-0.048em',
                  color: ctx.titleColor,
                  marginTop: '10px',
                  wordBreak: 'keep-all',
                }}
              >
                {dp.headline || (thumbnailMode ? '진열 정품 단 1대 파격 인하' : '')}
              </h1>
            )}

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '12px',
                  paddingTop: '10px',
                  borderTop: `2px solid ${inkColor}`,
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                {(isMeaningfulPopValue(dp.brandCat) || thumbnailMode) && (
                  <span
                    {...makeEdProps('display', 'brandCat')}
                    style={{ fontSize: '15.5px', fontWeight: 800, color: inkColor }}
                  >
                    {dp.brandCat || (thumbnailMode ? '프리미엄 진열 정품' : '')}
                  </span>
                )}
                {(isMeaningfulPopValue(dp.modelCode) || thumbnailMode) && (
                  <code
                    {...makeEdProps('display', 'modelCode')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '18px',
                      fontWeight: 900,
                      color: theme.accent,
                    }}
                  >
                    {dp.modelCode || (thumbnailMode ? 'DISPLAY-02' : '')}
                  </code>
                )}
              </div>
            )}

            {trustArr.length > 0 && (
              <div
                data-pop-sector="body"
                style={{
                  marginTop: '8px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  color: subColor,
                }}
              >
                {trustArr.map((tr, i) => (
                  <span key={i}>
                    <b style={{ color: theme.accent, marginRight: '3px' }}>✓</b>
                    {tr}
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
                width: isWide ? '370px' : '430px',
                height: isWide ? '370px' : '430px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.surfaceTint} 0%, rgba(255,255,255,0) 70%)`,
              }}
            />
            {dp.customImg ? (
              <img
                data-pop-role="product-img"
                src={dp.customImg}
                alt={dp.modelCode || '전시 제품'}
                style={{
                  maxHeight: isWide ? '405px' : '425px',
                  maxWidth: '94%',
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

            {(discPct > 0 || diffAmt > 0) && (
              <div
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '10px',
                  width: '126px',
                  height: '126px',
                  borderRadius: '50%',
                  background: theme.accent,
                  color: '#FFFFFF',
                  boxShadow: '0 16px 30px rgba(0,0,0,0.20)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: 'rotate(7deg)',
                  zIndex: 3,
                }}
              >
                <b style={{ fontFamily: 'Inter, sans-serif', fontSize: '33px', fontWeight: 900, lineHeight: 1.0 }}>
                  {discPct > 0 ? `-${discPct}%` : `-${diffAmt}만`}
                </b>
                <span style={{ fontSize: '12px', fontWeight: 900, color: '#FFE600', marginTop: '2px' }}>
                  SAVE
                </span>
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
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {isMeaningfulPopValue(resolvedPriceLabel) && (
                  <span {...makeEdProps('display', 'priceLabel')} style={{ fontSize: '19.5px', fontWeight: 900, color: inkColor }}>
                    {resolvedPriceLabel}
                  </span>
                )}
                {diffAmt > 0 && (
                  <span
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '18.5px',
                      fontWeight: 900,
                      padding: '4px 13px',
                      borderRadius: '7px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    -{diffAmt}만원 할인
                  </span>
                )}
              </div>
              {dispListNum && (
                <div style={{ fontSize: '18px', fontWeight: 800, color: subColor, marginTop: '4px', whiteSpace: dp.showExtraCard && dispMidNum ? 'normal' : 'nowrap', wordBreak: 'keep-all' }}>
                  출고가 <s {...makeEdProps('display', 'listPrice')}>{dispListNum}만원</s>
                  {dp.showExtraCard && dispMidNum ? ` → 진열가 ${dispMidNum}만원` : ''}
                </div>
              )}
              {isMeaningfulPopValue(dp.benefit) && (
                <div
                  {...makeEdProps('display', 'benefit')}
                  style={{ fontSize: '12.5px', fontWeight: 700, color: subColor, marginTop: '4px' }}
                >
                  {dp.benefit}
                </div>
              )}
            </div>

            {hasHeroNum && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: priceColor, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${heroFontPx}px`,
                    whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.84,
                    letterSpacing: '-0.055em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {dispHeroNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: inkColor }}>만원</span>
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
     [시안 C] 보증 갤러리 골드 프레임 (뮤지엄 아이보리 보증서 + 골드 이중 프레임 + 딥네이비 명판)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispHeroNum || '189', isWide ? 112 : 134, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(dp.headline || '보증서', isWide ? 58 : 70, 12) * headSectorScale));
    const goldStroke = '#B4832E';
    const royalNavy = theme.primary;

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: theme.bg,
          color: inkColor,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '14px',
            border: `2px solid ${goldStroke}`,
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: '5px',
              border: '1px solid rgba(180,131,46,0.45)',
            }}
          />
        </div>

        {renderMasthead('', { rightColor: goldStroke })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 50px 14px' : '22px 50px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '14px 32px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {(isMeaningfulPopValue(dp.badgeText) || isMeaningfulPopValue(dp.conditionGrade)) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    {isMeaningfulPopValue(dp.badgeText) && (
                      <span
                        {...makeEdProps('display', 'badgeText')}
                        style={{
                          background: royalNavy,
                          color: '#FDE68A',
                          fontSize: '14.5px',
                          fontWeight: 900,
                          padding: '5px 15px',
                          borderRadius: '6px',
                          border: `1.5px solid ${goldStroke}`,
                        }}
                      >
                        {dp.badgeText}
                      </span>
                    )}
                    {isMeaningfulPopValue(dp.conditionGrade) && (
                      <span
                        {...makeEdProps('display', 'conditionGrade')}
                        style={{
                          background: theme.surfaceTint,
                          border: `1.5px solid ${goldStroke}`,
                          color: '#855812',
                          fontSize: '14px',
                          fontWeight: 900,
                          padding: '4px 13px',
                          borderRadius: '6px',
                        }}
                      >
                        ★ {dp.conditionGrade}
                      </span>
                    )}
                  </div>
                )}

                {(isMeaningfulPopValue(dp.headline) || thumbnailMode) && (
                  <h1
                    data-pop-role="headline"
                    data-pop-sized="1"
                    {...makeEdProps('display', 'headline')}
                    style={{
                      fontSize: `${headFontPx}px`,
                      fontWeight: 900,
                      lineHeight: 1.04,
                      letterSpacing: '-0.046em',
                      color: ctx.titleColor,
                      wordBreak: 'keep-all',
                    }}
                  >
                    {dp.headline || (thumbnailMode ? '매장 보증 전시정품 특별가' : '')}
                  </h1>
                )}
              </div>

              {!isWide && (discPct > 0 || thumbnailMode) && (
                <SignatureEditorialSeal
                  color={goldStroke}
                  sub="OFFICIAL WARRANTY"
                  badgeText={discPct > 0 ? `-${discPct}%` : 'S-GRADE'}
                />
              )}
            </div>

            {(hasModelInfo || trustArr.length > 0) && (
              <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                {hasModelInfo && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '5px 14px',
                      borderRadius: '8px',
                      background: ctx.surfaceBg,
                      border: `1.5px solid ${lineColor}`,
                    }}
                  >
                    {(isMeaningfulPopValue(dp.brandCat) || thumbnailMode) && (
                      <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '14.5px', fontWeight: 800, color: inkColor }}>
                        {dp.brandCat || (thumbnailMode ? '매장 보증 전시정품' : '')}
                      </span>
                    )}
                    {(isMeaningfulPopValue(dp.modelCode) || thumbnailMode) && (
                      <code
                        {...makeEdProps('display', 'modelCode')}
                        style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, color: theme.accent }}
                      >
                        {dp.modelCode || (thumbnailMode ? 'CERT-03' : '')}
                      </code>
                    )}
                  </span>
                )}
                {trustArr.map((tr, i) => (
                  <span
                    key={i}
                    data-pop-sector="body"
                    style={{
                      background: theme.surfaceTint,
                      border: '1px solid rgba(180,131,46,0.4)',
                      borderRadius: '99px',
                      padding: '4px 11px',
                      fontSize: '12px',
                      fontWeight: 800,
                      color: inkColor,
                    }}
                  >
                    ✓ {tr}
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
                    background: ctx.surfaceBg,
                    borderRadius: '24px',
                    border: `1.5px solid rgba(180,131,46,0.45)`,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                  }
                : {
                    flex: 1,
                    minHeight: 0,
                    margin: '12px 0',
                    background: ctx.surfaceBg,
                    borderRadius: '24px',
                    border: `1.5px solid rgba(180,131,46,0.45)`,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                  }
            }
          >
            {dp.customImg ? (
              <img
                data-pop-role="product-img"
                src={dp.customImg}
                alt={dp.modelCode || '전시 제품'}
                style={{
                  maxHeight: isWide ? '395px' : '400px',
                  maxWidth: '92%',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 22px 32px rgba(19,34,56,0.22))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={isDarkHexColor(ctx.surfaceBg)}
                accentColor={goldStroke}
              />
            )}
          </div>

          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: royalNavy,
              color: '#FFFFFF',
              borderRadius: '20px',
              border: `2.5px solid ${goldStroke}`,
              padding: isWide ? '16px 26px' : '20px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '0 18px 36px rgba(19,34,56,0.22)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              {diffAmt > 0 && (
                <span
                  style={{
                    display: 'inline-block',
                    background: theme.gold,
                    color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
                    fontSize: '18.5px',
                    fontWeight: 900,
                    padding: '4px 14px',
                    borderRadius: '7px',
                    marginBottom: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  -{diffAmt}만원 특별인하 {discPct > 0 ? `(${discPct}%↓)` : ''}
                </span>
              )}
              {dispListNum && (
                <div style={{ fontSize: '17.5px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', whiteSpace: dp.showExtraCard && dispMidNum ? 'normal' : 'nowrap', wordBreak: 'keep-all' }}>
                  출고가 <s {...makeEdProps('display', 'listPrice')}>{dispListNum}만원</s>
                  {dp.showExtraCard && dispMidNum ? ` → 진열가 ${dispMidNum}만원` : ''}
                </div>
              )}
              {isMeaningfulPopValue(dp.benefit) && (
                <div
                  {...makeEdProps('display', 'benefit')}
                  style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.82)', marginTop: '4px', lineHeight: 1.3 }}
                >
                  {dp.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              {isMeaningfulPopValue(resolvedPriceLabel) && (
                <span {...makeEdProps('display', 'priceLabel')} style={{ display: 'block', fontSize: '16.5px', fontWeight: 900, color: '#FDE68A' }}>
                  {resolvedPriceLabel}
                </span>
              )}
              {hasHeroNum && (
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: ensureHighlightOnAnchor(royalNavy, '#FFE600') }}>
                  <span
                    data-pop-role="hero-price"
                    data-pop-sized="1"
                    {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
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
                    {dispHeroNum}
                  </span>
                  {showPriceUnit && (
                    <span style={{ fontSize: isWide ? '34px' : '40px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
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
     [시안 D] 프라이스 드롭 스텝 쇼카드 (강렬한 컬러 헤더 + 풀폭 무대 + 계단식 가격 인하 보드)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const heroFontPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispHeroNum || '189', isWide ? 112 : 134, 14) * priceSectorScale));
    const headFontPx = Math.max(12, Math.round(calcHeadlineFontPx(dp.headline || '진열특가', isWide ? 56 : 68, 12) * headSectorScale));
    const hasTopStepRow = Boolean(dispListNum) || diffAmt > 0;

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        <header
          style={{
            background: theme.accent,
            color: '#FFFFFF',
            padding: isWide ? '16px 46px' : '20px 46px',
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
                  borderLeft: '2px solid rgba(255,255,255,0.45)',
                }}
              >
                {spec.store.branchName}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {isMeaningfulPopValue(dp.conditionGrade) && (
              <span
                {...makeEdProps('display', 'conditionGrade')}
                style={{
                  background: 'rgba(0,0,0,0.24)',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  padding: '5px 13px',
                  borderRadius: '99px',
                }}
              >
                {dp.conditionGrade}
              </span>
            )}
            {isMeaningfulPopValue(dp.badgeText) && (
              <span
                {...makeEdProps('display', 'badgeText')}
                style={{
                  background: theme.gold,
                  color: '#0F172A',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  padding: '5px 15px',
                  borderRadius: '99px',
                }}
              >
                {dp.badgeText}
              </span>
            )}
          </div>
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 46px 12px' : '18px 44px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '12px 30px' : '12px',
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } : undefined}>
            {(isMeaningfulPopValue(dp.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('display', 'headline')}
                style={{
                  fontSize: `${headFontPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.04,
                  letterSpacing: '-0.046em',
                  color: ctx.titleColor,
                  wordBreak: 'keep-all',
                }}
              >
                {dp.headline || (thumbnailMode ? '계단식 프라이스 드롭' : '')}
              </h1>
            )}

            {(hasModelInfo || trustArr.length > 0 || specArr.length > 0) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
                {hasModelInfo && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: ctx.surfaceBg,
                      border: `1.5px solid ${theme.primary}`,
                      borderRadius: '99px',
                      padding: '4px 14px',
                    }}
                  >
                    {(isMeaningfulPopValue(dp.brandCat) || thumbnailMode) && (
                      <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '14px', fontWeight: 800, color: inkColor }}>
                        {dp.brandCat || (thumbnailMode ? '진열 현품 모델' : '')}
                      </span>
                    )}
                    {(isMeaningfulPopValue(dp.modelCode) || thumbnailMode) && (
                      <code
                        {...makeEdProps('display', 'modelCode')}
                        style={{ fontFamily: 'Inter, sans-serif', fontSize: '15.5px', fontWeight: 900, color: theme.accent }}
                      >
                        {dp.modelCode || (thumbnailMode ? 'DISPLAY-04' : '')}
                      </code>
                    )}
                  </span>
                )}
                {(trustArr.length > 0 ? trustArr : specArr).map((tr, i) => (
                  <span
                    key={i}
                    data-pop-sector="body"
                    style={{
                      background: theme.surfaceTint,
                      borderRadius: '99px',
                      padding: '4px 11px',
                      fontSize: '12px',
                      fontWeight: 800,
                      color: inkColor,
                    }}
                  >
                    ✓ {tr}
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
                    background: ctx.surfaceBg,
                    borderRadius: '24px',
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
                    background: ctx.surfaceBg,
                    borderRadius: '24px',
                    border: `1.5px solid ${lineColor}`,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '14px',
                    overflow: 'hidden',
                  }
            }
          >
            {dp.customImg ? (
              <img
                data-pop-role="product-img"
                src={dp.customImg}
                alt={dp.modelCode || '전시 제품'}
                style={{
                  maxHeight: isWide ? '370px' : '345px',
                  maxWidth: '92%',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 20px 28px rgba(15,23,42,0.20))',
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

          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              borderRadius: '20px',
              overflow: 'hidden',
              border: `3px solid ${theme.primary}`,
              background: ctx.surfaceBg,
              boxShadow: '0 14px 30px rgba(15,23,42,0.10)',
            }}
          >
            {hasTopStepRow && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: dispListNum && diffAmt > 0 ? '1fr 1.15fr' : '1fr',
                  background: '#F1F5F9',
                  borderBottom: `1.5px solid ${lineColor}`,
                }}
              >
                {dispListNum && (
                  <div
                    style={{
                      padding: '9px 20px',
                      borderRight: diffAmt > 0 ? `1.5px solid ${lineColor}` : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#64748B' }}>출고가</span>
                    <s
                      {...makeEdProps('display', 'listPrice')}
                      style={{ fontFamily: 'Inter, sans-serif', fontSize: '19px', fontWeight: 800, color: '#64748B', whiteSpace: 'nowrap' }}
                    >
                      {dispListNum}만원
                    </s>
                  </div>
                )}
                {diffAmt > 0 && (
                  <div
                    style={{
                      padding: '9px 20px',
                      background: theme.surfaceTint,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontSize: '13.5px', fontWeight: 900, color: theme.primary }}>
                      {dp.showExtraCard && dispMidNum ? `진열가 ${dispMidNum}만` : '인하 폭'}
                    </span>
                    <b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '19.5px', fontWeight: 900, color: theme.accent, whiteSpace: 'nowrap' }}>
                      -{diffAmt}만원 {discPct > 0 ? `(${discPct}%↓)` : ''}
                    </b>
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                padding: isWide ? '14px 24px' : '16px 26px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {isMeaningfulPopValue(resolvedPriceLabel) && (
                    <span {...makeEdProps('display', 'priceLabel')} style={{ fontSize: '20.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all', lineHeight: 1.2 }}>
                      {resolvedPriceLabel}
                    </span>
                  )}
                  {discPct > 0 && (
                    <span
                      style={{
                        background: theme.accent,
                        color: '#FFFFFF',
                        fontSize: '15px',
                        fontWeight: 900,
                        padding: '3px 11px',
                        borderRadius: '6px',
                      }}
                    >
                      -{discPct}% OFF
                    </span>
                  )}
                </div>
                {isMeaningfulPopValue(dp.benefit) && (
                  <div
                    {...makeEdProps('display', 'benefit')}
                    style={{ fontSize: '12px', fontWeight: 700, color: subColor, marginTop: '4px' }}
                  >
                    {dp.benefit}
                  </div>
                )}
              </div>

              {hasHeroNum && (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: priceColor, flexShrink: 0 }}>
                  <span
                    data-pop-role="hero-price"
                    data-pop-sized="1"
                    {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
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
                    {dispHeroNum}
                  </span>
                  {showPriceUnit && (
                    <span style={{ fontSize: isWide ? '34px' : '40px', fontWeight: 900, color: inkColor }}>만원</span>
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
     [시안 A] 메가 클리어런스 다크볼트 (상단 사선 스트라이프 + 74px 타이틀 + 140px 네온골드 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  const aHeroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispHeroNum || '189', isWide ? 116 : 140, 14) * priceSectorScale));
  const aHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(dp.headline || '진열특가', isWide ? 60 : 74, 12) * headSectorScale));

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      <div
        style={{
          height: '10px',
          background: `repeating-linear-gradient(-45deg, ${theme.accent} 0px, ${theme.accent} 14px, #FFE600 14px, #FFE600 28px)`,
          flexShrink: 0,
        }}
      />
      <header
        style={{
          position: 'relative',
          zIndex: 3,
          background: theme.primary,
          color: '#FFFFFF',
          padding: isWide ? '16px 48px' : '20px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <HimartOfficialCiSvg white heightPx={26} />
          {isMeaningfulPopValue(spec.store.branchName) && (
            <span
              {...makeEdProps('store', 'branchName')}
              style={{
                fontSize: '18px',
                fontWeight: 800,
                paddingLeft: '12px',
                borderLeft: '1.5px solid rgba(255,255,255,0.35)',
              }}
            >
              {spec.store.branchName}
            </span>
          )}
        </div>
        {isMeaningfulPopValue(dp.badgeText) && (
          <span
            {...makeEdProps('display', 'badgeText')}
            style={{
              background: theme.gold,
              color: '#111318',
              fontSize: '15px',
              fontWeight: 900,
              padding: '5px 14px',
              borderRadius: '6px',
            }}
          >
            {dp.badgeText}
          </span>
        )}
      </header>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '16px 48px' : '24px 48px 18px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '52% 48%' : undefined,
          alignItems: 'center',
          gap: isWide ? '26px' : undefined,
        }}
      >
        <div style={{ width: '100%' }}>
          {(isMeaningfulPopValue(dp.conditionGrade) || discPct > 0) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              {isMeaningfulPopValue(dp.conditionGrade) && (
                <span
                  {...makeEdProps('display', 'conditionGrade')}
                  style={{
                    background: theme.primary,
                    color: '#FFFFFF',
                    fontSize: '14.5px',
                    fontWeight: 900,
                    padding: '5px 14px',
                    borderRadius: '6px',
                  }}
                >
                  {dp.conditionGrade}
                </span>
              )}
              {discPct > 0 && (
                <span
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: '16px',
                    fontWeight: 900,
                    padding: '5px 14px',
                    borderRadius: '6px',
                  }}
                >
                  -{discPct}% OFF
                </span>
              )}
            </div>
          )}

          {(isMeaningfulPopValue(dp.headline) || thumbnailMode) && (
            <h1
              data-pop-role="headline"
              data-pop-sized="1"
              {...makeEdProps('display', 'headline')}
              style={{
                fontSize: `${aHeadPx}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.046em',
                color: ctx.titleColor,
                wordBreak: 'keep-all',
              }}
            >
              {dp.headline || (thumbnailMode ? '진열 현품 클리어런스' : '')}
            </h1>
          )}

          {hasModelInfo && (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
              {(isMeaningfulPopValue(dp.brandCat) || thumbnailMode) && (
                <span
                  {...makeEdProps('display', 'brandCat')}
                  style={{ fontSize: '16px', fontWeight: 800, color: subColor }}
                >
                  {dp.brandCat || (thumbnailMode ? '프리미엄 진열 정품' : '')}
                </span>
              )}
              {(isMeaningfulPopValue(dp.modelCode) || thumbnailMode) && (
                <code
                  {...makeEdProps('display', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '18px',
                    fontWeight: 900,
                    color: theme.accent,
                  }}
                >
                  {dp.modelCode || (thumbnailMode ? 'CLEARANCE-01' : '')}
                </code>
              )}
            </div>
          )}

          {trustArr.length > 0 && (
            <div data-pop-sector="body" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
              {trustArr.map((tr, i) => (
                <span
                  key={i}
                  style={{
                    background: ctx.surfaceBg,
                    border: `1px solid ${lineColor}`,
                    borderRadius: '99px',
                    padding: '4px 11px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    color: inkColor,
                  }}
                >
                  ✓ {tr}
                </span>
              ))}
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
            margin: isWide ? 0 : '10px 0',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: isWide ? '350px' : '420px',
              height: isWide ? '350px' : '420px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
            }}
          />
          {dp.customImg ? (
            <img
              data-pop-role="product-img"
              src={dp.customImg}
              alt={dp.modelCode || '전시 제품'}
              style={{
                maxHeight: isWide ? '365px' : '415px',
                maxWidth: '92%',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 22px 32px rgba(0,0,0,0.24))',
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
          padding: isWide ? '16px 48px' : '22px 48px',
          borderTop: `5px solid ${theme.accent}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {diffAmt > 0 && (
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
                총 -{diffAmt}만원 즉시 세이브
              </span>
            )}
            {dispListNum && (
              <span style={{ fontSize: '18.5px', fontWeight: 700, color: 'rgba(255,255,255,0.74)', whiteSpace: dp.showExtraCard && dispMidNum ? 'normal' : 'nowrap', wordBreak: 'keep-all' }}>
                출고가 <s {...makeEdProps('display', 'listPrice')}>{dispListNum}만원</s>
                {dp.showExtraCard && dispMidNum ? ` → 진열가 ${dispMidNum}만원` : ''}
              </span>
            )}
          </div>
          {isMeaningfulPopValue(dp.benefit) && (
            <div {...makeEdProps('display', 'benefit')} style={{ fontSize: '13px', color: 'rgba(255,255,255,0.86)', fontWeight: 600 }}>
              {dp.benefit}
            </div>
          )}
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          {isMeaningfulPopValue(resolvedPriceLabel) && (
            <span {...makeEdProps('display', 'priceLabel')} style={{ display: 'block', fontSize: '17.5px', fontWeight: 900, color: '#FFE600' }}>
              {resolvedPriceLabel}
            </span>
          )}
          {hasHeroNum && (
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
              <span
                data-pop-role="hero-price"
                data-pop-sized="1"
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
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
                {dispHeroNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: isWide ? '36px' : '42px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
              )}
            </div>
          )}
        </div>
      </div>

      {renderFooter('', true)}
    </article>
  );
};
