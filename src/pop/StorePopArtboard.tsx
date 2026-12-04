import { StorePopArtboardPkgDisp } from './StorePopArtboardPkgDisp';
import React, { useRef } from 'react';
import {
  formatManwonDisplay,
  MONTHLY_THEMES_12,
  PackageStageItem,
  parseManwonNumber,
  StorePopSpec,
} from './storePopStudioConfig';

import {
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
  MonthlyMotifSvg,
  SignatureEditorialSeal,
  VoucherBarcodeSvg,
} from './StorePopVectorParts';

export interface StorePopArtboardProps {
  spec: StorePopSpec;
  forceWide?: boolean;
  interactive?: boolean;
  selectedPkgItemId?: string | null;
  onSelectPkgItem?: (id: string | null) => void;
  onUpdatePkgItemTransform?: (id: string, patch: Partial<PackageStageItem>) => void;
  onInlineEdit?: (section: 'store' | 'single' | 'display' | 'pkg', field: string, value: string) => void;
}

export const StorePopArtboard: React.FC<StorePopArtboardProps> = ({
  spec,
  forceWide,
  interactive = false,
  selectedPkgItemId = null,
  onSelectPkgItem,
  onUpdatePkgItemTransform,
  onInlineEdit,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'resize';
    id: string;
    startX: number;
    startY: number;
    origCx: number;
    origBy: number;
    origScale: number;
  } | null>(null);

  const theme = MONTHLY_THEMES_12.find((t) => t.m === spec.month) || MONTHLY_THEMES_12[11];
  const isWide = forceWide != null ? forceWide : spec.fmt === 'TV_16_9';
  const isDark = theme.dark;

  const boardW = isWide ? 1280 : 840;
  const boardH = isWide ? 720 : 1188;

  const surfaceBg = isDark ? '#1A1D27' : '#FFFFFF';
  const inkColor = isDark ? '#F8FAFC' : '#16181D';
  const subColor = isDark ? '#94A3B8' : '#525866';
  const lineColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,29,0.12)';
  const notchBg = theme.bg;

  const makeEdProps = (
    section: 'store' | 'single' | 'display' | 'pkg',
    field: string
  ): React.HTMLAttributes<HTMLElement> => {
    if (!interactive || !onInlineEdit) return {};
    return {
      contentEditable: true,
      suppressContentEditableWarning: true,
      spellCheck: false,
      onBlur: (e) => {
        onInlineEdit(section, field, (e.currentTarget.textContent || '').trim());
      },
      style: { cursor: 'text', borderRadius: '4px', outline: 'none' },
    };
  };

  const handleItemPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    item: PackageStageItem,
    mode: 'move' | 'resize'
  ) => {
    if (!interactive || !onUpdatePkgItemTransform) return;
    e.stopPropagation();
    onSelectPkgItem?.(item.id);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = {
      mode,
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origCx: item.cx,
      origBy: item.by,
      origScale: item.scale || 1,
    };
  };

  const handleItemPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragStateRef.current;
    if (!st || !stageRef.current || !onUpdatePkgItemTransform) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - st.startX) / rect.width;
    const dy = (e.clientY - st.startY) / rect.height;

    if (st.mode === 'move') {
      const nextCx = Math.max(0.08, Math.min(0.92, Number((st.origCx + dx).toFixed(4))));
      const nextBy = Math.max(0.28, Math.min(0.98, Number((st.origBy + dy).toFixed(4))));
      onUpdatePkgItemTransform(st.id, { cx: nextCx, by: nextBy });
    } else {
      const deltaScale = (dx + dy) * 1.6;
      const nextScale = Math.max(0.42, Math.min(2.35, Number((st.origScale + deltaScale).toFixed(3))));
      onUpdatePkgItemTransform(st.id, { scale: nextScale });
    }
  };

  const handleItemPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStateRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = null;
  };

  const renderMasthead = (rightEditionLabel: string, customRightColor?: string) => (
    <header
      style={{
        position: 'relative',
        zIndex: 3,
        padding: isWide ? '22px 48px 14px' : '28px 48px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: `1.5px solid ${lineColor}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <HimartOfficialCiSvg white={isDark} heightPx={26} />
        <span
          {...makeEdProps('store', 'branchName')}
          style={{
            fontSize: '18.5px',
            fontWeight: 900,
            paddingLeft: '14px',
            borderLeft: `2px solid ${lineColor}`,
            letterSpacing: '-0.02em',
            cursor: interactive ? 'text' : 'default',
          }}
        >
          {spec.store.branchName}
        </span>
      </div>
      <span
        style={{
          fontFamily: 'Inter, Pretendard, sans-serif',
          fontSize: '12.5px',
          fontWeight: 900,
          letterSpacing: '0.16em',
          color: customRightColor || (isDark ? theme.gold : theme.primary),
          textTransform: 'uppercase',
        }}
      >
        {rightEditionLabel}
      </span>
    </header>
  );

  const renderFooter = (rightPrefix = '상담 문의', darkOverride?: boolean) => {
    const useDark = darkOverride != null ? darkOverride : isDark;
    const fInk = useDark ? '#F8FAFC' : inkColor;
    const fSub = useDark ? 'rgba(255,255,255,0.72)' : subColor;
    const fLine = useDark ? 'rgba(255,255,255,0.14)' : lineColor;

    if (!spec.store.showFooter) {
      return (
        <footer
          style={{
            position: 'relative',
            zIndex: 3,
            padding: '13px 48px 18px',
            borderTop: `1px solid ${fLine}`,
            fontSize: '13px',
            color: fSub,
            fontWeight: 600,
          }}
        >
          ※ 카드·결제 조건 및 전월 실적에 따라 혜택 금액이 상이할 수 있으며, 행사 재고 소진 시 조기 마감될 수 있습니다.
        </footer>
      );
    }
    return (
      <footer
        style={{
          position: 'relative',
          zIndex: 3,
          padding: isWide ? '12px 48px 16px' : '16px 48px 22px',
          borderTop: `1.5px solid ${fLine}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '14px',
          fontWeight: 600,
          color: fSub,
          background: useDark ? 'rgba(0,0,0,0.32)' : 'rgba(255,255,255,0.52)',
        }}
      >
        <span>
          <b style={{ color: fInk, fontWeight: 800 }}>
            롯데하이마트 <span {...makeEdProps('store', 'branchName')}>{spec.store.branchName}</span>
          </b>{' '}
          · <span {...makeEdProps('store', 'addr')}>{spec.store.addr}</span>
        </span>
        <span>
          {rightPrefix}{' '}
          <b {...makeEdProps('store', 'tel')} style={{ color: fInk, fontWeight: 900 }}>
            {spec.store.tel}
          </b>
        </span>
      </footer>
    );
  };

  const renderTicketNotches = (borderColor: string, customCanvasBg?: string) => {
    if (!spec.signature.ticketNotch) return null;
    const bgFill = customCanvasBg || notchBg;
    return (
      <>
        <span
          style={{
            position: 'absolute',
            left: '-13px',
            top: '56px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: bgFill,
            borderRight: `2px solid ${borderColor}`,
          }}
        />
        <span
          style={{
            position: 'absolute',
            right: '-13px',
            top: '56px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: bgFill,
            borderLeft: `2px solid ${borderColor}`,
          }}
        />
      </>
    );
  };

  const baseBoardStyle: React.CSSProperties = {
    width: `${boardW}px`,
    height: `${boardH}px`,
    background: theme.bg,
    color: inkColor,
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Pretendard, -apple-system, BlinkMacSystemFont, sans-serif',
    wordBreak: 'keep-all',
    userSelect: 'none',
  };

  const ornamentLayer = (
    <div
      style={{
        position: 'absolute',
        right: 0,
        top: 0,
        width: isWide ? '480px' : '420px',
        height: isWide ? '480px' : '420px',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <MonthlyMotifSvg month={theme.m} primary={theme.primary} accent={theme.accent} gold={theme.gold} />
    </div>
  );

  /* [1] 월별 시즌 에디토리얼 룩북 POP */
  if (spec.tpl === 'monthly') {
    const s = spec.single;
    const nBase = parseManwonNumber(s.basePrice);
    const nFin = parseManwonNumber(s.finalPrice);
    const autoSave =
      s.saveOverride ||
      (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
        ? `-${Math.round((nBase - nFin) * 10) / 10}만원 특별혜택`
        : '');
    const specList = String(s.specs || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 4);
    const ticketBorder = isDark ? theme.gold : theme.primary;
    const hasModelRow = Boolean(s.brandCat || s.modelCode || interactive);
    const hasPriceText = Boolean(s.finalPrice);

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
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      background: theme.accent,
                      color: '#FFFFFF',
                      fontSize: '15px',
                      fontWeight: 900,
                      padding: '6px 16px',
                      borderRadius: '99px',
                      letterSpacing: '-0.01em',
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
                  {...makeEdProps('single', 'headline')}
                  style={{
                    fontSize: isWide ? '44px' : '52px',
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
                <SignatureEditorialSeal color={isDark ? theme.gold : theme.primary} sub={theme.sealSub} badgeText={`${theme.m}월 특선`} />
              )}
            </div>

            {hasModelRow && (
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
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  flexWrap: 'wrap',
                }}
              >
                {(s.brandCat || interactive) && (
                  <span
                    {...makeEdProps('single', 'brandCat')}
                    style={{ fontSize: '18px', fontWeight: 800, color: s.brandCat ? subColor : '#9CA3AF' }}
                  >
                    {s.brandCat || (interactive ? '브랜드 · 품목명' : '')}
                  </span>
                )}
                {s.brandCat && s.modelCode && <span style={{ color: lineColor }}>|</span>}
                {(s.modelCode || interactive) && (
                  <span
                    {...makeEdProps('single', 'modelCode')}
                    style={{
                      fontFamily: 'Inter, Pretendard, sans-serif',
                      fontSize: '20px',
                      fontWeight: 900,
                      color: s.modelCode ? (isDark ? theme.gold : theme.primary) : '#9CA3AF',
                    }}
                  >
                    {s.modelCode || (interactive ? '모델코드 입력' : '')}
                  </span>
                )}
              </div>
            )}

            {specList.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                {specList.map((sp, i) => (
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
                ? { gridColumn: 2, gridRow: '1 / 3', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
                : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '16px 0' }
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
                boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : 'inset 0 2px 24px rgba(255,255,255,0.9)',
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
              <div
                style={{
                  position: 'relative',
                  height: '88%',
                  maxHeight: '430px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  zIndex: 2,
                }}
              >
                <img
                  src={s.customImg}
                  alt={s.modelCode || '제품 실사'}
                  style={{
                    maxHeight: '100%',
                    maxWidth: isWide ? '470px' : '530px',
                    objectFit: 'contain',
                    position: 'relative',
                    zIndex: 2,
                    filter: 'drop-shadow(0 22px 30px rgba(0,0,0,0.20))',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: '-12px',
                    left: '12%',
                    right: '12%',
                    height: '24px',
                    background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 72%)',
                    zIndex: 1,
                  }}
                />
              </div>
            ) : (
              <EmptyProductStagePrompt interactive={interactive} dark={isDark} accentColor={theme.accent} />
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
              boxShadow: isDark ? '0 18px 40px rgba(0,0,0,0.42)' : '0 16px 36px rgba(15,23,42,0.08)',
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
              <span style={{ fontSize: '20px', fontWeight: 900, color: isDark ? theme.gold : theme.primary, letterSpacing: '-0.02em' }}>
                이달의 최대혜택가
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {s.basePrice && (
                  <span
                    style={{
                      fontSize: '18.5px',
                      fontWeight: 700,
                      color: subColor,
                      textDecoration: 'line-through',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    기준가 {formatManwonDisplay(s.basePrice)}만원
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
                color: isDark ? theme.gold : theme.accent,
              }}
            >
              <span
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: hasPriceText ? (isWide ? '82px' : '98px') : '46px',
                  fontWeight: 900,
                  lineHeight: 0.92,
                  letterSpacing: '-0.048em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasPriceText ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {hasPriceText ? formatManwonDisplay(s.finalPrice) : interactive ? '000' : ''}
              </span>
              {(hasPriceText || interactive) && (
                <span style={{ fontSize: '34px', fontWeight: 900, color: inkColor }}>만원</span>
              )}
            </div>

            {s.benefit && (
              <div
                {...makeEdProps('single', 'benefit')}
                style={{
                  marginTop: '10px',
                  fontSize: '15.5px',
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
  }

  /* [2] 한정특가 POP (형태 A 도어버스터 스포트라이트 / 형태 B VIP 바우처) */
  if (spec.tpl === 'limited') {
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
    const hasPriceText = Boolean(s.finalPrice);

    if (spec.limitedVariant === 'B') {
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
                gap: isWide ? '14px 30px' : undefined,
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
                      {...makeEdProps('single', 'headline')}
                      style={{
                        fontSize: isWide ? '44px' : '52px',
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
                    <SignatureEditorialSeal color={theme.accent} sub="VIP VOUCHER" badgeText={s.stockBadge || 'LIMITED'} />
                  )}
                </div>

                {(s.brandCat || s.modelCode || interactive) && (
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
                    <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '17.5px', fontWeight: 800, color: s.brandCat ? subColor : '#9CA3AF' }}>
                      {s.brandCat || (interactive ? '브랜드 · 품목명' : '')}
                    </span>
                    <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '19.5px', fontWeight: 900, color: s.modelCode ? inkColor : '#9CA3AF' }}>
                      {s.modelCode || (interactive ? '모델코드' : '')}
                    </code>
                  </div>
                )}
              </div>

              <div
                style={
                  isWide
                    ? { gridColumn: 2, gridRow: '1 / 3', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
                    : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 0' }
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
                  <img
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
                  <EmptyProductStagePrompt interactive={interactive} dark={isDark} accentColor={theme.accent} />
                )}

                {specList.length > 0 && (
                  <div style={{ position: 'absolute', left: 0, bottom: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap', zIndex: 3 }}>
                    {specList.map((sp, i) => (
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
                        color: isDark ? theme.gold : theme.primary,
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
                    {s.basePrice && (
                      <div style={{ fontSize: '18px', fontWeight: 700, color: subColor, textDecoration: 'line-through' }}>
                        기준가 {formatManwonDisplay(s.basePrice)}만원
                      </div>
                    )}
                    <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '15px', fontWeight: 700, color: subColor, marginTop: '4px' }}>
                      {s.benefit}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: isDark ? '#FFE600' : theme.accent, flexShrink: 0 }}>
                    <span
                      {...makeEdProps('single', 'finalPrice')}
                      style={{
                        fontFamily: 'Inter, sans-serif',
                        fontSize: hasPriceText ? (isWide ? '76px' : '94px') : '46px',
                        fontWeight: 900,
                        lineHeight: 0.9,
                        letterSpacing: '-0.05em',
                        fontVariantNumeric: 'tabular-nums',
                        opacity: hasPriceText ? 1 : interactive ? 0.28 : 0,
                      }}
                    >
                      {hasPriceText ? formatManwonDisplay(s.finalPrice) : interactive ? '000' : ''}
                    </span>
                    {(hasPriceText || interactive) && (
                      <span style={{ fontSize: '32px', fontWeight: 900, color: inkColor }}>만원</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {renderFooter()}
          </div>
        </article>
      );
    }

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
              style={{ fontSize: '18px', fontWeight: 800, paddingLeft: '12px', borderLeft: '1.5px solid rgba(255,255,255,0.35)' }}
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
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: isWide ? '50px' : '62px',
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.045em',
                marginTop: '8px',
                maxWidth: '740px',
              }}
            >
              {s.headline}
            </h1>

            {(s.brandCat || s.modelCode || interactive) && (
              <div
                style={{
                  marginTop: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: surfaceBg,
                  border: `2px solid ${isDark ? 'rgba(255,255,255,0.2)' : theme.primary}`,
                  padding: '7px 22px',
                  borderRadius: '99px',
                  fontSize: '18px',
                  fontWeight: 800,
                  boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
                }}
              >
                <span {...makeEdProps('single', 'brandCat')} style={{ color: s.brandCat ? inkColor : '#9CA3AF' }}>
                  {s.brandCat || (interactive ? '브랜드 · 품목' : '')}
                </span>
                {s.brandCat && s.modelCode && <span style={{ opacity: 0.35 }}>·</span>}
                <code
                  {...makeEdProps('single', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontWeight: 900, color: s.modelCode ? (isDark ? '#FFE600' : theme.accent) : '#9CA3AF' }}
                >
                  {s.modelCode || (interactive ? '모델코드' : '')}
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
                border: `1.5px dashed ${isDark ? 'rgba(255,230,0,0.3)' : theme.accent}`,
                opacity: 0.45,
              }}
            />

            {s.customImg ? (
              <img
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
              <EmptyProductStagePrompt interactive={interactive} dark={isDark} accentColor={theme.accent} />
            )}

            {specList.length > 0 && (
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
                {specList.map((sp, i) => (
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
              {s.basePrice ? (
                <>
                  기준가 <s>{formatManwonDisplay(s.basePrice)}만원</s> ·{' '}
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
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: hasPriceText ? (isWide ? '88px' : '108px') : '52px',
                  fontWeight: 900,
                  lineHeight: 0.88,
                  letterSpacing: '-0.05em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasPriceText ? 1 : interactive ? 0.35 : 0,
                }}
              >
                {hasPriceText ? formatManwonDisplay(s.finalPrice) : interactive ? '000' : ''}
              </span>
              {(hasPriceText || interactive) && (
                <span style={{ fontSize: '36px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('한정특가 문의', true)}
      </article>
    );
  }

  return (
    <StorePopArtboardPkgDisp
      ctx={{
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
        selectedPkgItemId,
        stageRef,
        onSelectPkgItem,
        makeEdProps,
        handleItemPointerDown,
        handleItemPointerMove,
        handleItemPointerUp,
        renderMasthead,
        renderFooter,
        renderTicketNotches,
      }}
    />
  );
};

export default StorePopArtboard;
