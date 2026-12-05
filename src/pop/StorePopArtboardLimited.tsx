import React from 'react';
import { calcHeadlineFontPx,
  calcHeroPriceFontPx,
  formatManwonDisplay, parseManwonNumber } from './storePopStudioConfig';
import {
  ArtboardSharedCtx,
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
  SignatureEditorialSeal,
  VoucherBarcodeSvg,
} from './StorePopVectorParts';

export const StorePopArtboardLimited: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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

  const variant = spec.limitedVariant || 'A';
  const s = spec.single;
  const nBase = parseManwonNumber(s.basePrice);
  const nFin = parseManwonNumber(s.finalPrice);
  const autoSave =
    s.saveOverride ||
    (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
      ? `-${Math.round((nBase - nFin) * 10) / 10}만원 파격특가`
      : '선착순 집중 혜택');

  const specList = String(s.specs || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3);
  const previewSpecs =
    specList.length > 0
      ? specList
      : thumbnailMode
      ? ['한정수량 즉시할인', '제휴카드 추가혜택']
      : [];

  const hasPriceText = Boolean(s.finalPrice);
  const dispFinalNum = hasPriceText
    ? formatManwonDisplay(s.finalPrice)
    : thumbnailMode
    ? '199'
    : interactive
    ? '000'
    : '';
  const dispBaseNum = s.basePrice
    ? formatManwonDisplay(s.basePrice)
    : thumbnailMode
    ? '259'
    : '';
  const showPriceUnit = hasPriceText || interactive || thumbnailMode;
  const hasModelInfo = Boolean(s.brandCat || s.modelCode || interactive || thumbnailMode);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 프라이빗 VIP 바우처 (기존 인기 유지 · 수직 스파인 + 바코드 타공)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const ticketBorder = isDark ? theme.gold : theme.primary;
    return (
      <article className="store-pop-artboard" style={{ ...baseBoardStyle, flexDirection: 'row' }}>
        <aside
          style={{
            width: isWide ? '66px' : '74px',
            background: `linear-gradient(180deg, ${theme.primary} 0%, #090B10 100%)`,
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '30px 0',
            borderRight: `4px solid ${theme.gold}`,
            flexShrink: 0,
            zIndex: 4,
          }}
        >
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '13px',
              fontWeight: 900,
              color: theme.gold,
              letterSpacing: '0.12em',
            }}
          >
            VIP·{String(theme.m).padStart(2, '0')}
          </span>
          <div
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              fontFamily: 'Inter, sans-serif',
              fontSize: '14.5px',
              fontWeight: 900,
              letterSpacing: '0.26em',
              color: 'rgba(255,255,255,0.88)',
              whiteSpace: 'nowrap',
            }}
          >
            PRIVATE ALLOCATION · SPECIAL VOUCHER
          </div>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: theme.gold }} />
        </aside>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          {ornamentLayer}
          <header
            style={{
              position: 'relative',
              zIndex: 3,
              padding: isWide ? '20px 42px 14px' : '26px 42px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1.5px solid ${lineColor}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <HimartOfficialCiSvg white={isDark} heightPx={25} />
              <span {...makeEdProps('store', 'branchName')} style={{ fontSize: '18px', fontWeight: 900 }}>
                {spec.store.branchName}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                {...makeEdProps('single', 'stockBadge')}
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  padding: '6px 14px',
                  borderRadius: '6px',
                }}
              >
                {s.stockBadge || '선착순 한정수량'}
              </span>
              <span
                {...makeEdProps('single', 'period')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 800, color: subColor }}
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
              padding: isWide ? '18px 42px' : '24px 42px 20px',
              display: isWide ? 'grid' : 'flex',
              flexDirection: 'column',
              gridTemplateColumns: isWide ? '50% 50%' : undefined,
              gridTemplateRows: isWide ? '1fr auto' : undefined,
              gap: isWide ? '14px 32px' : undefined,
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
                <div>
                  <div
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      fontFamily: 'Inter, Pretendard, sans-serif',
                      fontSize: '17px',
                      fontWeight: 900,
                      color: isDark ? theme.gold : theme.accent,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {s.kicker}
                  </div>
                  <h1
              data-pop-role="headline"
                    {...makeEdProps('single', 'headline')}
                    style={{
                      fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 44 : 52, 26)}px`,
                      fontWeight: 900,
                      lineHeight: 1.06,
                      letterSpacing: '-0.044em',
                      marginTop: '6px',
                    }}
                  >
                    {s.headline}
                  </h1>
                </div>
                {spec.signature.editorialSeal && !isWide && (
                  <SignatureEditorialSeal
                    color={theme.accent}
                    sub="VIP VOUCHER"
                    badgeText={s.stockBadge || 'LIMITED'}
                  />
                )}
              </div>

              {hasModelInfo && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '10px 18px',
                    background: surfaceBg,
                    borderLeft: `5px solid ${theme.gold}`,
                    borderRadius: '0 10px 10px 0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                    display: 'inline-flex',
                    gap: '12px',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    {...makeEdProps('single', 'brandCat')}
                    style={{ fontSize: '17.5px', fontWeight: 800, color: s.brandCat ? subColor : '#9CA3AF' }}
                  >
                    {s.brandCat || (thumbnailMode ? '프리미엄 가전' : interactive ? '브랜드 · 품목명' : '')}
                  </span>
                  <code
                    {...makeEdProps('single', 'modelCode')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '19.5px',
                      fontWeight: 900,
                      color: s.modelCode ? inkColor : '#9CA3AF',
                    }}
                  >
                    {s.modelCode || (thumbnailMode ? 'VIP-LIMITED' : interactive ? '모델코드' : '')}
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
                      margin: '12px 0',
                    }
              }
            >
              <div
                style={{
                  position: 'absolute',
                  width: isWide ? '340px' : '390px',
                  height: isWide ? '340px' : '390px',
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
                }}
              />
              {s.customImg ? (
                <img data-pop-role="product-img"
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: isWide ? '390px' : '405px',
                    maxWidth: '90%',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 2,
                    filter: 'drop-shadow(0 22px 30px rgba(0,0,0,0.22))',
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

              {previewSpecs.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: '12px',
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                    zIndex: 3,
                  }}
                >
                  {previewSpecs.map((sp, i) => (
                    <span
                      key={i}
                      style={{
                        background: theme.primary,
                        color: '#FFFFFF',
                        fontSize: '14px',
                        fontWeight: 800,
                        padding: '6px 14px',
                        borderRadius: '6px',
                      }}
                    >
                      ✓ {sp}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{
                ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
                position: 'relative',
                background: surfaceBg,
                borderRadius: '16px',
                border: `2.5px solid ${ticketBorder}`,
                padding: isWide ? '16px 24px' : '20px 28px',
                boxShadow: '0 14px 32px rgba(0,0,0,0.08)',
              }}
            >
              {renderTicketNotches(ticketBorder)}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '12px',
                  borderBottom: `2px dashed ${lineColor}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      fontFamily: 'Inter, Pretendard, sans-serif',
                      fontSize: '17px',
                      fontWeight: 900,
                      letterSpacing: '0.04em',
                      color: theme.primary,
                    }}
                  >
                    VIP SPECIAL VOUCHER
                  </span>
                  <VoucherBarcodeSvg color={inkColor} />
                </div>
                <span
                  style={{
                    background: '#FFE600',
                    color: '#111827',
                    fontSize: '15.5px',
                    fontWeight: 900,
                    padding: '4px 12px',
                    borderRadius: '6px',
                  }}
                >
                  {autoSave}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  marginTop: '12px',
                  gap: '14px',
                }}
              >
                <div>
                  {dispBaseNum && (
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: subColor,
                        textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                      }}
                    >
                      기준가 {dispBaseNum}만원
                    </div>
                  )}
                  <div
                    {...makeEdProps('single', 'benefit')}
                    style={{ fontSize: '15px', fontWeight: 700, color: subColor, marginTop: '4px' }}
                  >
                    {s.benefit}
                  </div>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: '5px',
                    color: theme.accent,
                    flexShrink: 0,
                  }}
                >
                  <span
                    data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
                    style={{
                      fontFamily: 'Inter, sans-serif',
                      fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 76 : 94, 36)}px` : '46px',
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
                    <span style={{ fontSize: '32px', fontWeight: 900, color: inkColor }}>만원</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {renderFooter('VIP 전담 상담')}
        </div>
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 자이언트 임팩트 슬래시 (무박스 극태 빅타이포 + 대각선 슬래시 + 스탬프)
     - 사각 텍스트 박스를 완전히 없애고 72px 극태 타이틀과 사선 그래픽·118px 오픈 가격으로 주목도 폭발
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    return (
      <article className="store-pop-artboard" style={{ ...baseBoardStyle, background: '#FFFFFF', color: '#0F172A' }}>
        {/* 역동적인 사선 컬러 슬래시 배경 (박스 없이 공간 분할) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: isWide
              ? 'polygon(48% 0, 100% 0, 100% 100%, 34% 100%)'
              : 'polygon(0 38%, 100% 24%, 100% 66%, 0 80%)',
            background: theme.surfaceTint,
            zIndex: 0,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: isWide
              ? 'polygon(47% 0, 49.5% 0, 35.5% 100%, 33% 100%)'
              : 'polygon(0 36.8%, 100% 22.8%, 100% 24.4%, 0 38.4%)',
            background: theme.accent,
            zIndex: 0,
          }}
        />

        {renderMasthead(`${theme.en} · IMPACT DEAL`, { rightColor: theme.accent })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 50px' : '26px 50px 22px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '52% 48%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 36px' : undefined,
          }}
        >
          {/* 극태 빅타이포 영역 (박스 0개) */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '18px',
                  fontWeight: 900,
                  color: theme.accent,
                  letterSpacing: '0.04em',
                }}
              >
                ⚡ {s.kicker}
              </span>
              <span style={{ color: '#CBD5E1', fontWeight: 900 }}>|</span>
              <span
                {...makeEdProps('single', 'stockBadge')}
                style={{
                  fontSize: '18px',
                  fontWeight: 900,
                  color: theme.primary,
                  textDecoration: 'underline',
                  textDecorationColor: theme.accent,
                  textDecorationThickness: '3px',
                  textUnderlineOffset: '4px',
                }}
              >
                {s.stockBadge || '선착순 긴급물량'}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 54 : 72, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.0,
                letterSpacing: '-0.05em',
                color: '#0F172A',
                marginTop: '12px',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            {hasModelInfo && (
              <div
                style={{
                  marginTop: '14px',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  {...makeEdProps('single', 'brandCat')}
                  style={{ fontSize: '20px', fontWeight: 800, color: '#475569' }}
                >
                  {s.brandCat || (thumbnailMode ? '인기 주력 모델' : interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '23px',
                    fontWeight: 900,
                    color: theme.accent,
                  }}
                >
                  {s.modelCode || (thumbnailMode ? 'HOT-DEAL-01' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 사선 위 플로팅 실사 + 원형 임팩트 스탬프 */}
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
            {s.customImg ? (
              <img data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '390px' : '420px',
                  maxWidth: '530px',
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

            {/* 회전 원형 긴급 스탬프 */}
            <div
              style={{
                position: 'absolute',
                right: isWide ? '10px' : '16px',
                top: isWide ? '18px' : '10px',
                width: '124px',
                height: '124px',
                borderRadius: '50%',
                background: theme.accent,
                color: '#FFFFFF',
                border: '4px solid #FFE600',
                boxShadow: '0 14px 28px rgba(0,0,0,0.22)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '10px',
                transform: 'rotate(8deg)',
                zIndex: 3,
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 900, color: '#FFE600', letterSpacing: '0.06em' }}>
                SPECIAL
              </span>
              <b style={{ fontSize: '16.5px', fontWeight: 900, lineHeight: 1.15, marginTop: '3px', wordBreak: 'keep-all' }}>
                {autoSave}
              </b>
            </div>
          </div>

          {/* 무박스 초대형 오픈 프라이스 */}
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
              {previewSpecs.length > 0 && (
                <div style={{ fontSize: '15.5px', fontWeight: 800, color: theme.primary, marginBottom: '6px' }}>
                  {previewSpecs.join(' · ')}
                </div>
              )}
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#64748B' }}>
                {dispBaseNum && (
                  <>
                    기준가 <s>{dispBaseNum}만원</s> ·{' '}
                  </>
                )}
                <span {...makeEdProps('single', 'period')}>{s.period}</span>
              </div>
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
                  fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 92 : 118, 36)}px` : '50px',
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
                <span style={{ fontSize: '36px', fontWeight: 900, color: '#0F172A' }}>만원</span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('긴급특가 문의', false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 나이트 스포트라이트 다크 (포스터 전체 다크 뒷배경 + 핀조명 무대)
     - 어느 월을 선택하든 딥 옵시디언 배경 위에 해당 월의 포인트·골드 조명이 극적으로 발광
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: 'radial-gradient(circle at 50% 44%, #1C2333 0%, #0C0F17 72%, #07090E 100%)',
          color: '#F8FAFC',
        }}
      >
        <div
          style={{
            height: '6px',
            width: '100%',
            background: `linear-gradient(90deg, ${theme.accent} 0%, #FFE600 50%, ${theme.gold} 100%)`,
            flexShrink: 0,
          }}
        />

        {/* 상단 광원 */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: '38%',
            width: '560px',
            height: '560px',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.accent} 0%, rgba(0,0,0,0) 68%)`,
            opacity: 0.22,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {renderMasthead(`${theme.en} · NIGHT SPOTLIGHT`, {
          darkBg: true,
          rightColor: '#FFE600',
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 48px' : '26px 48px 22px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '48% 52%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 36px' : undefined,
            textAlign: isWide ? 'left' : 'center',
          }}
        >
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 1 } : {}),
              display: 'flex',
              flexDirection: 'column',
              alignItems: isWide ? 'flex-start' : 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                {...makeEdProps('single', 'stockBadge')}
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '15px',
                  fontWeight: 900,
                  padding: '6px 16px',
                  borderRadius: '99px',
                  boxShadow: `0 0 24px ${theme.aura}`,
                }}
              >
                {s.stockBadge || '매장 단독 한정수량'}
              </span>
              <span
                {...makeEdProps('single', 'kicker')}
                style={{
                  border: '1.5px solid rgba(255,230,0,0.55)',
                  color: '#FFE600',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  padding: '5px 14px',
                  borderRadius: '99px',
                  letterSpacing: '0.06em',
                }}
              >
                {s.kicker}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 46 : 58, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.045em',
                color: '#FFFFFF',
                marginTop: '14px',
                wordBreak: 'keep-all',
              }}
            >
              {s.headline}
            </h1>

            <div
              {...makeEdProps('single', 'lead')}
              style={{
                fontSize: '19px',
                fontWeight: 700,
                color: '#CBD5E1',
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
                  gap: '12px',
                  padding: '8px 20px',
                  borderRadius: '99px',
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '17.5px', fontWeight: 800, color: '#E2E8F0' }}>
                  {s.brandCat || (thumbnailMode ? '플래그십 가전' : interactive ? '브랜드 · 품목' : '')}
                </span>
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '19.5px', fontWeight: 900, color: '#FFE600' }}
                >
                  {s.modelCode || (thumbnailMode ? 'NIGHT-EDITION' : interactive ? '모델코드' : '')}
                </code>
              </div>
            )}
          </div>

          {/* 핀조명 스포트라이트 스테이지 */}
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
                width: isWide ? '360px' : '430px',
                height: isWide ? '360px' : '430px',
                borderRadius: '50%',
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(255,230,0,0.08) 45%, rgba(0,0,0,0) 70%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '6%',
                width: '72%',
                height: '34px',
                borderRadius: '50%',
                background:
                  'radial-gradient(ellipse at center, rgba(255,230,0,0.28) 0%, rgba(255,255,255,0) 72%)',
              }}
            />
            {s.customImg ? (
              <img data-pop-role="product-img"
                src={s.customImg}
                alt={s.modelCode || '제품 실사'}
                style={{
                  maxHeight: isWide ? '380px' : '420px',
                  maxWidth: '540px',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 24px 40px rgba(0,0,0,0.65))',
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

          {/* 글래스모피즘 다크 골드 가격 바 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              background: 'linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)',
              borderRadius: '20px',
              border: '1.5px solid rgba(255,230,0,0.42)',
              padding: isWide ? '18px 26px' : '22px 32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '18px',
              textAlign: 'left',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '16.5px',
                    fontWeight: 900,
                    padding: '5px 14px',
                    borderRadius: '6px',
                  }}
                >
                  {autoSave}
                </span>
                <span
                  {...makeEdProps('single', 'period')}
                  style={{ fontSize: '15px', fontWeight: 700, color: '#CBD5E1' }}
                >
                  {s.period}
                </span>
              </div>
              {dispBaseNum && (
                <div
                  style={{
                    fontSize: '18.5px',
                    fontWeight: 700,
                    color: '#94A3B8',
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    marginTop: '6px',
                  }}
                >
                  기준가 {dispBaseNum}만원
                </div>
              )}
              {s.benefit && (
                <div
                  {...makeEdProps('single', 'benefit')}
                  style={{ fontSize: '14.5px', fontWeight: 600, color: '#CBD5E1', marginTop: '4px' }}
                >
                  {s.benefit}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ display: 'block', fontSize: '16.5px', fontWeight: 800, color: '#FFE600' }}>
                스포트라이트 한정특가
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
                <span
                  data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 84 : 108, 36)}px` : '50px',
                  whiteSpace: 'nowrap',
                    fontWeight: 900,
                    lineHeight: 0.88,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.35 : 0,
                  }}
                >
                  {dispFinalNum}
                </span>
                {showPriceUnit && (
                  <span style={{ fontSize: '34px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderFooter('한정특가 문의', true)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 스포트라이트 도어버스터 (기존 인기 유지 · 헤일로 + 프라이스 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      <header
        style={{
          position: 'relative',
          zIndex: 3,
          background: `linear-gradient(90deg, ${theme.primary} 0%, #111827 100%)`,
          color: '#FFFFFF',
          padding: isWide ? '18px 48px' : '24px 48px 22px',
          borderBottom: `4px solid ${theme.accent}`,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            {...makeEdProps('single', 'stockBadge')}
            style={{
              background: theme.accent,
              color: '#FFFFFF',
              fontSize: '16px',
              fontWeight: 900,
              padding: '6px 14px',
              borderRadius: '6px',
            }}
          >
            {s.stockBadge}
          </span>
          <span
            {...makeEdProps('single', 'kicker')}
            style={{
              background: '#FFE600',
              color: '#111827',
              fontSize: '16.5px',
              fontWeight: 900,
              padding: '6px 16px',
              borderRadius: '6px',
            }}
          >
            {s.kicker}
          </span>
        </div>
      </header>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '18px 48px' : '28px 48px 22px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '48% 52%' : undefined,
          alignItems: 'center',
          textAlign: isWide ? 'left' : 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: isWide ? 'flex-start' : 'center', width: '100%' }}>
          <div
            {...makeEdProps('single', 'lead')}
            style={{
              fontSize: '22px',
              fontWeight: 900,
              color: isDark ? '#FFE600' : theme.accent,
              letterSpacing: '-0.02em',
            }}
          >
            {s.lead}
          </div>
          <h1
              data-pop-role="headline"
            {...makeEdProps('single', 'headline')}
            style={{
              fontSize: `${calcHeadlineFontPx(s.headline, isWide ? 50 : 62, 26)}px`,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: '-0.045em',
              marginTop: '8px',
              maxWidth: '740px',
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
                background: surfaceBg,
                border: `2px solid ${theme.primary}`,
                padding: '7px 22px',
                borderRadius: '99px',
                fontSize: '18px',
                fontWeight: 800,
                boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
              }}
            >
              <span {...makeEdProps('single', 'brandCat')} style={{ color: s.brandCat ? inkColor : '#9CA3AF' }}>
                {s.brandCat || (thumbnailMode ? '프리미엄 가전' : interactive ? '브랜드 · 품목' : '')}
              </span>
              <code
                {...makeEdProps('single', 'modelCode')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 900,
                  color: s.modelCode ? theme.accent : '#9CA3AF',
                }}
              >
                {s.modelCode || (thumbnailMode ? 'DOORBUSTER-01' : interactive ? '모델코드' : '')}
              </code>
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
            margin: '12px 0',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: isWide ? '370px' : '460px',
              height: isWide ? '370px' : '460px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.surfaceTint} 0%, ${theme.aura} 55%, rgba(255,255,255,0) 74%)`,
              border: `2px solid ${lineColor}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: isWide ? '290px' : '360px',
              height: isWide ? '290px' : '360px',
              borderRadius: '50%',
              border: `1.5px dashed ${theme.accent}`,
              opacity: 0.45,
            }}
          />

          {s.customImg ? (
            <img data-pop-role="product-img"
              src={s.customImg}
              alt={s.modelCode || '제품 실사'}
              style={{
                maxHeight: isWide ? '355px' : '430px',
                maxWidth: '560px',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 24px 34px rgba(0,0,0,0.26))',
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

          {previewSpecs.length > 0 && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                zIndex: 3,
                textAlign: 'left',
              }}
            >
              {previewSpecs.map((sp, i) => (
                <div
                  key={i}
                  style={{
                    background: surfaceBg,
                    borderLeft: `5px solid ${theme.accent}`,
                    borderRadius: '0 8px 8px 0',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
                    padding: '8px 16px',
                    fontSize: '15px',
                    fontWeight: 800,
                  }}
                >
                  {sp}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 3,
          background: `linear-gradient(90deg, ${theme.primary} 0%, #111827 100%)`,
          color: '#FFFFFF',
          padding: isWide ? '18px 48px' : '24px 48px',
          borderTop: '4px solid #FFE600',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <div style={{ fontSize: '18.5px', fontWeight: 700, color: 'rgba(255,255,255,0.78)', fontVariantNumeric: 'tabular-nums' }}>
            {dispBaseNum ? (
              <>
                기준가 <s>{dispBaseNum}만원</s> ·{' '}
              </>
            ) : null}
            행사기간: <span {...makeEdProps('single', 'period')}>{s.period}</span>
          </div>
          <span
            style={{
              alignSelf: 'flex-start',
              background: theme.accent,
              color: '#FFFFFF',
              fontSize: '18.5px',
              fontWeight: 900,
              padding: '5px 15px',
              borderRadius: '6px',
            }}
          >
            {autoSave}
          </span>
          <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '14.5px', fontWeight: 600, color: 'rgba(255,255,255,0.88)' }}>
            {s.benefit}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{ display: 'block', fontSize: '18px', fontWeight: 800, color: '#FFE600', marginBottom: '2px' }}>
            한정특가 최종혜택가
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', color: '#FFE600' }}>
            <span
              data-pop-role="hero-price"
                {...makeEdProps('single', 'finalPrice')}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: hasPriceText || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, isWide ? 88 : 108, 36)}px` : '52px',
                  whiteSpace: 'nowrap',
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.05em',
                fontVariantNumeric: 'tabular-nums',
                opacity: hasPriceText || thumbnailMode ? 1 : interactive ? 0.35 : 0,
              }}
            >
              {dispFinalNum}
            </span>
            {showPriceUnit && (
              <span style={{ fontSize: '36px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
            )}
          </div>
        </div>
      </div>

      {renderFooter('한정특가 문의', true)}
    </article>
  );
};
