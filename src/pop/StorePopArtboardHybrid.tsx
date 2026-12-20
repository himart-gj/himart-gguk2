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
import { HybridComboItem } from './storePopHybridConfig';

export interface StorePopArtboardHybridProps {
  ctx: ArtboardSharedCtx;
}

export const StorePopArtboardHybrid: React.FC<StorePopArtboardHybridProps> = ({ ctx }) => {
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
    makeEdProps,
    renderMasthead,
    renderFooter,
    renderTicketNotches,
  } = ctx;

  const hyb = spec.hybrid;
  const variant = spec.hybridVariant || 'A';
  const mode = hyb.mode || 'single_vs_sub';

  const genItems = (hyb.items || []).filter((it) => it.purchaseType === 'general');
  const subItems = (hyb.items || []).filter((it) => it.purchaseType === 'sub');

  const meaningfulGenItems = genItems.filter(
    (it) =>
      isMeaningfulPopValue(it.model) ||
      isMeaningfulPopValue(it.cat) ||
      isMeaningfulPopValue(it.customImg) ||
      isMeaningfulPopValue(it.finalPriceMan)
  );
  const meaningfulSubItems = subItems.filter(
    (it) =>
      isMeaningfulPopValue(it.model) ||
      isMeaningfulPopValue(it.cat) ||
      isMeaningfulPopValue(it.customImg) ||
      it.baseMonthlyWon > 0
  );

  // 공유 히어로(single_vs_sub) 또는 개별 대표 아이템
  const primaryHeroItem: HybridComboItem | undefined =
    meaningfulGenItems[0] || meaningfulSubItems[0] || genItems[0] || subItems[0];
  const primaryGenItem: HybridComboItem | undefined = meaningfulGenItems[0] || genItems[0];
  const primarySubItem: HybridComboItem | undefined =
    mode === 'single_vs_sub'
      ? meaningfulSubItems[0] || primaryHeroItem
      : meaningfulSubItems[0] || subItems[0];

  // 일반구매 대표 금액 (취소선 역전 방어 isValidHigherBasePrice 준수)
  const rawGenFinalStr = isMeaningfulPopValue(hyb.generalFinalTotalMan)
    ? formatManwonDisplay(hyb.generalFinalTotalMan)
    : isMeaningfulPopValue(primaryGenItem?.finalPriceMan)
    ? formatManwonDisplay(primaryGenItem!.finalPriceMan)
    : thumbnailMode
    ? '374'
    : '';

  const rawGenBaseCandidate = isMeaningfulPopValue(hyb.generalBaseTotalMan)
    ? hyb.generalBaseTotalMan
    : primaryGenItem?.basePriceMan || '';
  const hasValidGenBase = isValidHigherBasePrice(rawGenBaseCandidate, rawGenFinalStr);
  const genBaseStr = hasValidGenBase ? formatManwonDisplay(rawGenBaseCandidate) : '';
  const genHasUnitInStr = /원|만/.test(rawGenFinalStr);

  // 구독구매 대표 금액
  const effSubFinalWon =
    hyb.subBaseMonthlyWon > 0
      ? Math.max(0, Math.round(hyb.subFinalMonthlyWon))
      : primarySubItem && primarySubItem.baseMonthlyWon > 0
      ? Math.max(
          0,
          Math.round(
            primarySubItem.finalMonthlyWon > 0
              ? primarySubItem.finalMonthlyWon
              : primarySubItem.baseMonthlyWon
          )
        )
      : 0;
  const effSubBaseWon =
    hyb.subBaseMonthlyWon > 0
      ? Math.round(hyb.subBaseMonthlyWon)
      : primarySubItem?.baseMonthlyWon || 0;

  const hasSubHero = effSubBaseWon > 0 || effSubFinalWon > 0 || thumbnailMode;
  const subFinalNumStr =
    effSubBaseWon > 0 || effSubFinalWon > 0
      ? effSubFinalWon.toLocaleString('ko-KR')
      : thumbnailMode
      ? '42,900'
      : '';
  const hasValidSubBase = effSubBaseWon > 0 && effSubBaseWon > effSubFinalWon;
  const subBaseNumStr = hasValidSubBase ? effSubBaseWon.toLocaleString('ko-KR') : '';

  // 대비가 보장된 존 컬러
  const genAnchorBg = theme.primary;
  const subAnchorBg = ensureReadableTextOnBg(theme.accent, '#FFFFFF', 3.4);
  const genFocalCol = ensureReadableTextOnBg(priceColor, surfaceBg, 3.6);
  const subFocalCol = ensureReadableTextOnBg(theme.accent, surfaceBg, 3.6);

  const headPx = calcHeadlineFontPx(
    hyb.headline || '일반구매 + 가전구독 동시 연출',
    isWide ? 46 : 50,
    26
  );
  const genPricePx = calcHeroPriceFontPx(rawGenFinalStr || '374', isWide ? 72 : 84, 34);
  const subPricePx = calcHeroPriceFontPx(subFinalNumStr || '42,900', isWide ? 62 : 72, 30);

  const renderProductVisual = (
    item: HybridComboItem | undefined,
    maxH: number,
    darkStage = false
  ) => {
    if (item?.customImg) {
      return (
        <img
          data-pop-role="product-img"
          src={item.customImg}
          alt={item.model || item.cat || '제품 이미지'}
          style={{
            maxHeight: `${maxH}px`,
            maxWidth: '92%',
            objectFit: 'contain',
            filter: 'drop-shadow(0 16px 26px rgba(15,23,42,0.20))',
          }}
        />
      );
    }
    return (
      <EmptyProductStagePrompt
        interactive={interactive}
        thumbnailMode={thumbnailMode}
        dark={darkStage}
        accentColor={theme.accent}
      />
    );
  };

  const renderMultiGroupGallery = (
    items: HybridComboItem[],
    maxH: number,
    isSubGroup: boolean,
    darkCard = false
  ) => {
    const valid = items.filter(
      (it) =>
        isMeaningfulPopValue(it.cat) ||
        isMeaningfulPopValue(it.model) ||
        isMeaningfulPopValue(it.customImg)
    );
    if (valid.length === 0) {
      return (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <EmptyProductStagePrompt
            interactive={interactive}
            thumbnailMode={thumbnailMode}
            dark={darkCard}
            accentColor={isSubGroup ? subAnchorBg : theme.primary}
          />
        </div>
      );
    }

    const withImgs = valid.filter((x) => isMeaningfulPopValue(x.customImg));
    const visibleRows = valid.slice(0, isWide ? 3 : 4);
    const hiddenCount = Math.max(0, valid.length - visibleRows.length);

    return (
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          justifyContent: 'space-between',
        }}
      >
        {withImgs.length > 0 && (
          <div
            style={{
              height: `${maxH}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '6px',
              borderRadius: '14px',
              background: darkCard ? 'rgba(255,255,255,0.05)' : theme.surfaceTint,
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {withImgs.slice(0, 3).map((im) => (
              <img
                key={im.id}
                data-pop-role="product-img"
                src={im.customImg}
                alt={im.model || im.cat}
                style={{
                  maxHeight: `${maxH - 12}px`,
                  maxWidth: `${Math.floor(92 / Math.min(3, withImgs.length))}%`,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.18))',
                }}
              />
            ))}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', minHeight: 0 }}>
          {visibleRows.map((it, idx) => {
            const priceTag = isSubGroup
              ? it.isZeroAddon
                ? '결합 체감 0원'
                : it.baseMonthlyWon > 0
                ? `${it.subPeriod}M · 월 ${it.baseMonthlyWon.toLocaleString('ko-KR')}원`
                : `${it.subPeriod}개월 구독`
              : isMeaningfulPopValue(it.finalPriceMan)
              ? `${formatManwonDisplay(it.finalPriceMan)}만원`
              : '';
            return (
              <div
                key={it.id || idx}
                data-pop-sector="body"
                style={secStyle('body', {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: darkCard ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.035)',
                  border: `1px solid ${darkCard ? 'rgba(255,255,255,0.12)' : lineColor}`,
                })}
              >
                <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {isMeaningfulPopValue(it.cat) && (
                    <span style={{ fontSize: '13px', fontWeight: 900, color: darkCard ? '#F8FAFC' : inkColor, wordBreak: 'keep-all' }}>
                      {it.cat}
                    </span>
                  )}
                  {isMeaningfulPopValue(it.model) && (
                    <code
                      style={{
                        fontFamily: numberFontFamily,
                        fontSize: '11.5px',
                        fontWeight: 800,
                        color: darkCard ? '#CBD5E1' : subColor,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {it.model}
                    </code>
                  )}
                </div>
                {isMeaningfulPopValue(priceTag) && (
                  <span
                    style={{
                      fontFamily: numberFontFamily,
                      fontSize: '12.5px',
                      fontWeight: 900,
                      color: it.isZeroAddon
                        ? '#10B981'
                        : darkCard
                        ? '#FFE600'
                        : isSubGroup
                        ? subFocalCol
                        : genFocalCol,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {priceTag}
                  </span>
                )}
              </div>
            );
          })}
          {hiddenCount > 0 && (
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: darkCard ? '#CBD5E1' : subColor, textAlign: 'right' }}>
              + 외 {hiddenCount}품목 포함
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTopTitleBlock = (darkMode = isDark, centered = false) => {
    const tCol = darkMode ? '#F8FAFC' : titleColor;
    const sCol = darkMode ? 'rgba(248,250,252,0.80)' : subColor;
    return (
      <div style={{ textAlign: centered ? 'center' : 'left', flexShrink: 0 }}>
        {(isMeaningfulPopValue(hyb.kicker) || isMeaningfulPopValue(hyb.period)) && (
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
            {isMeaningfulPopValue(hyb.kicker) && (
              <span
                {...makeEdProps('hybrid', 'kicker')}
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '4px 13px',
                  borderRadius: '99px',
                  background: darkMode ? 'rgba(255,255,255,0.14)' : genAnchorBg,
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 900,
                  letterSpacing: '-0.01em',
                })}
              >
                {hyb.kicker}
              </span>
            )}
            {isMeaningfulPopValue(hyb.period) && (
              <span
                {...makeEdProps('hybrid', 'period')}
                style={secStyle('kicker', {
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '99px',
                  border: `1.5px solid ${darkMode ? 'rgba(255,255,255,0.28)' : lineColor}`,
                  color: tCol,
                  fontSize: '12.5px',
                  fontWeight: 800,
                })}
              >
                {hyb.period}
              </span>
            )}
          </div>
        )}

        {(isMeaningfulPopValue(hyb.headline) || thumbnailMode) && (
          <h1
            data-pop-role="headline"
            data-pop-sized="1"
            {...makeEdProps('hybrid', 'headline')}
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
            {hyb.headline || (thumbnailMode ? '일반구매 vs 가전구독 한눈 비교' : '')}
          </h1>
        )}

        {isMeaningfulPopValue(hyb.subLead) && (
          <p
            {...makeEdProps('hybrid', 'subLead')}
            style={secStyle('subhead', {
              marginTop: '7px',
              fontSize: isWide ? '14.5px' : '15.5px',
              fontWeight: 700,
              color: sCol,
              lineHeight: 1.32,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {hyb.subLead}
          </p>
        )}
      </div>
    );
  };

  const renderSingleItemTag = (item: HybridComboItem | undefined, darkCard = false) => {
    if (!item) return null;
    const hasCat = isMeaningfulPopValue(item.cat);
    const hasMod = isMeaningfulPopValue(item.model);
    const hasSpec = isMeaningfulPopValue(item.specs);
    if (!hasCat && !hasMod && !hasSpec && !thumbnailMode) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {(hasCat || hasMod || thumbnailMode) && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px', flexWrap: 'wrap' }}>
            {(hasCat || thumbnailMode) && (
              <span
                data-pop-sector="model"
                style={secStyle('model', {
                  fontSize: '15px',
                  fontWeight: 900,
                  color: darkCard ? '#F8FAFC' : inkColor,
                  wordBreak: 'keep-all',
                  textWrap: 'balance' as any,
                })}
              >
                {item.cat || (thumbnailMode ? '주력 인기 가전' : '')}
              </span>
            )}
            {hasMod && (
              <code
                data-pop-sector="model"
                style={secStyle('model', {
                  fontFamily: numberFontFamily,
                  fontSize: '13.5px',
                  fontWeight: 900,
                  color: darkCard ? '#FDE68A' : subFocalCol,
                  overflowWrap: 'anywhere',
                })}
              >
                {item.model}
              </code>
            )}
          </div>
        )}
        {hasSpec && (
          <div
            data-pop-sector="body"
            style={secStyle('body', {
              fontSize: '12px',
              fontWeight: 700,
              color: darkCard ? 'rgba(248,250,252,0.75)' : subColor,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {item.specs}
          </div>
        )}
      </div>
    );
  };

  const renderGeneralPriceStack = (opts?: { darkCard?: boolean; large?: boolean }) => {
    const darkCard = Boolean(opts?.darkCard);
    const numCol = darkCard ? '#FFFFFF' : genFocalCol;
    const lblCol = darkCard ? 'rgba(255,255,255,0.84)' : inkColor;
    const px = opts?.large ? Math.round(genPricePx * 1.08) : genPricePx;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(hyb.generalPriceLabel) && (
            <span
              {...makeEdProps('hybrid', 'generalPriceLabel')}
              style={secStyle('priceLabel', {
                fontSize: '15.5px',
                fontWeight: 900,
                color: lblCol,
                wordBreak: 'keep-all',
              })}
            >
              {hyb.generalPriceLabel}
            </span>
          )}
          {isMeaningfulPopValue(genBaseStr) && (
            <s
              style={{
                fontFamily: numberFontFamily,
                fontSize: '15.5px',
                fontWeight: 800,
                color: darkCard ? 'rgba(255,255,255,0.58)' : '#64748B',
                whiteSpace: 'nowrap',
              }}
            >
              기준가 {genBaseStr}만원
            </s>
          )}
        </div>

        {isMeaningfulPopValue(rawGenFinalStr) && (
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px', color: numCol }}>
            <span
              data-pop-role="hero-price"
              data-pop-sized="1"
              {...makeEdProps('hybrid', 'generalFinalTotalMan')}
              style={secStyle('finalPrice', {
                fontFamily: numberFontFamily,
                fontSize: `${px}px`,
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.05em',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              })}
            >
              {rawGenFinalStr}
            </span>
            {!genHasUnitInStr && (
              <span style={{ fontSize: isWide ? '24px' : '27px', fontWeight: 900, color: lblCol }}>
                만원
              </span>
            )}
          </div>
        )}

        {isMeaningfulPopValue(hyb.generalSaveOverride) && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <span
              {...makeEdProps('hybrid', 'generalSaveOverride')}
              style={secStyle('benefit', {
                display: 'inline-block',
                padding: '3px 10px',
                borderRadius: '7px',
                background: darkCard ? 'rgba(255,255,255,0.16)' : theme.surfaceTint,
                color: darkCard ? '#FFE600' : genFocalCol,
                fontSize: '12px',
                fontWeight: 900,
              })}
            >
              {hyb.generalSaveOverride}
            </span>
          </div>
        )}

        {isMeaningfulPopValue(hyb.generalBenefitLine) && (
          <div
            {...makeEdProps('hybrid', 'generalBenefitLine')}
            style={secStyle('benefit', {
              fontSize: '11.5px',
              fontWeight: 700,
              color: darkCard ? 'rgba(255,255,255,0.78)' : subColor,
              lineHeight: 1.3,
              wordBreak: 'keep-all',
              marginTop: '2px',
            })}
          >
            {hyb.generalBenefitLine}
          </div>
        )}
      </div>
    );
  };

  const renderSubPriceStack = (opts?: { darkCard?: boolean; large?: boolean }) => {
    const darkCard = Boolean(opts?.darkCard);
    const numCol = darkCard ? '#FFE600' : subFocalCol;
    const lblCol = darkCard ? '#FFFFFF' : inkColor;
    const px = opts?.large ? Math.round(subPricePx * 1.06) : subPricePx;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          {isMeaningfulPopValue(hyb.subPriceLabel) && (
            <span
              {...makeEdProps('hybrid', 'subPriceLabel')}
              style={secStyle('priceLabel', {
                fontSize: '15.5px',
                fontWeight: 900,
                color: lblCol,
                wordBreak: 'keep-all',
              })}
            >
              {hyb.subPriceLabel}
            </span>
          )}
          {isMeaningfulPopValue(subBaseNumStr) && (
            <s
              style={{
                fontFamily: numberFontFamily,
                fontSize: '14.5px',
                fontWeight: 800,
                color: darkCard ? 'rgba(255,255,255,0.62)' : '#64748B',
                whiteSpace: 'nowrap',
              }}
            >
              기본 월 {subBaseNumStr}원
            </s>
          )}
        </div>

        {hasSubHero && isMeaningfulPopValue(subFinalNumStr) && (
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px', color: numCol }}>
            <span style={{ fontSize: isWide ? '23px' : '26px', fontWeight: 900, color: lblCol }}>
              월
            </span>
            <span
              data-pop-role="hero-price"
              data-pop-sized="1"
              style={secStyle('finalPrice', {
                fontFamily: numberFontFamily,
                fontSize: `${px}px`,
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.05em',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              })}
            >
              {subFinalNumStr}
            </span>
            <span style={{ fontSize: isWide ? '22px' : '25px', fontWeight: 900, color: lblCol }}>
              원
            </span>
          </div>
        )}

        {isMeaningfulPopValue(hyb.subBenefitLine) && (
          <div
            {...makeEdProps('hybrid', 'subBenefitLine')}
            style={secStyle('benefit', {
              fontSize: '11.5px',
              fontWeight: 700,
              color: darkCard ? 'rgba(255,255,255,0.82)' : subColor,
              lineHeight: 1.3,
              wordBreak: 'keep-all',
              marginTop: '2px',
            })}
          >
            {hyb.subBenefitLine}
          </div>
        )}
      </div>
    );
  };

  const renderCombinedSummaryStrip = (darkStrip = false) => {
    const hasComb = isMeaningfulPopValue(hyb.combinedSummaryNote);
    const hasCond = isMeaningfulPopValue(hyb.condNote);
    if (!hasComb && !hasCond) return null;
    return (
      <div
        style={{
          flexShrink: 0,
          padding: '10px 18px',
          borderRadius: '14px',
          background: darkStrip ? 'rgba(255,255,255,0.10)' : theme.surfaceTint,
          border: `1.5px solid ${darkStrip ? 'rgba(255,255,255,0.18)' : lineColor}`,
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
        }}
      >
        {hasComb && (
          <div
            {...makeEdProps('hybrid', 'combinedSummaryNote')}
            style={secStyle('benefit', {
              fontSize: '13.5px',
              fontWeight: 900,
              color: darkStrip ? '#FFE600' : genFocalCol,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {hyb.combinedSummaryNote}
          </div>
        )}
        {hasCond && (
          <div
            {...makeEdProps('hybrid', 'condNote')}
            style={secStyle('footer', {
              fontSize: '11.5px',
              fontWeight: 700,
              color: darkStrip ? 'rgba(255,255,255,0.78)' : subColor,
              wordBreak: 'keep-all',
              textWrap: 'balance' as any,
            })}
          >
            {hyb.condNote}
          </div>
        )}
      </div>
    );
  };

  const bridgeBadgeLabel = mode === 'single_vs_sub' ? 'VS' : '+';

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 B] 다크 아틀리에 라운지 쇼케이스 (하이엔드 다크 스튜디오 + 골드 듀얼 데크)
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const darkCanvas = isDark ? theme.bg : '#0F141F';
    const cardDarkFill = 'rgba(255,255,255,0.065)';
    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: `radial-gradient(circle at 75% 22%, ${mixHexColors(theme.accent, '#1E293B', 0.65)} 0%, ${darkCanvas} 62%)`,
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
            gap: isWide ? '12px' : '14px',
            overflow: 'hidden',
          }}
        >
          {renderTopTitleBlock(true, false)}

          {mode === 'single_vs_sub' ? (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: isWide ? 'grid' : 'flex',
                flexDirection: 'column',
                gridTemplateColumns: isWide ? '44% 56%' : undefined,
                gap: '14px',
              }}
            >
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  borderRadius: '22px',
                  background: cardDarkFill,
                  border: '1.5px solid rgba(255,255,255,0.14)',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                }}
              >
                {renderSingleItemTag(primaryHeroItem, true)}
                <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {renderProductVisual(primaryHeroItem, isWide ? 240 : 300, true)}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isWide ? '1fr' : '1fr 1fr', gap: '12px', alignContent: 'stretch' }}>
                <div
                  style={{
                    borderRadius: '20px',
                    background: 'rgba(255,255,255,0.09)',
                    border: `2px solid rgba(255,255,255,0.24)`,
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                    <span
                      {...makeEdProps('hybrid', 'generalZoneTitle')}
                      style={secStyle('kicker', {
                        alignSelf: 'flex-start',
                        padding: '3px 11px',
                        borderRadius: '6px',
                        background: '#FFFFFF',
                        color: '#0F172A',
                        fontSize: '12.5px',
                        fontWeight: 900,
                      })}
                    >
                      {hyb.generalZoneTitle}
                    </span>
                  )}
                  {renderGeneralPriceStack({ darkCard: true })}
                </div>

                <div
                  style={{
                    borderRadius: '20px',
                    background: `linear-gradient(135deg, ${mixHexColors(subAnchorBg, '#0F172A', 0.35)} 0%, ${mixHexColors(subAnchorBg, '#000000', 0.55)} 100%)`,
                    border: `2px solid ${theme.gold}`,
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  {isMeaningfulPopValue(hyb.subZoneTitle) && (
                    <span
                      {...makeEdProps('hybrid', 'subZoneTitle')}
                      style={secStyle('kicker', {
                        alignSelf: 'flex-start',
                        padding: '3px 11px',
                        borderRadius: '6px',
                        background: theme.gold,
                        color: '#0F172A',
                        fontSize: '12.5px',
                        fontWeight: 900,
                      })}
                    >
                      {hyb.subZoneTitle}
                    </span>
                  )}
                  {renderSubPriceStack({ darkCard: true })}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '14px',
                position: 'relative',
              }}
            >
              <div
                style={{
                  borderRadius: '22px',
                  background: cardDarkFill,
                  border: '1.5px solid rgba(255,255,255,0.18)',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  minHeight: 0,
                  overflow: 'hidden',
                }}
              >
                {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'generalZoneTitle')}
                    style={secStyle('kicker', {
                      alignSelf: 'flex-start',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: '13px',
                      fontWeight: 900,
                    })}
                  >
                    {hyb.generalZoneTitle}
                  </span>
                )}
                {mode === 'single_plus_single' ? (
                  <>
                    {renderSingleItemTag(primaryGenItem, true)}
                    <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {renderProductVisual(primaryGenItem, isWide ? 185 : 270, true)}
                    </div>
                  </>
                ) : (
                  renderMultiGroupGallery(genItems, isWide ? 115 : 165, false, true)
                )}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: '10px' }}>
                  {renderGeneralPriceStack({ darkCard: true })}
                </div>
              </div>

              <div
                style={{
                  borderRadius: '22px',
                  background: `linear-gradient(160deg, rgba(230,0,18,0.18) 0%, rgba(255,255,255,0.06) 100%)`,
                  border: `2px solid ${theme.gold}`,
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  minHeight: 0,
                  overflow: 'hidden',
                }}
              >
                {isMeaningfulPopValue(hyb.subZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'subZoneTitle')}
                    style={secStyle('kicker', {
                      alignSelf: 'flex-start',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      background: theme.gold,
                      color: '#0F172A',
                      fontSize: '13px',
                      fontWeight: 900,
                    })}
                  >
                    {hyb.subZoneTitle}
                  </span>
                )}
                {mode === 'single_plus_single' ? (
                  <>
                    {renderSingleItemTag(primarySubItem, true)}
                    <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {renderProductVisual(primarySubItem, isWide ? 185 : 270, true)}
                    </div>
                  </>
                ) : (
                  renderMultiGroupGallery(subItems, isWide ? 115 : 165, true, true)
                )}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.18)', paddingTop: '10px' }}>
                  {renderSubPriceStack({ darkCard: true })}
                </div>
              </div>
            </div>
          )}

          {renderCombinedSummaryStrip(true)}
        </div>
        {renderFooter('상담 문의', true)}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 C] 아키텍처 비교 매트릭스 보드 (스위스 그리드 테이블 + 항목 대조)
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        <header
          style={{
            background: genAnchorBg,
            color: '#FFFFFF',
            padding: isWide ? '15px 44px' : '19px 44px',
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
                  borderLeft: '1.5px solid rgba(255,255,255,0.4)',
                }}
              >
                {spec.store.branchName}
              </span>
            )}
          </div>
          {isMeaningfulPopValue(hyb.kicker) && (
            <span
              {...makeEdProps('hybrid', 'kicker')}
              style={secStyle('kicker', {
                padding: '4px 14px',
                borderRadius: '99px',
                background: theme.gold,
                color: '#0F172A',
                fontSize: '13px',
                fontWeight: 900,
              })}
            >
              {hyb.kicker}
            </span>
          )}
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 44px' : '20px 44px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            overflow: 'hidden',
          }}
        >
          <div>
            {(isMeaningfulPopValue(hyb.headline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('hybrid', 'headline')}
                style={secStyle('headline', {
                  fontSize: `${headPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: '-0.044em',
                  color: titleColor,
                  wordBreak: 'keep-all',
                  textWrap: 'balance' as any,
                })}
              >
                {hyb.headline || (thumbnailMode ? '일반구매 · 가전구독 플랜 매트릭스' : '')}
              </h1>
            )}
            {isMeaningfulPopValue(hyb.subLead) && (
              <p
                {...makeEdProps('hybrid', 'subLead')}
                style={secStyle('subhead', {
                  marginTop: '6px',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  color: subColor,
                  wordBreak: 'keep-all',
                  textWrap: 'balance' as any,
                })}
              >
                {hyb.subLead}
              </p>
            )}
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              borderRadius: '20px',
              border: `2.5px solid ${genAnchorBg}`,
              background: surfaceBg,
              overflow: 'hidden',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
            }}
          >
            {/* 좌열: 일반구매 */}
            <div
              style={{
                borderRight: `2px solid ${lineColor}`,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  background: genAnchorBg,
                  color: '#FFFFFF',
                  padding: '11px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                  <span {...makeEdProps('hybrid', 'generalZoneTitle')} style={{ fontSize: '16px', fontWeight: 900 }}>
                    {hyb.generalZoneTitle}
                  </span>
                )}
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  padding: '14px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                {mode === 'set_plus_set' ? (
                  renderMultiGroupGallery(genItems, isWide ? 110 : 165, false, isDarkHexColor(surfaceBg))
                ) : (
                  <>
                    {renderSingleItemTag(primaryGenItem, isDarkHexColor(surfaceBg))}
                    <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {renderProductVisual(primaryGenItem, isWide ? 165 : 265, isDarkHexColor(surfaceBg))}
                    </div>
                  </>
                )}
                <div style={{ borderTop: `1.5px dashed ${lineColor}`, paddingTop: '10px' }}>
                  {renderGeneralPriceStack()}
                </div>
              </div>
            </div>

            {/* 우열: 구독구매 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden',
                background: mixHexColors(surfaceBg, theme.surfaceTint, 0.45),
              }}
            >
              <div
                style={{
                  background: subAnchorBg,
                  color: '#FFFFFF',
                  padding: '11px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {isMeaningfulPopValue(hyb.subZoneTitle) && (
                  <span {...makeEdProps('hybrid', 'subZoneTitle')} style={{ fontSize: '16px', fontWeight: 900 }}>
                    {hyb.subZoneTitle}
                  </span>
                )}
                {hasSubHero && (
                  <span
                    style={{
                      padding: '2px 9px',
                      borderRadius: '99px',
                      background: 'rgba(255,255,255,0.22)',
                      fontSize: '12px',
                      fontWeight: 900,
                    }}
                  >
                    {hyb.subPeriod}개월 약정
                  </span>
                )}
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  padding: '14px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                {mode === 'set_plus_set' ? (
                  renderMultiGroupGallery(subItems, isWide ? 110 : 165, true, isDarkHexColor(surfaceBg))
                ) : (
                  <>
                    {renderSingleItemTag(primarySubItem, isDarkHexColor(surfaceBg))}
                    <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {renderProductVisual(primarySubItem, isWide ? 165 : 265, isDarkHexColor(surfaceBg))}
                    </div>
                  </>
                )}
                <div style={{ borderTop: `1.5px dashed ${lineColor}`, paddingTop: '10px' }}>
                  {renderSubPriceStack()}
                </div>
              </div>
            </div>
          </div>

          {renderCombinedSummaryStrip(false)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 D] 시그니처 절취선 트윈 바우처 티켓 (절취 노치 + 인보이스 영수증 감성)
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead(isMeaningfulPopValue(hyb.kicker) ? 'DUAL PURCHASE VOUCHER' : '')}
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
          {renderTopTitleBlock(isDark, false)}

          {/* 상단 비주얼 쇼룸 바 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              borderRadius: '22px',
              background: surfaceBg,
              border: `1.5px solid ${lineColor}`,
              padding: '14px 18px',
              display: 'grid',
              gridTemplateColumns: mode === 'single_vs_sub' ? '1fr' : '1fr 1fr',
              gap: '14px',
              overflow: 'hidden',
            }}
          >
            {mode === 'single_vs_sub' ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '18px', minHeight: 0 }}>
                <div style={{ flex: '0 0 42%' }}>{renderSingleItemTag(primaryHeroItem, isDarkHexColor(surfaceBg))}</div>
                <div style={{ flex: 1, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {renderProductVisual(primaryHeroItem, isWide ? 185 : 310, isDarkHexColor(surfaceBg))}
                </div>
              </div>
            ) : mode === 'single_plus_single' ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: `1.5px dashed ${lineColor}`, paddingRight: '12px' }}>
                  {renderSingleItemTag(primaryGenItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primaryGenItem, isWide ? 150 : 250, isDarkHexColor(surfaceBg))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, paddingLeft: '4px' }}>
                  {renderSingleItemTag(primarySubItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primarySubItem, isWide ? 150 : 250, isDarkHexColor(surfaceBg))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: `1.5px dashed ${lineColor}`, paddingRight: '12px' }}>
                  {renderMultiGroupGallery(genItems, isWide ? 85 : 135, false, isDarkHexColor(surfaceBg))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                  {renderMultiGroupGallery(subItems, isWide ? 85 : 135, true, isDarkHexColor(surfaceBg))}
                </div>
              </>
            )}
          </div>

          {/* 하단 절취선 트윈 바우처 티켓 */}
          <div
            style={{
              position: 'relative',
              borderRadius: '20px',
              border: `2.5px solid ${genAnchorBg}`,
              background: surfaceBg,
              padding: isWide ? '14px 24px' : '18px 24px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '22px',
              flexShrink: 0,
            }}
          >
            {renderTicketNotches(genAnchorBg)}
            <div style={{ borderRight: `2px dashed ${lineColor}`, paddingRight: '18px' }}>
              {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                <div
                  {...makeEdProps('hybrid', 'generalZoneTitle')}
                  style={{
                    display: 'inline-block',
                    padding: '2px 10px',
                    borderRadius: '6px',
                    background: genAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                    marginBottom: '6px',
                  }}
                >
                  {hyb.generalZoneTitle}
                </div>
              )}
              {renderGeneralPriceStack()}
            </div>
            <div>
              {isMeaningfulPopValue(hyb.subZoneTitle) && (
                <div
                  {...makeEdProps('hybrid', 'subZoneTitle')}
                  style={{
                    display: 'inline-block',
                    padding: '2px 10px',
                    borderRadius: '6px',
                    background: subAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 900,
                    marginBottom: '6px',
                  }}
                >
                  {hyb.subZoneTitle}
                </div>
              )}
              {renderSubPriceStack()}
            </div>
          </div>

          {renderCombinedSummaryStrip(false)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 E] 원거리 빅넘버 임팩트 포스터 (5m 밖에서도 한눈에 꽂히는 대형 숫자 대결)
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'E') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        <div
          style={{
            height: '8px',
            background: `linear-gradient(90deg, ${genAnchorBg} 0%, ${genAnchorBg} 50%, ${subAnchorBg} 50%, ${subAnchorBg} 100%)`,
            flexShrink: 0,
          }}
        />
        {renderMasthead(isMeaningfulPopValue(hyb.kicker) ? 'SMART CHOICE · BUY OR SUBSCRIBE' : '')}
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
          {renderTopTitleBlock(isDark, false)}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: isWide ? 'grid' : 'flex',
              flexDirection: 'column',
              gridTemplateColumns: isWide ? '46% 54%' : undefined,
              gap: '14px',
            }}
          >
            {/* 제품 쇼룸 영역 */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                borderRadius: '22px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                padding: '14px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
              }}
            >
              {mode === 'single_vs_sub' ? (
                <>
                  {renderSingleItemTag(primaryHeroItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primaryHeroItem, isWide ? 240 : 280, isDarkHexColor(surfaceBg))}
                  </div>
                </>
              ) : (
                <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                    {mode === 'single_plus_single' ? (
                      <>
                        {renderSingleItemTag(primaryGenItem, isDarkHexColor(surfaceBg))}
                        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {renderProductVisual(primaryGenItem, isWide ? 190 : 210, isDarkHexColor(surfaceBg))}
                        </div>
                      </>
                    ) : (
                      renderMultiGroupGallery(genItems, isWide ? 95 : 110, false, isDarkHexColor(surfaceBg))
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, borderLeft: `1.5px dashed ${lineColor}`, paddingLeft: '12px' }}>
                    {mode === 'single_plus_single' ? (
                      <>
                        {renderSingleItemTag(primarySubItem, isDarkHexColor(surfaceBg))}
                        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {renderProductVisual(primarySubItem, isWide ? 190 : 210, isDarkHexColor(surfaceBg))}
                        </div>
                      </>
                    ) : (
                      renderMultiGroupGallery(subItems, isWide ? 95 : 110, true, isDarkHexColor(surfaceBg))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 상하 고대비 풀컬러 가격 볼트 2단 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'center' }}>
              <div
                style={{
                  borderRadius: '20px',
                  background: genAnchorBg,
                  color: '#FFFFFF',
                  padding: isWide ? '16px 22px' : '18px 24px',
                }}
              >
                {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                  <div
                    {...makeEdProps('hybrid', 'generalZoneTitle')}
                    style={{
                      display: 'inline-block',
                      padding: '3px 11px',
                      borderRadius: '99px',
                      background: 'rgba(255,255,255,0.18)',
                      fontSize: '12.5px',
                      fontWeight: 900,
                      marginBottom: '6px',
                    }}
                  >
                    {hyb.generalZoneTitle}
                  </div>
                )}
                {renderGeneralPriceStack({ darkCard: true, large: true })}
              </div>

              <div
                style={{
                  borderRadius: '20px',
                  background: subAnchorBg,
                  color: '#FFFFFF',
                  padding: isWide ? '16px 22px' : '18px 24px',
                }}
              >
                {isMeaningfulPopValue(hyb.subZoneTitle) && (
                  <div
                    {...makeEdProps('hybrid', 'subZoneTitle')}
                    style={{
                      display: 'inline-block',
                      padding: '3px 11px',
                      borderRadius: '99px',
                      background: 'rgba(0,0,0,0.22)',
                      fontSize: '12.5px',
                      fontWeight: 900,
                      marginBottom: '6px',
                    }}
                  >
                    {hyb.subZoneTitle}
                  </div>
                )}
                {renderSubPriceStack({ darkCard: true, large: true })}
              </div>
            </div>
          </div>

          {renderCombinedSummaryStrip(false)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 F] 미니멀 갤러리 디프티크(Diptych) 큐레이션 (여백과 얇은 헤어라인의 백화점 화보)
     ═════════════════════════════════════════════════════════════════════════ */
  if (variant === 'F') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead(isMeaningfulPopValue(hyb.kicker) ? 'CURATED ATELIER EDITION' : '', { noBorder: true })}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '6px 48px 14px' : '10px 48px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            overflow: 'hidden',
          }}
        >
          {renderTopTitleBlock(isDark, true)}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '18px',
            }}
          >
            {/* 좌측 프레임 */}
            <div
              style={{
                borderRadius: '24px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'generalZoneTitle')}
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 900,
                      color: genAnchorBg,
                      letterSpacing: '0.02em',
                      borderBottom: `2.5px solid ${genAnchorBg}`,
                      paddingBottom: '3px',
                    }}
                  >
                    {hyb.generalZoneTitle}
                  </span>
                )}
              </div>

              {mode === 'set_plus_set' ? (
                renderMultiGroupGallery(genItems, isWide ? 110 : 175, false, isDarkHexColor(surfaceBg))
              ) : (
                <>
                  {renderSingleItemTag(primaryGenItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primaryGenItem, isWide ? 175 : 285, isDarkHexColor(surfaceBg))}
                  </div>
                </>
              )}

              <div style={{ borderTop: `1px solid ${lineColor}`, paddingTop: '10px' }}>
                {renderGeneralPriceStack()}
              </div>
            </div>

            {/* 우측 프레임 */}
            <div
              style={{
                borderRadius: '24px',
                background: surfaceBg,
                border: `2px solid ${subAnchorBg}`,
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                {isMeaningfulPopValue(hyb.subZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'subZoneTitle')}
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 900,
                      color: subFocalCol,
                      letterSpacing: '0.02em',
                      borderBottom: `2.5px solid ${subAnchorBg}`,
                      paddingBottom: '3px',
                    }}
                  >
                    {hyb.subZoneTitle}
                  </span>
                )}
              </div>

              {mode === 'set_plus_set' ? (
                renderMultiGroupGallery(subItems, isWide ? 110 : 175, true, isDarkHexColor(surfaceBg))
              ) : (
                <>
                  {renderSingleItemTag(primarySubItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primarySubItem, isWide ? 175 : 285, isDarkHexColor(surfaceBg))}
                  </div>
                </>
              )}

              <div style={{ borderTop: `1px solid ${lineColor}`, paddingTop: '10px' }}>
                {renderSubPriceStack()}
              </div>
            </div>
          </div>

          {renderCombinedSummaryStrip(false)}
        </div>
        {renderFooter()}
      </article>
    );
  }

  /* ═════════════════════════════════════════════════════════════════════════
     [시안 A · 기본 대표] 에디토리얼 50:50 듀얼 스플릿 쇼카드 (백화점 표준 좌·우 비교/결합)
     ═════════════════════════════════════════════════════════════════════════ */
  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {ornamentLayer}
      {renderMasthead(isMeaningfulPopValue(hyb.kicker) ? 'BUY & SUBSCRIBE CURATION' : '')}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '10px 44px 14px' : '16px 44px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '13px',
          overflow: 'hidden',
        }}
      >
        {renderTopTitleBlock(isDark, false)}

        {mode === 'single_vs_sub' ? (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '13px' }}>
            {/* 공유 히어로 제품 무대 */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                borderRadius: '22px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                padding: '14px 22px',
                display: 'flex',
                flexDirection: isWide ? 'row' : 'column',
                alignItems: isWide ? 'center' : 'stretch',
                justifyContent: 'space-between',
                gap: '12px',
                overflow: 'hidden',
              }}
            >
              <div style={isWide ? { flex: '0 0 38%' } : undefined}>
                {renderSingleItemTag(primaryHeroItem, isDarkHexColor(surfaceBg))}
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {renderProductVisual(primaryHeroItem, isWide ? 200 : 320, isDarkHexColor(surfaceBg))}
              </div>
            </div>

            {/* 좌우 50:50 일반구매 vs 가전구독 대조 데크 */}
            <div
              style={{
                position: 'relative',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  borderRadius: '20px',
                  background: surfaceBg,
                  border: `2.5px solid ${genAnchorBg}`,
                  padding: '16px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'generalZoneTitle')}
                    style={secStyle('kicker', {
                      alignSelf: 'flex-start',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      background: genAnchorBg,
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 900,
                    })}
                  >
                    {hyb.generalZoneTitle}
                  </span>
                )}
                {renderGeneralPriceStack()}
              </div>

              <div
                style={{
                  borderRadius: '20px',
                  background: surfaceBg,
                  border: `2.5px solid ${subAnchorBg}`,
                  padding: '16px 20px 16px 26px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                {isMeaningfulPopValue(hyb.subZoneTitle) && (
                  <span
                    {...makeEdProps('hybrid', 'subZoneTitle')}
                    style={secStyle('kicker', {
                      alignSelf: 'flex-start',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      background: subAnchorBg,
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 900,
                    })}
                  >
                    {hyb.subZoneTitle}
                  </span>
                )}
                {renderSubPriceStack()}
              </div>

              {/* 중앙 VS 메달리온 */}
              {(isMeaningfulPopValue(rawGenFinalStr) || hasSubHero) && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: genAnchorBg,
                  color: '#FFE600',
                  border: `3px solid ${theme.bg}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: numberFontFamily,
                  fontSize: '13px',
                  fontWeight: 900,
                  boxShadow: '0 6px 14px rgba(0,0,0,0.18)',
                }}
              >
                {bridgeBadgeLabel}
              </div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              position: 'relative',
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
            }}
          >
            {/* 좌측 일반구매 카드 */}
            <div
              style={{
                borderRadius: '22px',
                background: surfaceBg,
                border: `2.5px solid ${genAnchorBg}`,
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {isMeaningfulPopValue(hyb.generalZoneTitle) && (
                <span
                  {...makeEdProps('hybrid', 'generalZoneTitle')}
                  style={secStyle('kicker', {
                    alignSelf: 'flex-start',
                    padding: '4px 12px',
                    borderRadius: '8px',
                    background: genAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 900,
                  })}
                >
                  {hyb.generalZoneTitle}
                </span>
              )}

              {mode === 'single_plus_single' ? (
                <>
                  {renderSingleItemTag(primaryGenItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primaryGenItem, isWide ? 180 : 285, isDarkHexColor(surfaceBg))}
                  </div>
                </>
              ) : (
                renderMultiGroupGallery(genItems, isWide ? 110 : 170, false, isDarkHexColor(surfaceBg))
              )}

              <div style={{ borderTop: `1.5px dashed ${lineColor}`, paddingTop: '10px' }}>
                {renderGeneralPriceStack()}
              </div>
            </div>

            {/* 우측 구독구매 카드 */}
            <div
              style={{
                borderRadius: '22px',
                background: surfaceBg,
                border: `2.5px solid ${subAnchorBg}`,
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              {isMeaningfulPopValue(hyb.subZoneTitle) && (
                <span
                  {...makeEdProps('hybrid', 'subZoneTitle')}
                  style={secStyle('kicker', {
                    alignSelf: 'flex-start',
                    padding: '4px 12px',
                    borderRadius: '8px',
                    background: subAnchorBg,
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 900,
                  })}
                >
                  {hyb.subZoneTitle}
                </span>
              )}

              {mode === 'single_plus_single' ? (
                <>
                  {renderSingleItemTag(primarySubItem, isDarkHexColor(surfaceBg))}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {renderProductVisual(primarySubItem, isWide ? 180 : 285, isDarkHexColor(surfaceBg))}
                  </div>
                </>
              ) : (
                renderMultiGroupGallery(subItems, isWide ? 110 : 170, true, isDarkHexColor(surfaceBg))
              )}

              <div style={{ borderTop: `1.5px dashed ${lineColor}`, paddingTop: '10px' }}>
                {renderSubPriceStack()}
              </div>
            </div>

            {/* 중앙 + 결합 메달리온 */}
            {(isMeaningfulPopValue(rawGenFinalStr) || hasSubHero) && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '46%',
                transform: 'translate(-50%, -50%)',
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: subAnchorBg,
                color: '#FFFFFF',
                border: `3px solid ${theme.bg}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: numberFontFamily,
                fontSize: '21px',
                fontWeight: 900,
                boxShadow: '0 6px 16px rgba(0,0,0,0.20)',
              }}
            >
              +
            </div>
            )}
          </div>
        )}

        {renderCombinedSummaryStrip(false)}
      </div>
      {renderFooter()}
    </article>
  );
};

export default StorePopArtboardHybrid;
