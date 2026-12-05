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
  const nBase = parseManwonNumber(s.basePrice);
  const nFin = parseManwonNumber(s.finalPrice);
  const autoSave =
    s.saveOverride ||
    (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
      ? `-${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
      : thumbnailMode
      ? '-40만원 특별혜택'
      : '');

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 4);
  const previewSpecs =
    specList.length > 0
      ? specList
      : thumbnailMode
      ? ['에너지 소비효율 1등급', '스마트 AI 맞춤 제어', '무상 케어 혜택']
      : [];

  const hasPriceText = Boolean(s.finalPrice);
  const dispFinalNum = hasPriceText
    ? formatManwonDisplay(s.finalPrice)
    : thumbnailMode
    ? '249'
    : interactive
    ? '000'
    : '';
  const dispBaseNum = s.basePrice
    ? formatManwonDisplay(s.basePrice)
    : thumbnailMode
    ? '289'
    : '';
  const showPriceUnit = hasPriceText || interactive || thumbnailMode;
  const hasModelInfo = Boolean(s.brandCat || s.modelCode || interactive || thumbnailMode);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 스위스 빅타이포 (무박스 미니멀 포스터 · Boxless Oversized Type)
     - 텍스트 박스를 일절 쓰지 않고 여백·실선(Hairline)·초대형 서체·오픈 가격으로 압도
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead(`${theme.en} · SWISS EDITION`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '22px 52px 18px' : '32px 52px 26px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '54% 46%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '18px 40px' : undefined,
          }}
        >
          {/* 무박스 대형 타이포 헤더 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                marginBottom: isWide ? '10px' : '14px',
              }}
            >
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '16px',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  color: theme.accent,
                  textTransform: 'uppercase',
                }}
              >
                {s.kicker}
              </span>
              <span
                {...makeEdProps('single', 'period')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '15px',
                  fontWeight: 800,
                  color: subColor,
                  letterSpacing: '0.02em',
                }}
              >
                {s.period}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 52 : 66, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.048em',
                color: inkColor,
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: isWide ? '19px' : '22px',
                fontWeight: 700,
                color: subColor,
                marginTop: '12px',
                letterSpacing: '-0.02em',
              }}
            >
              {s.lead}
            </div>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '18px',
                  paddingTop: '14px',
                  borderTop: `2px solid ${inkColor}`,
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  {...makeEdProps('single', 'brandCat')}
                  style={{
                    fontSize: '19px',
                    fontWeight: 800,
                    color: s.brandCat ? inkColor : '#94A3B8',
                  }}
                >
                  {s.brandCat || (thumbnailMode ? '프리미엄 주력 가전' : interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '22px',
                    fontWeight: 900,
                    letterSpacing: '0.02em',
                    color: s.modelCode ? theme.primary : '#94A3B8',
                  }}
                >
                  {s.modelCode || (thumbnailMode ? 'SIGNATURE-01' : interactive ? '모델코드 입력' : '')}
                </code>
              </div>
            )}

            {previewSpecs.length > 0 && (
              <div
                style={{
                  marginTop: '10px',
                  fontSize: '15.5px',
                  fontWeight: 700,
                  color: subColor,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                {previewSpecs.map((sp, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span style={{ opacity: 0.35 }}>/</span>}
                    <span>{sp}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          {/* 무박스 플로팅 오브제 무대 */}
          <div
            style={
              isWide
                ? {
                    gridColumn: 2,
                    gridRow: '1 / 3',
                    height: '100%',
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
                background: `radial-gradient(circle, ${theme.surfaceTint} 0%, ${theme.aura} 48%, rgba(255,255,255,0) 72%)`,
              }}
            />
            {s.customImg ? (
              <div
                style={{
                  position: 'relative',
                  height: '90%',
                  maxHeight: '430px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  zIndex: 2,
                }}
              >
                <img data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: '100%',
                    maxWidth: isWide ? '470px' : '540px',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 2,
                    filter: 'drop-shadow(0 26px 34px rgba(15,23,42,0.22))',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: '-12px',
                    left: '10%',
                    right: '10%',
                    height: '24px',
                    background:
                      'radial-gradient(ellipse at center, rgba(15,23,42,0.32) 0%, rgba(15,23,42,0) 72%)',
                    zIndex: 1,
                  }}
                />
              </div>
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={isDark}
                accentColor={theme.accent}
              />
            )}
          </div>

          {/* 무박스 아키텍처 실선 오픈 가격 존 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              paddingTop: isWide ? '14px' : '18px',
              borderTop: `3.5px solid ${inkColor}`,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '18px',
                  fontWeight: 900,
                  color: theme.primary,
                  letterSpacing: '-0.02em',
                }}
              >
                매장 추천 최대혜택가
              </span>
              {dispBaseNum && (
                <span
                  style={{
                    fontSize: '19px',
                    fontWeight: 700,
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  기준가 {dispBaseNum}만원
                </span>
              )}
              {autoSave && (
                <span
                  style={{
                    alignSelf: 'flex-start',
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '15.5px',
                    fontWeight: 900,
                    padding: '4px 12px',
                    borderRadius: '4px',
                  }}
                >
                  {autoSave}
                </span>
              )}
              {s.benefit && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: subColor,
                    maxWidth: '340px',
                    lineHeight: 1.35,
                  }}
                >
                  {s.benefit}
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
                  fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 90 : 114, 36)}px` : '50px',
                  whiteSpace: 'nowrap',
                  fontWeight: 900,
                  lineHeight: 0.86,
                  letterSpacing: '-0.055em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {dispFinalNum}
              </span>
              {showPriceUnit && (
                <span style={{ fontSize: '34px', fontWeight: 900, color: inkColor }}>만원</span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('추천모델 상담', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 투톤 컬러블록 백드롭 (상단 54% 시즌 딥컬러 뒷배경 + 오버랩 무대)
     - 상단 진한 시즌 배경과 하단 화이트 지류 경계를 제품이 가로지르며 강렬한 입체감 형성
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    return (
      <article
        className="store-pop-artboard"
        style={{ ...baseBoardStyle, background: '#FFFFFF', color: '#111827' }}
      >
        {/* 상단(와이드는 좌측) 딥 컬러블록 뒷배경 */}
        <div
          aria-hidden="true"
          style={
            isWide
              ? {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: '54%',
                  background: `linear-gradient(155deg, ${theme.primary} 0%, #090D16 100%)`,
                  zIndex: 0,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: '55%',
                  background: `linear-gradient(165deg, ${theme.primary} 0%, #0B111E 100%)`,
                  zIndex: 0,
                }
          }
        >
          <div
            style={{
              position: 'absolute',
              right: '-60px',
              bottom: '-80px',
              width: '380px',
              height: '380px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.accent} 0%, rgba(0,0,0,0) 70%)`,
              opacity: 0.28,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '5px',
              background: `linear-gradient(90deg, ${theme.accent} 0%, ${theme.gold} 100%)`,
            }}
          />
        </div>

        {renderMasthead(theme.en, {
          darkBg: true,
          rightColor: isWide ? theme.primary : '#FDE68A',
          noBorder: true,
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 48px 18px' : '20px 48px 24px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '50% 50%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 40px' : undefined,
          }}
        >
          {/* 역상 화이트 빅타이포 영역 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 900,
                  padding: '6px 16px',
                  borderRadius: '99px',
                }}
              >
                {s.kicker}
              </span>
              <span
                {...makeEdProps('single', 'period')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '15px',
                  fontWeight: 800,
                  color: 'rgba(255,255,255,0.82)',
                }}
              >
                {s.period}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 46 : 58, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.06,
                letterSpacing: '-0.045em',
                color: '#FFFFFF',
                marginTop: '12px',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: isWide ? '18.5px' : '21px',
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
                  marginTop: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 18px',
                  borderRadius: '99px',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.26)',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <span
                  {...makeEdProps('single', 'brandCat')}
                  style={{ fontSize: '17.5px', fontWeight: 800, color: '#F8FAFC' }}
                >
                  {s.brandCat || (thumbnailMode ? '프리미엄 가전' : interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '19.5px',
                    fontWeight: 900,
                    color: '#FDE68A',
                  }}
                >
                  {s.modelCode || (thumbnailMode ? 'EDITION-B' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 경계선 오버랩 쇼윈도 제품 무대 */}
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
                    margin: '12px 0',
                  }
            }
          >
            <div
              style={{
                position: 'absolute',
                width: isWide ? '400px' : '460px',
                height: isWide ? '400px' : '380px',
                borderRadius: '32px',
                background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, ${theme.surfaceTint} 78%)`,
                boxShadow: '0 24px 48px rgba(15,23,42,0.16)',
                border: '2px solid #FFFFFF',
              }}
            />
            {s.customImg ? (
              <img data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '390px' : '420px',
                  maxWidth: '520px',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 24px 32px rgba(15,23,42,0.24))',
                }}
              />
            ) : (
              <EmptyProductStagePrompt
                interactive={interactive}
                thumbnailMode={thumbnailMode}
                dark={false}
                accentColor={theme.accent}
              />
            )}
          </div>

          {/* 하단 클린 화이트 가격 데크 */}
          <div
            style={{
              ...(isWide
                ? {
                    gridColumn: 1,
                    gridRow: 2,
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    padding: '18px 24px',
                    boxShadow: '0 16px 36px rgba(0,0,0,0.22)',
                  }
                : {
                    paddingTop: '10px',
                  }),
            }}
          >
            {previewSpecs.length > 0 && !isWide && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '14px',
                }}
              >
                {previewSpecs.map((sp, i) => (
                  <span
                    key={i}
                    style={{
                      background: theme.surfaceTint,
                      color: theme.primary,
                      fontSize: '14.5px',
                      fontWeight: 800,
                      padding: '6px 15px',
                      borderRadius: '99px',
                    }}
                  >
                    ✓ {sp}
                  </span>
                ))}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '16px',
                paddingTop: isWide ? 0 : '14px',
                borderTop: isWide ? 'none' : `2px solid #E2E8F0`,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '19px', fontWeight: 900, color: theme.primary }}>
                    특별 추천 혜택가
                  </span>
                  {autoSave && (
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
                      {autoSave}
                    </span>
                  )}
                </div>
                {dispBaseNum && (
                  <div
                    style={{
                      fontSize: '18px',
                      fontWeight: 700,
                      color: '#64748B',
                      textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                      marginTop: '4px',
                    }}
                  >
                    기준가 {dispBaseNum}만원
                  </div>
                )}
                {s.benefit && (
                  <div
                    {...makeEdProps('single', 'benefit')}
                    style={{ fontSize: '14.5px', fontWeight: 700, color: '#475569', marginTop: '4px' }}
                  >
                    {s.benefit}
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
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 80 : 104, 36)}px` : '48px',
                  whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.88,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: '32px', fontWeight: 900, color: '#111827' }}>만원</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('매장 추천 상담', isWide)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 리테일 스플릿 쇼카드 (실전 매대 고가독 분할형 · Display-Print 감성)
     - 굵은 포인트 상단 바 + 모델명 캡슐 + 번호형 스펙 + 2단 가격 비교 테이블
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: '#F8FAFC',
          color: '#0F172A',
        }}
      >
        {/* 상단 풀폭 리테일 포인트 바 */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              {...makeEdProps('single', 'kicker')}
              style={{
                background: '#FFFFFF',
                color: theme.accent,
                fontSize: '15.5px',
                fontWeight: 900,
                padding: '6px 16px',
                borderRadius: '99px',
              }}
            >
              {s.kicker}
            </span>
            <span
              {...makeEdProps('single', 'period')}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: '14.5px',
                fontWeight: 800,
                color: 'rgba(255,255,255,0.92)',
              }}
            >
              {s.period}
            </span>
          </div>
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 44px' : '24px 42px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: isWide ? '14px' : '16px',
          }}
        >
          {/* 상단 타이틀 · 모델 스플릿 헤더 카드 */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '18px',
              border: `2px solid ${theme.primary}`,
              padding: isWide ? '16px 26px' : '22px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: '260px' }}>
              <div
                {...makeEdProps('single', 'lead')}
                style={{ fontSize: '17.5px', fontWeight: 800, color: theme.accent }}
              >
                {s.lead}
              </div>
              <h1
              data-pop-role="headline"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 38 : 46, 26)}px`,
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.04em',
                  color: '#0F172A',
                  marginTop: '4px',
                }}
              >
                {s.headline}
              </h1>
            </div>

            {hasModelInfo && (
              <div
                style={{
                  background: theme.surfaceTint,
                  borderRadius: '14px',
                  padding: '12px 20px',
                  textAlign: 'right',
                  border: `1.5px solid rgba(15,23,42,0.1)`,
                }}
              >
                <div
                  {...makeEdProps('single', 'brandCat')}
                  style={{ fontSize: '15.5px', fontWeight: 800, color: '#475569' }}
                >
                  {s.brandCat || (thumbnailMode ? '주력 추천 모델' : interactive ? '브랜드 · 품목' : '')}
                </div>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '21px',
                    fontWeight: 900,
                    color: theme.primary,
                    marginTop: '2px',
                  }}
                >
                  {s.modelCode || (thumbnailMode ? 'BEST-MODEL' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 중단 좌측 스펙 체크리스트 + 우측 실사 무대 */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'grid',
              gridTemplateColumns: previewSpecs.length > 0 ? (isWide ? '38% 62%' : '42% 58%') : '1fr',
              gap: '16px',
              alignItems: 'stretch',
            }}
          >
            {previewSpecs.length > 0 && (
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: '18px',
                  border: '1.5px solid #CBD5E1',
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 900,
                    letterSpacing: '0.08em',
                    color: theme.accent,
                  }}
                >
                  KEY POINT · 핵심 특장점
                </div>
                {previewSpecs.map((sp, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      paddingBottom: idx < previewSpecs.length - 1 ? '10px' : 0,
                      borderBottom:
                        idx < previewSpecs.length - 1 ? '1px dashed #E2E8F0' : 'none',
                    }}
                  >
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        background: theme.primary,
                        color: '#FFFFFF',
                        fontFamily: 'Inter, sans-serif',
                        fontSize: '12px',
                        fontWeight: 900,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: '#1E293B', lineHeight: 1.3 }}>
                      {sp}
                    </span>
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
                padding: '16px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  width: '320px',
                  height: '320px',
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${theme.surfaceTint} 0%, rgba(255,255,255,0) 72%)`,
                }}
              />
              {s.customImg ? (
                <img data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '270px' : '370px',
                    maxWidth: '92%',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 2,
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

          {/* 하단 2단 구조형 가격 비교 카드 */}
          <div
            style={{
              borderRadius: '18px',
              overflow: 'hidden',
              border: `2.5px solid ${theme.primary}`,
              background: '#FFFFFF',
              boxShadow: '0 14px 30px rgba(15,23,42,0.08)',
            }}
          >
            <div
              style={{
                background: theme.primary,
                color: '#FFFFFF',
                padding: '10px 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '16.5px',
                fontWeight: 800,
              }}
            >
              <span>
                {dispBaseNum ? (
                  <>
                    정상/기준가 <s>{dispBaseNum}만원</s>
                  </>
                ) : (
                  '매장 특별 추천 혜택 안내'
                )}
              </span>
              {autoSave && (
                <span
                  style={{
                    background: '#FFE600',
                    color: '#0F172A',
                    fontSize: '15px',
                    fontWeight: 900,
                    padding: '3px 12px',
                    borderRadius: '6px',
                  }}
                >
                  {autoSave}
                </span>
              )}
            </div>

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
                <div style={{ fontSize: '22px', fontWeight: 900, color: theme.primary }}>
                  최종 최대혜택가
                </div>
                {s.benefit && (
                  <div
                    {...makeEdProps('single', 'benefit')}
                    style={{ fontSize: '14.5px', fontWeight: 700, color: '#64748B', marginTop: '4px' }}
                  >
                    {s.benefit}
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
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 78 : 96, 36)}px` : '46px',
                  whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.9,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A' }}>만원</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('상담 문의', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 매거진 아치 갤러리 (에디토리얼 곡선 아치 무대 + 타공 프라이스 티켓)
     ═══════════════════════════════════════════════════════════════════ */
  const ticketBorder = isDark ? theme.gold : theme.primary;

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      <div
        style={{
          height: '8px',
          width: '100%',
          background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.primary} 68%, ${theme.accent} 68%, ${theme.accent} 100%)`,
          flexShrink: 0,
        }}
      />
      {ornamentLayer}

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: '40px',
          top: isWide ? '54px' : '64px',
          fontFamily: 'Inter, sans-serif',
          fontSize: isWide ? '132px' : '164px',
          fontWeight: 900,
          lineHeight: 0.82,
          letterSpacing: '-0.06em',
          color: isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.045)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        {String(theme.m).padStart(2, '0')}
      </div>

      {renderMasthead(theme.en)}

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '20px 48px 18px' : '28px 48px 24px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '50% 50%' : undefined,
          gridTemplateRows: isWide ? '1fr auto' : undefined,
          gap: isWide ? '16px 38px' : undefined,
          alignItems: isWide ? 'center' : undefined,
        }}
      >
        <div style={isWide ? { gridColumn: 1, gridRow: 1, alignSelf: 'end' } : undefined}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  {...makeEdProps('single', 'kicker')}
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 900,
                    padding: '6px 16px',
                    borderRadius: '99px',
                  }}
                >
                  {s.kicker}
                </span>
                <span
                  {...makeEdProps('single', 'period')}
                  style={{
                    fontFamily: 'Inter, Pretendard, sans-serif',
                    fontSize: '15.5px',
                    fontWeight: 800,
                    color: isDark ? theme.gold : theme.primary,
                    padding: '4px 12px',
                    borderRadius: '99px',
                    background: isDark ? 'rgba(255,255,255,0.08)' : theme.surfaceTint,
                  }}
                >
                  {s.period}
                </span>
              </div>

              <div
                {...makeEdProps('single', 'lead')}
                style={{
                  fontSize: isWide ? '20px' : '22px',
                  fontWeight: 800,
                  color: isDark ? theme.gold : subColor,
                  letterSpacing: '-0.025em',
                }}
              >
                {s.lead}
              </div>

              <h1
              data-pop-role="headline"
                {...makeEdProps('single', 'headline')}
                style={{
                  fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 44 : 52, 26)}px`,
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.042em',
                  marginTop: '6px',
                  color: inkColor,
                }}
              >
                {s.headline}
              </h1>
            </div>

            {spec.signature.editorialSeal && !isWide && (
              <SignatureEditorialSeal
                color={isDark ? theme.gold : theme.primary}
                sub={theme.sealSub}
                badgeText={`${theme.m}월 특선`}
              />
            )}
          </div>

          {hasModelInfo && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                marginTop: '14px',
                padding: '8px 18px',
                borderRadius: '12px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                flexWrap: 'wrap',
              }}
            >
              <span
                {...makeEdProps('single', 'brandCat')}
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  color: s.brandCat ? subColor : '#9CA3AF',
                }}
              >
                {s.brandCat || (thumbnailMode ? '프리미엄 가전' : interactive ? '브랜드 · 품목명' : '')}
              </span>
              <code
                {...makeEdProps('single', 'modelCode')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '20px',
                  fontWeight: 900,
                  color: s.modelCode ? (isDark ? theme.gold : theme.primary) : '#9CA3AF',
                }}
              >
                {s.modelCode || (thumbnailMode ? 'GALLERY-04' : interactive ? '모델코드 입력' : '')}
              </code>
            </div>
          )}

          {previewSpecs.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              {previewSpecs.map((sp, i) => (
                <span
                  key={i}
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.07)' : theme.surfaceTint,
                    color: inkColor,
                    padding: '6px 14px',
                    fontSize: '14.5px',
                    fontWeight: 800,
                    borderRadius: '99px',
                  }}
                >
                  {sp}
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
                  height: '100%',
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
                  margin: '16px 0',
                }
          }
        >
          <div
            style={{
              position: 'absolute',
              width: isWide ? '440px' : '500px',
              height: isWide ? '92%' : '94%',
              borderRadius: '250px 250px 28px 28px',
              background: isDark
                ? `linear-gradient(180deg, ${theme.surfaceTint} 0%, rgba(255,255,255,0.02) 100%)`
                : `linear-gradient(180deg, ${theme.surfaceTint} 0%, #FFFFFF 92%)`,
              border: `1.5px solid ${lineColor}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: isWide ? '360px' : '400px',
              height: isWide ? '360px' : '400px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
            }}
          />
          {s.customImg ? (
            <img data-pop-role="product-img"
              src={s.customImg}
              alt={s.modelCode || '제품 실사'}
              style={{
                maxHeight: '420px',
                maxWidth: isWide ? '470px' : '530px',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 22px 30px rgba(0,0,0,0.20))',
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
            borderRadius: '18px',
            border: `2px solid ${ticketBorder}`,
            borderTop: `7px solid ${theme.accent}`,
            padding: isWide ? '18px 26px' : '22px 32px 20px',
            boxShadow: '0 16px 36px rgba(15,23,42,0.08)',
          }}
        >
          {renderTicketNotches(ticketBorder)}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '12px',
              borderBottom: `1.5px dashed ${lineColor}`,
            }}
          >
            <span style={{ fontSize: '20px', fontWeight: 900, color: theme.primary }}>
              이달의 최대혜택가
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {dispBaseNum && (
                <span
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                  }}
                >
                  기준가 {dispBaseNum}만원
                </span>
              )}
              {autoSave && (
                <span
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '15.5px',
                    fontWeight: 900,
                    padding: '5px 13px',
                    borderRadius: '8px',
                  }}
                >
                  {autoSave}
                </span>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '12px',
              color: theme.accent,
            }}
          >
            <span
              data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 82 : 98, 36)}px` : '46px',
                  whiteSpace: 'nowrap',
                fontWeight: 900,
                lineHeight: 0.92,
                letterSpacing: '-0.048em',
                fontVariantNumeric: 'tabular-nums',
                opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.28 : 0,
              }}
            >
              {dispFinalNum}
            </span>
            {showPriceUnit && (
              <span style={{ fontSize: '34px', fontWeight: 900, color: inkColor }}>만원</span>
            )}
          </div>

          {s.benefit && (
            <div
              {...makeEdProps('single', 'benefit')}
              style={{
                marginTop: '10px',
                fontSize: '15px',
                fontWeight: 700,
                color: subColor,
                textAlign: 'right',
              }}
            >
              {s.benefit}
            </div>
          )}
        </div>
      </div>

      {renderFooter()}
    </article>
  );
};
