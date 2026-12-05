import React from 'react';
import { calcHeadlineFontPx,
  calcHeroPriceFontPx,
  formatManwonDisplay, parseManwonNumber } from './storePopStudioConfig';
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
  const hasHeroNum = Boolean(heroRaw);

  const dispHeroNum = hasHeroNum
    ? formatManwonDisplay(heroRaw)
    : thumbnailMode
    ? '189'
    : interactive
    ? '000'
    : '';
  const dispListNum = dp.listPrice
    ? formatManwonDisplay(dp.listPrice)
    : thumbnailMode
    ? '259'
    : '';
  const dispMidNum = dp.displayPrice
    ? formatManwonDisplay(dp.displayPrice)
    : thumbnailMode
    ? '204'
    : '';
  const showPriceUnit = hasHeroNum || interactive || thumbnailMode;
  const hasModelInfo = Boolean(dp.brandCat || dp.modelCode || interactive || thumbnailMode);

  const discPct =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero && nList > 0
      ? Math.round(((nList - nHero) / nList) * 100)
      : thumbnailMode
      ? 27
      : 0;
  const diffAmt =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero
      ? Math.round((nList - nHero) * 10) / 10
      : thumbnailMode
      ? 70
      : 0;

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
     [시안 B] 자이언트 할인율 빅타이포 (무박스 · 초대형 타이포 · 거대 할인율 백그라운드)
     - 텍스트 박스 없이 거대한 할인율 숫자·극태 헤드라인·실선 오픈 가격으로 압도
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    return (
      <article
        className="store-pop-artboard"
        style={{ ...baseBoardStyle, background: '#FFFFFF', color: '#0F172A' }}
      >
        {/* 배경 자이언트 워터마크 타이포 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '24px',
            top: isWide ? '56px' : '78px',
            fontFamily: 'Inter, sans-serif',
            fontSize: isWide ? '180px' : '230px',
            fontWeight: 900,
            lineHeight: 0.8,
            letterSpacing: '-0.07em',
            color: theme.surfaceTint,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          {discPct > 0 ? `-${discPct}%` : 'SALE'}
        </div>

        {renderMasthead(`${theme.en} · DISPLAY BIG SALE`, { rightColor: theme.accent })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '20px 50px 16px' : '28px 50px 22px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '52% 48%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 38px' : undefined,
          }}
        >
          {/* 무박스 빅타이포 상단 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('display', 'badgeText')}
                style={{
                  fontSize: '18px',
                  fontWeight: 900,
                  color: theme.accent,
                  letterSpacing: '-0.01em',
                }}
              >
                ● {dp.badgeText}
              </span>
              <span style={{ color: '#CBD5E1', fontWeight: 900 }}>/</span>
              <span
                {...makeEdProps('display', 'conditionGrade')}
                style={{
                  fontSize: '17px',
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
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('display', 'headline')}
              style={{
                fontSize: `${calcHeadlineFontPx(dp.headline, isWide ? 54 : 68, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.02,
                letterSpacing: '-0.048em',
                color: '#0F172A',
                marginTop: '12px',
                wordBreak: 'keep-all',
              }}
            >
              {dp.headline}
            </h1>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '14px',
                  borderTop: '2px solid #0F172A',
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  {...makeEdProps('display', 'brandCat')}
                  style={{ fontSize: '19px', fontWeight: 800, color: dp.brandCat ? '#334155' : '#94A3B8' }}
                >
                  {dp.brandCat || (thumbnailMode ? '프리미엄 진열 정품' : interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('display', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '22px',
                    fontWeight: 900,
                    color: dp.modelCode ? theme.accent : '#94A3B8',
                  }}
                >
                  {dp.modelCode || (thumbnailMode ? 'DISPLAY-01' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}

            {trustArr.length > 0 && (
              <div
                style={{
                  marginTop: '10px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: '#475569',
                }}
              >
                {trustArr.map((tr, i) => (
                  <span key={i}>
                    <b style={{ color: theme.accent, marginRight: '4px' }}>✓</b>
                    {tr}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 오픈 오브제 무대 + 원형 할인율 스탬프 */}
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
                    margin: '14px 0',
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
              <img data-pop-role="product-img"
                src={dp.customImg}
                alt={dp.modelCode || '전시 제품'}
                style={{
                  maxHeight: isWide ? '390px' : '420px',
                  maxWidth: '530px',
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

            {(discPct > 0 || diffAmt > 0) && (
              <div
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '12px',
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
                <span style={{ fontSize: '12px', fontWeight: 900, opacity: 0.9 }}>출고가 대비</span>
                <b style={{ fontFamily: 'Inter, sans-serif', fontSize: '34px', fontWeight: 900, lineHeight: 1.0 }}>
                  {discPct > 0 ? `-${discPct}%` : `-${diffAmt}만`}
                </b>
                <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#FFE600', marginTop: '2px' }}>
                  즉시 인하
                </span>
              </div>
            )}
          </div>

          {/* 무박스 실선 오픈 프라이스 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              paddingTop: '16px',
              borderTop: '4px solid #0F172A',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ fontSize: '18.5px', fontWeight: 900, color: theme.primary }}>
                {dp.showExtraCard ? '진열할인 + 제휴혜택 최종가' : '전시 현품 특별할인가'}
              </div>
              {dispListNum && (
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#64748B', marginTop: '4px' }}>
                  출고가 <s>{dispListNum}만원</s>
                  {dp.showExtraCard && dispMidNum ? ` → 진열가 ${dispMidNum}만원` : ''}
                </div>
              )}
              {dp.benefit && (
                <div
                  {...makeEdProps('display', 'benefit')}
                  style={{ fontSize: '14.5px', fontWeight: 700, color: '#475569', marginTop: '4px' }}
                >
                  {dp.benefit}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: theme.accent, flexShrink: 0 }}>
              <span
                data-pop-role="hero-price"
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: hasHeroNum || thumbnailMode ? `${calcHeroPriceFontPx(dispHeroNum, isWide ? 90 : 114, 36)}px` : '50px',
                  whiteSpace: 'nowrap',
                  fontWeight: 900,
                  lineHeight: 0.85,
                  letterSpacing: '-0.055em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasHeroNum || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {dispHeroNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: '35px', fontWeight: 900, color: '#0F172A' }}>만원</span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('전시상품 문의', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 딥 백드롭 쇼케이스 (포스터 전체 진한 시즌 컬러 뒷배경 + 화이트 프라이스 시트)
     - 진열 상품이 새 프리미엄 오브제처럼 빛나도록 전체 다크 시즌 뒷배경 + 핀조명 연출
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: `linear-gradient(160deg, ${theme.primary} 0%, #090D16 58%, ${theme.primary} 100%)`,
          color: '#F8FAFC',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: '42%',
            width: '560px',
            height: '560px',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.accent} 0%, rgba(0,0,0,0) 68%)`,
            opacity: 0.24,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {renderMasthead(`${theme.en} · SHOWCASE DISPLAY`, {
          darkBg: true,
          rightColor: '#FDE68A',
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 48px' : '24px 48px 22px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '50% 50%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 36px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
                  <span
                    {...makeEdProps('display', 'badgeText')}
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 900,
                      padding: '6px 16px',
                      borderRadius: '99px',
                    }}
                  >
                    {dp.badgeText}
                  </span>
                  <span
                    {...makeEdProps('display', 'conditionGrade')}
                    style={{
                      border: '1.5px solid rgba(253,230,138,0.55)',
                      color: '#FDE68A',
                      fontSize: '14.5px',
                      fontWeight: 900,
                      padding: '5px 14px',
                      borderRadius: '99px',
                    }}
                  >
                    {dp.conditionGrade}
                  </span>
                </div>

                <h1
              data-pop-role="headline"
                  {...makeEdProps('display', 'headline')}
                  style={{
                    fontSize: `${calcHeadlineFontPx(dp.headline, isWide ? 44 : 54, 26)}px`,
                    fontWeight: 900,
                    lineHeight: 1.06,
                    letterSpacing: '-0.044em',
                    color: '#FFFFFF',
                    wordBreak: 'keep-all',
                  }}
                >
                  {dp.headline}
                </h1>
              </div>

              {!isWide && (
                <SignatureEditorialSeal
                  color="#FDE68A"
                  sub="DISPLAY VERIFIED"
                  badgeText={discPct > 0 ? `-${discPct}%` : 'S-GRADE'}
                />
              )}
            </div>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 18px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '18px', fontWeight: 800, color: '#E2E8F0' }}>
                  {dp.brandCat || (thumbnailMode ? '프리미엄 전시 정품' : interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('display', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '20px', fontWeight: 900, color: '#FDE68A' }}
                >
                  {dp.modelCode || (thumbnailMode ? 'SHOWCASE-01' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}

            {trustArr.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                {trustArr.map((tr, i) => (
                  <span
                    key={i}
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: '99px',
                      padding: '5px 13px',
                      fontSize: '13.5px',
                      fontWeight: 800,
                      color: '#F1F5F9',
                    }}
                  >
                    ✓ {tr}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 핀조명 갤러리 스테이지 */}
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
                    margin: '14px 0',
                  }
            }
          >
            <div
              style={{
                position: 'absolute',
                width: isWide ? '380px' : '440px',
                height: isWide ? '380px' : '440px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0) 68%)',
              }}
            />
            {dp.customImg ? (
              <img data-pop-role="product-img"
                src={dp.customImg}
                alt={dp.modelCode || '전시 제품'}
                style={{
                  maxHeight: isWide ? '385px' : '415px',
                  maxWidth: '530px',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 24px 38px rgba(0,0,0,0.62))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark
                accentColor={theme.accent}
              />
            )}
          </div>

          {/* 고대비 화이트 갤러리 프라이스 시트 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '20px',
              borderTop: `7px solid ${theme.gold}`,
              padding: isWide ? '18px 26px' : '22px 30px',
              boxShadow: '0 22px 44px rgba(0,0,0,0.42)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '10px',
                borderBottom: '1.5px dashed #CBD5E1',
              }}
            >
              <span style={{ fontSize: '19px', fontWeight: 900, color: theme.primary }}>
                {dp.showExtraCard ? '진열할인 + 제휴혜택 최종가' : '쇼룸 전시정품 스페셜가'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {dispListNum && (
                  <span style={{ fontSize: '17.5px', fontWeight: 700, color: '#64748B', textDecoration: 'line-through' }}>
                    출고가 {dispListNum}만원
                  </span>
                )}
                {diffAmt > 0 && (
                  <span
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 900,
                      padding: '4px 12px',
                      borderRadius: '6px',
                    }}
                  >
                    -{diffAmt}만원 인하
                  </span>
                )}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                marginTop: '12px',
                gap: '12px',
              }}
            >
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#475569' }}>
                {dp.showExtraCard && dispMidNum ? (
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#1E293B', marginBottom: '2px' }}>
                    기본 진열특가 {dispMidNum}만원
                  </div>
                ) : null}
                <span {...makeEdProps('display', 'benefit')}>{dp.benefit}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: theme.accent, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasHeroNum || thumbnailMode ? `${calcHeroPriceFontPx(dispHeroNum, isWide ? 80 : 98, 36)}px` : '46px',
                  whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.9,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasHeroNum || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                  }}
                >
                  {dispHeroNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A' }}>만원</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('전시 쇼케이스 문의', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 리테일 프라이스 슬래시 (레퍼런스 감성 · 3단 계단식 가격 비교 쇼카드)
     - himart-display-print 스타일을 세계적 리테일 그리드로 승화 (출고가→진열가→최종가)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    return (
      <article
        className="store-pop-artboard"
        style={{ ...baseBoardStyle, background: '#F8FAFC', color: '#0F172A' }}
      >
        <header
          style={{
            background: theme.accent,
            color: '#FFFFFF',
            padding: isWide ? '18px 46px' : '22px 46px',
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
                fontSize: '18.5px',
                fontWeight: 900,
                paddingLeft: '12px',
                borderLeft: '2px solid rgba(255,255,255,0.45)',
              }}
            >
              {spec.store.branchName}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              {...makeEdProps('display', 'conditionGrade')}
              style={{
                background: 'rgba(0,0,0,0.22)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 800,
                padding: '6px 13px',
                borderRadius: '99px',
              }}
            >
              {dp.conditionGrade}
            </span>
            <span
              {...makeEdProps('display', 'badgeText')}
              style={{
                background: '#FFE600',
                color: '#0F172A',
                fontSize: '15px',
                fontWeight: 900,
                padding: '6px 15px',
                borderRadius: '99px',
              }}
            >
              {dp.badgeText}
            </span>
          </div>
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 44px' : '22px 42px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {/* 상단 타이틀 + 모델 코드 바 */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '18px',
              border: `2px solid ${theme.primary}`,
              padding: isWide ? '14px 24px' : '20px 26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h1
              data-pop-role="headline"
                {...makeEdProps('display', 'headline')}
                style={{
                  fontSize: `${calcHeadlineFontPx(dp.headline, isWide ? 36 : 44, 26)}px`,
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.04em',
                }}
              >
                {dp.headline}
              </h1>
              {specArr.length > 0 && (
                <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#64748B', marginTop: '4px' }}>
                  {specArr.join(' · ')}
                </div>
              )}
            </div>

            {hasModelInfo && (
              <div
                style={{
                  background: theme.surfaceTint,
                  borderRadius: '12px',
                  padding: '10px 18px',
                  textAlign: 'right',
                }}
              >
                <div {...makeEdProps('display', 'brandCat')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#475569' }}>
                  {dp.brandCat || (thumbnailMode ? '진열 현품 모델' : interactive ? '브랜드 · 품목' : '')}
                </div>
                <code
                  {...makeEdProps('display', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '20px', fontWeight: 900, color: theme.primary }}
                >
                  {dp.modelCode || (thumbnailMode ? 'DISPLAY-D' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 중단 좌측 안심보증 체크 + 우측 제품 실사 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: trustArr.length > 0 ? '38% 62%' : '1fr',
              gap: '14px',
            }}
          >
            {trustArr.length > 0 && (
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: '18px',
                  border: '1.5px solid #CBD5E1',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '12px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 900, color: theme.accent, letterSpacing: '0.06em' }}>
                  DISPLAY CHECK · 검수 내역
                </div>
                {trustArr.map((tr, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 800, color: '#1E293B' }}>
                    <span
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        background: theme.primary,
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 900,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </span>
                    <span style={{ lineHeight: 1.3 }}>{tr}</span>
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '18px',
                border: '1.5px solid #CBD5E1',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px',
                overflow: 'hidden',
              }}
            >
              {dp.customImg ? (
                <img data-pop-role="product-img"
                  src={dp.customImg}
                  alt={dp.modelCode || '전시 제품'}
                  style={{
                    maxHeight: isWide ? '240px' : '340px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 18px 26px rgba(15,23,42,0.20))',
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

          {/* 하단 3단 계단식 가격 슬래시 보드 */}
          <div
            style={{
              borderRadius: '18px',
              overflow: 'hidden',
              border: `2.5px solid ${theme.primary}`,
              background: '#FFFFFF',
            }}
          >
            {/* 1단 + 2단 비교 바 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                background: '#F1F5F9',
                borderBottom: '1.5px solid #CBD5E1',
              }}
            >
              <div
                style={{
                  padding: '10px 22px',
                  borderRight: '1.5px solid #CBD5E1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#64748B' }}>정상 출고가</span>
                <s
                  {...makeEdProps('display', 'listPrice')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '20px', fontWeight: 800, color: '#64748B' }}
                >
                  {dispListNum ? `${dispListNum}만원` : interactive ? '입력' : '-'}
                </s>
              </div>
              <div
                style={{
                  padding: '10px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '14.5px', fontWeight: 900, color: theme.primary }}>
                  {dp.showExtraCard ? '기본 진열할인가' : '출고가 대비 인하'}
                </span>
                <b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '20px', fontWeight: 900, color: theme.accent }}>
                  {dp.showExtraCard && dispMidNum
                    ? `${dispMidNum}만원`
                    : diffAmt > 0
                    ? `-${diffAmt}만원 (${discPct}%↓)`
                    : '진열 특별할인'}
                </b>
              </div>
            </div>

            {/* 3단 최종 혜택가 히어로 행 */}
            <div
              style={{
                padding: isWide ? '14px 26px' : '18px 28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '23px', fontWeight: 900, color: theme.primary }}>
                    {dp.showExtraCard ? '제휴혜택 최종 진열특가' : '전시 현품 최종할인가'}
                  </span>
                  {discPct > 0 && (
                    <span
                      style={{
                        background: theme.accent,
                        color: '#FFFFFF',
                        fontSize: '14.5px',
                        fontWeight: 900,
                        padding: '4px 11px',
                        borderRadius: '6px',
                      }}
                    >
                      -{discPct}% OFF
                    </span>
                  )}
                </div>
                {dp.benefit && (
                  <div
                    {...makeEdProps('display', 'benefit')}
                    style={{ fontSize: '14px', fontWeight: 700, color: '#64748B', marginTop: '4px' }}
                  >
                    {dp.benefit}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: theme.accent, flexShrink: 0 }}>
                <span
                  data-pop-role="hero-price"
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasHeroNum || thumbnailMode ? `${calcHeroPriceFontPx(dispHeroNum, isWide ? 78 : 96, 36)}px` : '46px',
                  whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.88,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasHeroNum || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                  }}
                >
                  {dispHeroNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A' }}>만원</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('전시특가 상담', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 메가 클리어런스 보드 (기존 유지 · 사선 스트라이프 + 다크 골드 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  return (
    <article
      className="store-pop-artboard"
      style={{ ...baseBoardStyle, background: '#F8F9FB', color: '#111827' }}
    >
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
          background: '#111318',
          color: '#FFFFFF',
          padding: isWide ? '18px 48px' : '22px 48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <HimartOfficialCiSvg white heightPx={26} />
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
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '13px',
              fontWeight: 900,
              letterSpacing: '0.12em',
              color: '#FFE600',
            }}
          >
            DISPLAY CLEARANCE
          </span>
          <span
            {...makeEdProps('display', 'badgeText')}
            style={{
              background: '#FFE600',
              color: '#111318',
              fontSize: '15.5px',
              fontWeight: 900,
              padding: '6px 14px',
              borderRadius: '6px',
            }}
          >
            {dp.badgeText}
          </span>
        </div>
      </header>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '18px 48px' : '28px 48px 20px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '48% 52%' : undefined,
          alignItems: 'center',
        }}
      >
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <span
              {...makeEdProps('display', 'conditionGrade')}
              style={{
                background: theme.primary,
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 900,
                padding: '5px 14px',
                borderRadius: '6px',
              }}
            >
              {dp.conditionGrade}
            </span>
            {discPct > 0 && (
              <span
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '16.5px',
                  fontWeight: 900,
                  padding: '5px 14px',
                  borderRadius: '6px',
                }}
              >
                출고가 대비 -{discPct}% OFF
              </span>
            )}
          </div>

          <h1
              data-pop-role="headline"
            {...makeEdProps('display', 'headline')}
            style={{
              fontSize: `${calcHeadlineFontPx(dp.headline, isWide ? 46 : 56, 26)}px`,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.042em',
              color: '#111827',
            }}
          >
            {dp.headline}
          </h1>

          {hasModelInfo && (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('display', 'brandCat')}
                style={{ fontSize: '19px', fontWeight: 800, color: dp.brandCat ? '#4B5563' : '#9CA3AF' }}
              >
                {dp.brandCat || (thumbnailMode ? '프리미엄 진열 정품' : interactive ? '브랜드 · 품목명' : '')}
              </span>
              <code
                {...makeEdProps('display', 'modelCode')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '22px',
                  fontWeight: 900,
                  color: dp.modelCode ? theme.accent : '#9CA3AF',
                }}
              >
                {dp.modelCode || (thumbnailMode ? 'CLEARANCE-01' : interactive ? '모델코드' : '')}
              </code>
            </div>
          )}

          {trustArr.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
              {trustArr.map((tr, i) => (
                <span
                  key={i}
                  style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #D1D5DB',
                    borderRadius: '8px',
                    padding: '6px 13px',
                    fontSize: '14px',
                    fontWeight: 800,
                    color: '#1F2937',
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
            margin: '14px 0',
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
            <img data-pop-role="product-img"
              src={dp.customImg}
              alt={dp.modelCode || '전시 제품'}
              style={{
                maxHeight: isWide ? '355px' : '410px',
                maxWidth: '540px',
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
              accentColor={theme.accent}
            />
          )}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 3,
          background: '#111318',
          color: '#FFFFFF',
          padding: isWide ? '18px 48px' : '24px 48px',
          borderTop: `4px solid ${theme.accent}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          {dispListNum && (
            <div style={{ fontSize: '19px', fontWeight: 700, color: 'rgba(255,255,255,0.72)' }}>
              정상출고가 <s>{dispListNum}만원</s>
              {dp.showExtraCard && dispMidNum ? ` → 진열특가 ${dispMidNum}만원` : ''}
            </div>
          )}
          {diffAmt > 0 && (
            <span
              style={{
                alignSelf: 'flex-start',
                background: theme.accent,
                color: '#FFFFFF',
                fontSize: '19px',
                fontWeight: 900,
                padding: '5px 15px',
                borderRadius: '6px',
              }}
            >
              총 {diffAmt}만원 즉시 세이브
            </span>
          )}
          <div {...makeEdProps('display', 'benefit')} style={{ fontSize: '14.5px', color: 'rgba(255,255,255,0.86)', fontWeight: 600 }}>
            {dp.benefit}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{ display: 'block', fontSize: '17.5px', fontWeight: 800, color: '#FFE600' }}>
            {dp.showExtraCard ? '제휴혜택 최종 진열특가' : '전시 현품 클리어런스가'}
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
            <span
              data-pop-role="hero-price"
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: hasHeroNum || thumbnailMode ? `${calcHeroPriceFontPx(dispHeroNum, isWide ? 86 : 106, 36)}px` : '50px',
                  whiteSpace: 'nowrap',
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.05em',
                fontVariantNumeric: 'tabular-nums',
                opacity: hasHeroNum || thumbnailMode ? 1 : interactive ? 0.35 : 0,
              }}
            >
              {dispHeroNum}
            </span>
            {showPriceUnit && (
              <span style={{ fontSize: '35px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
            )}
          </div>
        </div>
      </div>

      {renderFooter('전시재고 문의', true)}
    </article>
  );
};
