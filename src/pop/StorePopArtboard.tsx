import { StorePopArtboardPkgDisp } from './StorePopArtboardPkgDisp';
import React, { useRef } from 'react';
import {
  formatManwonDisplay,
  MONTHLY_THEMES_12,
  PackageStageItem,
  parseManwonNumber,
  StorePopSpec,
  StudioApplianceAsset,
} from './storePopStudioConfig';

import {
  AtelierFrameOverlay,
  FALLBACK_APPLIANCE_SVG_URI,
  HimartOfficialCiSvg,
  MonthlyMotifSvg,
  SignatureEditorialSeal,
} from './StorePopVectorParts';

export interface StorePopArtboardProps {
  spec: StorePopSpec;
  assetMap: Record<string, StudioApplianceAsset>;
  forceWide?: boolean;
  interactive?: boolean;
  selectedPkgItemId?: string | null;
  onSelectPkgItem?: (id: string | null) => void;
  onUpdatePkgItemTransform?: (id: string, patch: Partial<PackageStageItem>) => void;
  onInlineEdit?: (section: 'store' | 'single' | 'display' | 'pkg', field: string, value: string) => void;
}

export const StorePopArtboard: React.FC<StorePopArtboardProps> = ({
  spec,
  assetMap,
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

  const surfaceBg = isDark ? '#1E2028' : '#FFFFFF';
  const inkColor = isDark ? '#F5F5F7' : '#16171A';
  const subColor = isDark ? '#A6AAB6' : '#52555E';
  const lineColor = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(22,23,26,0.14)';
  const notchBg = theme.bg;

  const resolveImg = (assetId: string, customImg?: string): string => {
    if (customImg) return customImg;
    return assetMap[assetId]?.src || FALLBACK_APPLIANCE_SVG_URI;
  };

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

  // 세트 판매 무대 터치/마우스 드래그 & 리사이즈 핸들러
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

  /* 공통 마스트헤드 & 푸터 */
  const renderMasthead = (rightEditionLabel: string) => (
    <header
      style={{
        position: 'relative',
        zIndex: 3,
        padding: isWide ? '22px 46px 14px' : '28px 46px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: `1.5px solid ${lineColor}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <HimartOfficialCiSvg white={isDark} heightPx={27} />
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
          fontSize: '13px',
          fontWeight: 900,
          letterSpacing: '0.14em',
          color: isDark ? theme.gold : theme.primary,
          textTransform: 'uppercase',
        }}
      >
        {rightEditionLabel}
      </span>
    </header>
  );

  const renderFooter = (rightPrefix = '상담 직통') => {
    if (!spec.store.showFooter) {
      return (
        <footer
          style={{
            position: 'relative',
            zIndex: 3,
            padding: '13px 46px 18px',
            borderTop: `1px solid ${lineColor}`,
            fontSize: '13px',
            color: subColor,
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
          padding: isWide ? '12px 46px 16px' : '16px 46px 22px',
          borderTop: `1.5px solid ${lineColor}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '14px',
          fontWeight: 600,
          color: subColor,
          background: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.42)',
        }}
      >
        <span>
          <b style={{ color: inkColor, fontWeight: 800 }}>
            롯데하이마트 <span {...makeEdProps('store', 'branchName')}>{spec.store.branchName}</span>
          </b>{' '}
          · <span {...makeEdProps('store', 'addr')}>{spec.store.addr}</span>
        </span>
        <span>
          {rightPrefix}{' '}
          <b {...makeEdProps('store', 'tel')} style={{ color: inkColor, fontWeight: 900 }}>
            {spec.store.tel}
          </b>
        </span>
      </footer>
    );
  };

  /* 타공 노치가 들어간 시그니처 티켓 래퍼 */
  const renderTicketNotches = (borderColor: string) => {
    if (!spec.signature.ticketNotch) return null;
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
            background: notchBg,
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
            background: notchBg,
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
        width: isWide ? '500px' : '420px',
        height: isWide ? '500px' : '420px',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <MonthlyMotifSvg month={theme.m} primary={theme.primary} accent={theme.accent} gold={theme.gold} />
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     [1] 월별 시즌 에디토리얼 POP (MONTHLY · 1~12월)
     ═══════════════════════════════════════════════════════ */
  if (spec.tpl === 'monthly') {
    const s = spec.single;
    const imgSrc = resolveImg(s.assetId, s.customImg);
    const nBase = parseManwonNumber(s.basePrice);
    const nFin = parseManwonNumber(s.finalPrice);
    const autoSave =
      s.saveOverride ||
      (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
        ? `-${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
        : '');
    const specList = String(s.specs || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 4);
    const ticketBorder = isDark ? theme.gold : theme.primary;

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {spec.signature.atelierFrame && (
          <AtelierFrameOverlay lineColor={lineColor} markColor={isDark ? theme.gold : theme.primary} />
        )}
        {ornamentLayer}
        {renderMasthead(`EDITION ${theme.en}`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '22px 48px 18px' : '28px 46px 24px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '50% 50%' : undefined,
            gridTemplateRows: isWide ? '1fr auto' : undefined,
            gap: isWide ? '16px 36px' : undefined,
            alignItems: isWide ? 'center' : undefined,
          }}
        >
          {/* 카피 영역 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1, alignSelf: 'end' } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <span
                    {...makeEdProps('single', 'kicker')}
                    style={{
                      background: theme.primary,
                      color: '#FFFFFF',
                      fontSize: '15.5px',
                      fontWeight: 900,
                      padding: '6px 16px',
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
                      color: isDark ? theme.gold : theme.accent,
                    }}
                  >
                    {s.period}
                  </span>
                </div>
                <div
                  {...makeEdProps('single', 'lead')}
                  style={{
                    fontSize: isWide ? '21px' : '23px',
                    fontWeight: 800,
                    color: isDark ? theme.gold : theme.primary,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {s.lead}
                </div>
              </div>
              {spec.signature.editorialSeal && !isWide && (
                <SignatureEditorialSeal color={isDark ? theme.gold : theme.primary} sub={theme.sealSub} />
              )}
            </div>

            <h1
              {...makeEdProps('single', 'headline')}
              style={{
                fontSize: isWide ? '44px' : '50px',
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: '-0.04em',
                marginTop: '6px',
              }}
            >
              {s.headline}
            </h1>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginTop: '10px', flexWrap: 'wrap' }}>
              <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '19px', fontWeight: 800, color: subColor }}>
                {s.brandCat}
              </span>
              <span
                {...makeEdProps('single', 'modelCode')}
                style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '21px', fontWeight: 900 }}
              >
                {s.modelCode}
              </span>
            </div>
            {specList.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                {specList.map((sp, i) => (
                  <span
                    key={i}
                    style={{
                      border: `1.5px solid ${lineColor}`,
                      background: surfaceBg,
                      padding: '5px 14px',
                      fontSize: '15px',
                      fontWeight: 700,
                      borderRadius: '99px',
                    }}
                  >
                    {sp}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 실사 쇼룸 무대 */}
          <div
            style={
              isWide
                ? { gridColumn: 2, gridRow: '1 / 3', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
                : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 0' }
            }
          >
            <div
              style={{
                position: 'absolute',
                width: isWide ? '390px' : '450px',
                height: isWide ? '390px' : '450px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
              }}
            />
            <div style={{ position: 'absolute', left: '8%', right: '8%', bottom: '22px', height: '1px', background: lineColor }} />
            <div style={{ position: 'relative', height: '90%', maxHeight: isWide ? '420px' : '420px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <img
                src={imgSrc}
                alt={s.modelCode}
                style={{
                  maxHeight: '100%',
                  maxWidth: isWide ? '480px' : '540px',
                  objectFit: 'contain',
                  position: 'relative',
                  zIndex: 2,
                  filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.19))',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '-10px',
                  left: '10%',
                  right: '10%',
                  height: '24px',
                  background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 72%)',
                  zIndex: 1,
                }}
              />
            </div>
          </div>

          {/* 시그니처 타공 프라이스 티켓 */}
          <div
            style={{
              ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
              position: 'relative',
              background: surfaceBg,
              border: `2px solid ${ticketBorder}`,
              borderTopWidth: '6px',
              padding: isWide ? '16px 24px' : '20px 28px 18px',
              boxShadow: '0 12px 28px rgba(0,0,0,0.06)',
            }}
          >
            {renderTicketNotches(ticketBorder)}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '10px',
                borderBottom: `1.5px dashed ${lineColor}`,
              }}
            >
              <span style={{ fontSize: '20px', fontWeight: 900, color: isDark ? theme.gold : theme.primary }}>
                이달의 최대혜택가
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {s.basePrice && (
                  <span style={{ fontSize: '18px', fontWeight: 700, color: subColor, textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>
                    기준가 {formatManwonDisplay(s.basePrice)}만원
                  </span>
                )}
                {autoSave && (
                  <span style={{ background: theme.accent, color: '#FFFFFF', fontSize: '16px', fontWeight: 900, padding: '4px 12px' }}>
                    {autoSave}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '10px', color: isDark ? '#FFD84A' : theme.accent }}>
              <span
                {...makeEdProps('single', 'finalPrice')}
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: isWide ? '80px' : '96px',
                  fontWeight: 900,
                  lineHeight: 0.92,
                  letterSpacing: '-0.045em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatManwonDisplay(s.finalPrice)}
              </span>
              <span style={{ fontSize: '34px', fontWeight: 900, color: inkColor }}>만원</span>
            </div>

            <div {...makeEdProps('single', 'benefit')} style={{ marginTop: '8px', fontSize: '16px', fontWeight: 700, color: subColor }}>
              {s.benefit}
            </div>
          </div>
        </div>

        {renderFooter()}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════
     [2] 한정특가 POP (LIMITED · 형태 A / 형태 B 2종)
     ═══════════════════════════════════════════════════════ */
  if (spec.tpl === 'limited') {
    const s = spec.single;
    const imgSrc = resolveImg(s.assetId, s.customImg);
    const nBase = parseManwonNumber(s.basePrice);
    const nFin = parseManwonNumber(s.finalPrice);
    const autoSave =
      s.saveOverride ||
      (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
        ? `${Math.round((nBase - nFin) * 10) / 10}만원 파격 인하`
        : '선착순 특별 혜택');
    const specList = String(s.specs || '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);

    // [형태 B] 시그니처 비대칭 VIP 바우처형 (Asymmetric Split Ticket)
    if (spec.limitedVariant === 'B') {
      const ticketBorder = isDark ? theme.gold : theme.primary;
      return (
        <article className="store-pop-artboard" style={{ ...baseBoardStyle, flexDirection: 'row' }}>
          {/* 좌측 수직 에디토리얼 스파인 */}
          <aside
            style={{
              width: isWide ? '64px' : '70px',
              background: theme.primary,
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '28px 0',
              borderRight: `3px solid ${theme.gold}`,
              flexShrink: 0,
              zIndex: 4,
            }}
          >
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 900, color: theme.gold, letterSpacing: '0.1em' }}>
              NO.{String(theme.m).padStart(2, '0')}
            </span>
            <div
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontFamily: 'Inter, sans-serif',
                fontSize: '15px',
                fontWeight: 900,
                letterSpacing: '0.24em',
                color: 'rgba(255,255,255,0.88)',
                whiteSpace: 'nowrap',
              }}
            >
              LIMITED SPECIAL ALLOCATION · STORE EXCLUSIVE
            </div>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: theme.accent }} />
          </aside>

          {/* 우측 메인 바우처 컬럼 */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
            {ornamentLayer}
            <header
              style={{
                position: 'relative',
                zIndex: 3,
                padding: isWide ? '20px 40px 14px' : '26px 40px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: `1.5px solid ${lineColor}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <HimartOfficialCiSvg white={isDark} heightPx={25} />
                <span {...makeEdProps('store', 'branchName')} style={{ fontSize: '17.5px', fontWeight: 900 }}>
                  {spec.store.branchName}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  {...makeEdProps('single', 'stockBadge')}
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 900,
                    padding: '6px 14px',
                  }}
                >
                  {s.stockBadge || '선착순 한정수량'}
                </span>
                <span {...makeEdProps('single', 'period')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 800, color: subColor }}>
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
                padding: isWide ? '18px 40px' : '24px 40px 20px',
                display: isWide ? 'grid' : 'flex',
                flexDirection: 'column',
                gridTemplateColumns: isWide ? '50% 50%' : undefined,
                gridTemplateRows: isWide ? '1fr auto' : undefined,
                gap: isWide ? '14px 30px' : undefined,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <div>
                    <div
                      {...makeEdProps('single', 'kicker')}
                      style={{ fontSize: '19px', fontWeight: 900, color: isDark ? theme.gold : theme.accent, letterSpacing: '-0.02em' }}
                    >
                      {s.kicker}
                    </div>
                    <h1
                      {...makeEdProps('single', 'headline')}
                      style={{ fontSize: isWide ? '44px' : '54px', fontWeight: 900, lineHeight: 1.06, letterSpacing: '-0.045em', marginTop: '6px' }}
                    >
                      {s.headline}
                    </h1>
                  </div>
                  {spec.signature.editorialSeal && !isWide && (
                    <SignatureEditorialSeal color={theme.accent} sub="LIMITED DEAL" badgeText={s.stockBadge || 'LIMITED'} />
                  )}
                </div>

                <div style={{ marginTop: '12px', padding: '10px 16px', background: surfaceBg, borderLeft: `4px solid ${theme.primary}`, display: 'inline-flex', gap: '10px', alignItems: 'baseline' }}>
                  <span {...makeEdProps('single', 'brandCat')} style={{ fontSize: '17.5px', fontWeight: 800, color: subColor }}>
                    {s.brandCat}
                  </span>
                  <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '19.5px', fontWeight: 900 }}>
                    {s.modelCode}
                  </code>
                </div>
              </div>

              <div
                style={
                  isWide
                    ? { gridColumn: 2, gridRow: '1 / 3', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
                    : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '10px 0' }
                }
              >
                <img
                  src={imgSrc}
                  alt={s.modelCode}
                  style={{ maxHeight: isWide ? '390px' : '400px', maxWidth: '90%', objectFit: 'contain', filter: 'drop-shadow(0 20px 28px rgba(0,0,0,0.22))' }}
                />
                {specList.length > 0 && (
                  <div style={{ position: 'absolute', left: 0, bottom: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {specList.map((sp, i) => (
                      <span key={i} style={{ background: theme.primary, color: '#FFFFFF', fontSize: '14px', fontWeight: 800, padding: '6px 12px' }}>
                        ✓ {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 타공 VIP 바우처 티켓 */}
              <div
                style={{
                  ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
                  position: 'relative',
                  background: surfaceBg,
                  border: `2.5px solid ${ticketBorder}`,
                  padding: isWide ? '16px 22px' : '20px 26px',
                }}
              >
                {renderTicketNotches(ticketBorder)}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: `2px dashed ${lineColor}` }}>
                  <span style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '18px', fontWeight: 900, letterSpacing: '0.02em', color: isDark ? theme.gold : theme.primary }}>
                    SPECIAL VOUCHER · 한정특가
                  </span>
                  <span style={{ background: '#FFD84A', color: '#16171A', fontSize: '16px', fontWeight: 900, padding: '4px 12px' }}>
                    {autoSave}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '10px', gap: '12px' }}>
                  <div>
                    {s.basePrice && (
                      <div style={{ fontSize: '18px', fontWeight: 700, color: subColor, textDecoration: 'line-through' }}>
                        정상/기준가 {formatManwonDisplay(s.basePrice)}만원
                      </div>
                    )}
                    <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '15.5px', fontWeight: 700, color: subColor, marginTop: '4px' }}>
                      {s.benefit}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', color: isDark ? '#FFD84A' : theme.accent, flexShrink: 0 }}>
                    <span
                      {...makeEdProps('single', 'finalPrice')}
                      style={{ fontFamily: 'Inter, sans-serif', fontSize: isWide ? '76px' : '92px', fontWeight: 900, lineHeight: 0.9, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatManwonDisplay(s.finalPrice)}
                    </span>
                    <span style={{ fontSize: '32px', fontWeight: 900, color: inkColor }}>만원</span>
                  </div>
                </div>
              </div>
            </div>

            {renderFooter()}
          </div>
        </article>
      );
    }

    // [형태 A] 플래그십 스포트라이트 포스터형 (Center Halo & Price Vault)
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        <header
          style={{
            position: 'relative',
            zIndex: 3,
            background: theme.primary,
            color: '#FFFFFF',
            padding: isWide ? '18px 46px' : '24px 46px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <HimartOfficialCiSvg white heightPx={26} />
            <span
              {...makeEdProps('store', 'branchName')}
              style={{ fontSize: '17.5px', fontWeight: 800, paddingLeft: '12px', borderLeft: '1.5px solid rgba(255,255,255,0.4)' }}
            >
              {spec.store.branchName}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              {...makeEdProps('single', 'stockBadge')}
              style={{ background: theme.accent, color: '#FFFFFF', fontSize: '16px', fontWeight: 900, padding: '6px 14px' }}
            >
              {s.stockBadge}
            </span>
            <span
              {...makeEdProps('single', 'kicker')}
              style={{ background: '#FFD84A', color: '#16171A', fontSize: '17px', fontWeight: 900, padding: '6px 16px' }}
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
            padding: isWide ? '18px 48px' : '30px 46px 22px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '48% 52%' : undefined,
            alignItems: 'center',
            textAlign: isWide ? 'left' : 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: isWide ? 'flex-start' : 'center' }}>
            <div {...makeEdProps('single', 'lead')} style={{ fontSize: '22px', fontWeight: 900, color: isDark ? '#FFD84A' : theme.accent }}>
              {s.lead}
            </div>
            <h1
              {...makeEdProps('single', 'headline')}
              style={{ fontSize: isWide ? '52px' : '64px', fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.045em', marginTop: '8px', maxWidth: '740px' }}
            >
              {s.headline}
            </h1>
            <div
              style={{
                marginTop: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                padding: '7px 20px',
                borderRadius: '99px',
                fontSize: '18px',
                fontWeight: 800,
              }}
            >
              <span {...makeEdProps('single', 'brandCat')}>{s.brandCat}</span>
              <span>·</span>
              <code {...makeEdProps('single', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontWeight: 900, color: isDark ? '#FFD84A' : theme.primary }}>
                {s.modelCode}
              </code>
            </div>
          </div>

          <div style={{ flex: 1, width: '100%', minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '10px 0' }}>
            <div
              style={{
                position: 'absolute',
                width: isWide ? '350px' : '450px',
                height: isWide ? '350px' : '450px',
                borderRadius: '50%',
                border: `2px dashed ${lineColor}`,
                background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)`,
              }}
            />
            <img
              src={imgSrc}
              alt={s.modelCode}
              style={{ maxHeight: isWide ? '350px' : '430px', maxWidth: '560px', objectFit: 'contain', position: 'relative', zIndex: 2, filter: 'drop-shadow(0 22px 32px rgba(0,0,0,0.25))' }}
            />
            {specList.length > 0 && (
              <div style={{ position: 'absolute', right: 0, bottom: '14px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 3, textAlign: 'left' }}>
                {specList.map((sp, i) => (
                  <div key={i} style={{ background: surfaceBg, borderLeft: `5px solid ${theme.accent}`, boxShadow: '0 8px 20px rgba(0,0,0,0.12)', padding: '8px 16px', fontSize: '15.5px', fontWeight: 800 }}>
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
            background: theme.primary,
            color: '#FFFFFF',
            padding: isWide ? '18px 48px' : '24px 46px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '19px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', fontVariantNumeric: 'tabular-nums' }}>
              {s.basePrice ? (
                <>
                  기준가 <s>{formatManwonDisplay(s.basePrice)}만원</s> ·{' '}
                </>
              ) : null}
              행사기간: <span {...makeEdProps('single', 'period')}>{s.period}</span>
            </div>
            <span style={{ alignSelf: 'flex-start', background: theme.accent, color: '#FFFFFF', fontSize: '19px', fontWeight: 900, padding: '5px 14px' }}>
              {autoSave}
            </span>
            <div {...makeEdProps('single', 'benefit')} style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(255,255,255,0.88)' }}>
              {s.benefit}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'block', fontSize: '18px', fontWeight: 800, color: '#FFD84A', marginBottom: '2px' }}>
              한정특가 최종혜택가
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: '#FFD84A' }}>
              <span
                {...makeEdProps('single', 'finalPrice')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: isWide ? '86px' : '108px', fontWeight: 900, lineHeight: 0.88, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatManwonDisplay(s.finalPrice)}
              </span>
              <span style={{ fontSize: '36px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
            </div>
          </div>
        </div>

        {renderFooter()}
      </article>
    );
  }

  return (
    <StorePopArtboardPkgDisp
      ctx={{
        spec,
        assetMap,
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
        resolveImg,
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
