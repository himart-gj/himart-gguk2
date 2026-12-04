import React from 'react';
import {
  formatManwonDisplay,
  MonthlyThemeToken,
  PackageStageItem,
  parseManwonNumber,
  StorePopSpec,
  StudioApplianceAsset,
} from './storePopStudioConfig';
import { AtelierFrameOverlay, HimartOfficialCiSvg, SignatureEditorialSeal } from './StorePopVectorParts';

export interface PkgDispBoardContext {
  spec: StorePopSpec;
  assetMap: Record<string, StudioApplianceAsset>;
  theme: MonthlyThemeToken;
  isWide: boolean;
  isDark: boolean;
  surfaceBg: string;
  inkColor: string;
  subColor: string;
  lineColor: string;
  baseBoardStyle: React.CSSProperties;
  ornamentLayer: React.ReactNode;
  interactive: boolean;
  selectedPkgItemId: string | null;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onSelectPkgItem?: (id: string | null) => void;
  resolveImg: (assetId: string, customImg?: string) => string;
  makeEdProps: (section: 'store' | 'single' | 'display' | 'pkg', field: string) => React.HTMLAttributes<HTMLElement>;
  handleItemPointerDown: (e: React.PointerEvent<HTMLElement>, item: PackageStageItem, mode: 'move' | 'resize') => void;
  handleItemPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  handleItemPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  renderMasthead: (rightEditionLabel: string) => React.ReactNode;
  renderFooter: (rightPrefix?: string) => React.ReactNode;
  renderTicketNotches: (borderColor: string) => React.ReactNode;
}

export const StorePopArtboardPkgDisp: React.FC<{ ctx: PkgDispBoardContext }> = ({ ctx }) => {
  const {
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
  } = ctx;
  /* [3] 세트건 판매 POP (PACKAGE · 터치 드래그/크기조절 + 구독/제휴카드/프리드)
     ═══════════════════════════════════════════════════════ */
  if (spec.tpl === 'package') {
    const pk = spec.pkg;
    const items = pk.items.slice(0, 6);
    const isSub = pk.saleMode === 'sub';
    const nBase = parseManwonNumber(pk.baseTotal);
    const nFin = parseManwonNumber(pk.finalTotal);
    const saveTxt =
      pk.saveOverride ||
      (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
        ? `${isSub ? '월 ' : '-'}${Math.round((nBase - nFin) * 10) / 10}만원 절감`
        : '다품목 특별 혜택');

    const sortedByZ = [...items].sort((a, b) => (a.z || 1) - (b.z || 1));

    const stageBlock = (
      <div
        ref={stageRef}
        onClick={() => interactive && onSelectPkgItem?.(null)}
        style={{
          flex: 1,
          minHeight: isWide ? '260px' : '300px',
          position: 'relative',
          margin: isWide ? '0' : '12px 0',
          background: isDark
            ? 'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.09) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(0,0,0,0.035) 84%, rgba(0,0,0,0.085) 100%)',
          borderBottom: `2px solid ${lineColor}`,
          overflow: 'hidden',
        }}
      >
        {sortedByZ.map((it) => {
          const origIdx = items.findIndex((x) => x.id === it.id);
          const isSel = interactive && selectedPkgItemId === it.id;
          const baseWidthPct = Math.max(12, Math.min(54, (it.baseW || 0.22) * 108 * (it.scale || 1)));
          const src = resolveImg(it.assetId, it.customImg);

          return (
            <div
              key={it.id}
              onPointerDown={(e) => handleItemPointerDown(e, it, 'move')}
              onPointerMove={handleItemPointerMove}
              onPointerUp={handleItemPointerUp}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectPkgItem?.(it.id);
              }}
              style={{
                position: 'absolute',
                left: `${(it.cx * 100).toFixed(2)}%`,
                top: `${(it.by * 100).toFixed(2)}%`,
                width: `${baseWidthPct.toFixed(2)}%`,
                transform: 'translate(-50%, -100%)',
                zIndex: it.z || origIdx + 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                cursor: interactive ? 'grab' : 'default',
                touchAction: 'none',
                outline: isSel ? '3px solid #2563EB' : 'none',
                outlineOffset: '4px',
                borderRadius: '6px',
              }}
            >
              <span
                style={{
                  marginBottom: '6px',
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: isDark ? theme.gold : theme.primary,
                  color: isDark ? '#16171A' : '#FFFFFF',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '13px',
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                  pointerEvents: 'none',
                }}
              >
                {origIdx + 1}
              </span>
              <img
                src={src}
                alt={it.cat}
                draggable={false}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: isWide ? '310px' : '310px',
                  objectFit: 'contain',
                  transform: it.flip ? 'scaleX(-1)' : undefined,
                  filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.22))',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  width: '84%',
                  height: '14px',
                  marginTop: '-5px',
                  background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 72%)',
                  pointerEvents: 'none',
                }}
              />

              {/* 선택된 품목 우측 하단 터치 리사이즈 핸들 */}
              {isSel && (
                <span
                  onPointerDown={(e) => handleItemPointerDown(e, it, 'resize')}
                  onPointerMove={handleItemPointerMove}
                  onPointerUp={handleItemPointerUp}
                  title="드래그하여 크기 조절"
                  style={{
                    position: 'absolute',
                    right: '-14px',
                    bottom: '-14px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: '#2563EB',
                    border: '3px solid #FFFFFF',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'nwse-resize',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                    touchAction: 'none',
                  }}
                >
                  ↘
                </span>
              )}
            </div>
          );
        })}
      </div>
    );

    const hasBridge = pk.showCardBenefit || pk.showPreedBenefit;

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {spec.signature.atelierFrame && (
          <AtelierFrameOverlay lineColor={lineColor} markColor={isDark ? theme.gold : theme.primary} />
        )}
        {ornamentLayer}
        {renderMasthead(`${theme.en} · ${isSub ? 'SUBSCRIPTION SET' : 'CURATED PACKAGE'}`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 44px 14px' : '22px 46px 18px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '46% 54%' : undefined,
            gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
            gap: isWide ? '10px 28px' : undefined,
          }}
        >
          {/* 타이틀 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                <span style={{ background: theme.primary, color: '#FFFFFF', fontSize: '15px', fontWeight: 900, padding: '4px 13px' }}>
                  {isSub ? `${pk.subMonths} 다품목 구독 · ${items.length}종` : `구성품 ${items.length}종 세트`}
                </span>
                <span {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '16.5px', fontWeight: 800, color: isDark ? theme.gold : theme.accent }}>
                  {pk.subKicker}
                </span>
              </div>
              <h1 {...makeEdProps('pkg', 'title')} style={{ fontSize: isWide ? '34px' : '42px', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.04em' }}>
                {pk.title}
              </h1>
            </div>
            {!isWide && (
              <div style={{ textAlign: 'right', fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '14px', fontWeight: 800, color: subColor }}>
                행사기간
                <br />
                <b {...makeEdProps('pkg', 'period')} style={{ color: inkColor }}>
                  {pk.period}
                </b>
              </div>
            )}
          </div>

          {/* 쇼룸 무대 */}
          {isWide ? <div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>{stageBlock}</div> : stageBlock}

          {/* 구성 명세표 + 제휴카드·프리드 혜택 칸 */}
          <div style={isWide ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'flex-end' } : undefined}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isWide ? '1fr' : '1fr 1fr',
                gap: '6px 18px',
                padding: '11px 16px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
                marginBottom: isWide ? 0 : '10px',
              }}
            >
              {items.map((it, idx) => (
                <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '3px 0', borderBottom: `1px dashed ${lineColor}`, minWidth: 0 }}>
                  <span
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: isDark ? theme.gold : inkColor,
                      color: isDark ? '#16171A' : '#FFFFFF',
                      fontFamily: 'Inter, sans-serif',
                      fontSize: '11.5px',
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <b style={{ fontWeight: 900, marginRight: '6px' }}>{it.cat}</b>
                    <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '12.5px', color: subColor }}>{it.model}</code>
                  </span>
                </div>
              ))}
            </div>

            {/* 세트 전용 제휴카드 혜택칸 & 프리드 혜택칸 브릿지 */}
            {hasBridge && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: pk.showCardBenefit && pk.showPreedBenefit ? '1fr 1fr' : '1fr',
                  gap: '8px',
                  marginBottom: isWide ? 0 : '10px',
                }}
              >
                {pk.showCardBenefit && (
                  <div
                    style={{
                      background: surfaceBg,
                      border: `1.5px solid ${lineColor}`,
                      borderLeft: `5px solid #1B64DA`,
                      padding: '9px 13px',
                    }}
                  >
                    <div
                      {...makeEdProps('pkg', 'cardBenefitTitle')}
                      style={{ fontSize: '12.5px', fontWeight: 900, color: isDark ? '#93C5FD' : '#1B64DA', letterSpacing: '-0.01em' }}
                    >
                      {pk.cardBenefitTitle || '제휴카드 혜택'}
                    </div>
                    <div
                      {...makeEdProps('pkg', 'cardBenefitDesc')}
                      style={{ fontSize: '13.5px', fontWeight: 800, color: inkColor, marginTop: '2px', lineHeight: 1.3 }}
                    >
                      {pk.cardBenefitDesc}
                    </div>
                  </div>
                )}
                {pk.showPreedBenefit && (
                  <div
                    style={{
                      background: surfaceBg,
                      border: `1.5px solid ${lineColor}`,
                      borderLeft: `5px solid ${theme.gold}`,
                      padding: '9px 13px',
                    }}
                  >
                    <div
                      {...makeEdProps('pkg', 'preedBenefitTitle')}
                      style={{ fontSize: '12.5px', fontWeight: 900, color: isDark ? theme.gold : '#92400E', letterSpacing: '-0.01em' }}
                    >
                      {pk.preedBenefitTitle || '프리드 결합 혜택'}
                    </div>
                    <div
                      {...makeEdProps('pkg', 'preedBenefitDesc')}
                      style={{ fontSize: '13.5px', fontWeight: 800, color: inkColor, marginTop: '2px', lineHeight: 1.3 }}
                    >
                      {pk.preedBenefitDesc}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 하단 세트 합산 vs 최종가(또는 구독 월 체감가) 요약 바 */}
          <div
            style={{
              ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
              background: theme.primary,
              color: '#FFFFFF',
              padding: isWide ? '14px 24px' : '18px 26px',
              display: 'grid',
              gridTemplateColumns: '1fr auto 1.35fr',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '13.5px', color: 'rgba(255,255,255,0.74)', fontWeight: 700 }}>
                {isSub ? '월 기본 구독료 합산' : '단품 개별 합산 기준가'}
              </small>
              <s
                {...makeEdProps('pkg', 'baseTotal')}
                style={{ display: 'block', fontFamily: 'Inter, sans-serif', fontSize: '25px', fontWeight: 800, color: 'rgba(255,255,255,0.82)', marginTop: '2px' }}
              >
                {isSub ? `월 ${formatManwonDisplay(pk.baseTotal)}만원` : `${formatManwonDisplay(pk.baseTotal)}만원`}
              </s>
            </div>

            <div style={{ background: theme.accent, color: '#FFFFFF', padding: '9px 16px', textAlign: 'center' }}>
              <small style={{ display: 'block', fontSize: '12px', fontWeight: 700, opacity: 0.92 }}>
                {isSub ? '결합 체감 혜택' : '동시구매 총 혜택'}
              </small>
              <b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '21px', fontWeight: 900 }}>{saveTxt}</b>
            </div>

            <div style={{ textAlign: 'right' }}>
              <small style={{ display: 'block', fontSize: '15px', fontWeight: 800, color: '#FFD84A' }}>
                {isSub ? `${pk.subMonths} 약정 · 월 통합 체감가` : '세트 최종 체감가'}
              </small>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: '#FFD84A' }}>
                {isSub && <span style={{ fontSize: '28px', fontWeight: 900, color: '#FFFFFF', marginRight: '4px' }}>월</span>}
                <span
                  {...makeEdProps('pkg', 'finalTotal')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: isWide ? '60px' : '74px', fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatManwonDisplay(pk.finalTotal)}
                </span>
                <span style={{ fontSize: '28px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
              </div>
            </div>

            <div
              {...makeEdProps('pkg', 'condNote')}
              style={{ gridColumn: '1 / -1', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '14px', color: 'rgba(255,255,255,0.88)', fontWeight: 600 }}
            >
              ※ {pk.condNote}
            </div>
          </div>
        </div>

        {renderFooter('세트 전담 상담')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════
     [4] 전시상품 전용 POP (DISPLAY · 형태 A 보증서형 / 형태 B 클리어런스형)
     ═══════════════════════════════════════════════════════ */
  const dp = spec.display;
  const dispImg = resolveImg(dp.assetId, dp.customImg);
  const nList = parseManwonNumber(dp.listPrice);
  const nDisp = parseManwonNumber(dp.displayPrice);
  const nCard = parseManwonNumber(dp.extraCardPrice);
  const heroNum = dp.showExtraCard && Number.isFinite(nCard) && nCard > 0 ? dp.extraCardPrice : dp.displayPrice;
  const nHero = parseManwonNumber(heroNum);

  const discPct =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero && nList > 0
      ? Math.min(89, Math.max(1, Math.round(((nList - nHero) / nList) * 100)))
      : 0;
  const diffAmt =
    Number.isFinite(nList) && Number.isFinite(nHero) && nList > nHero
      ? Math.round((nList - nHero) * 10) / 10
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

  // [전시 형태 B] 쇼룸 클리어런스 시리얼 보드형
  if (spec.displayVariant === 'B') {
    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        <header
          style={{
            position: 'relative',
            zIndex: 3,
            background: '#16171A',
            color: '#FFFFFF',
            padding: isWide ? '18px 46px' : '24px 46px',
            borderBottom: `5px solid ${theme.accent}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <HimartOfficialCiSvg white heightPx={26} />
            <span {...makeEdProps('store', 'branchName')} style={{ fontSize: '18px', fontWeight: 800, paddingLeft: '12px', borderLeft: '1.5px solid rgba(255,255,255,0.35)' }}>
              {spec.store.branchName}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 900, letterSpacing: '0.12em', color: '#FFD84A' }}>
              DISPLAY CLEARANCE
            </span>
            <span {...makeEdProps('display', 'badgeText')} style={{ background: '#FFD84A', color: '#16171A', fontSize: '16px', fontWeight: 900, padding: '6px 14px' }}>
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
            padding: isWide ? '18px 48px' : '28px 46px 20px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '48% 52%' : undefined,
            alignItems: 'center',
          }}
        >
          <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span {...makeEdProps('display', 'conditionGrade')} style={{ background: theme.primary, color: '#FFFFFF', fontSize: '15px', fontWeight: 900, padding: '4px 12px' }}>
                {dp.conditionGrade}
              </span>
              {discPct > 0 && (
                <span style={{ background: theme.accent, color: '#FFFFFF', fontFamily: 'Inter, sans-serif', fontSize: '16px', fontWeight: 900, padding: '4px 12px' }}>
                  정상가 대비 -{discPct}% OFF
                </span>
              )}
            </div>
            <h1 {...makeEdProps('display', 'headline')} style={{ fontSize: isWide ? '46px' : '56px', fontWeight: 900, lineHeight: 1.06, letterSpacing: '-0.04em' }}>
              {dp.headline}
            </h1>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
              <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '19px', fontWeight: 800, color: subColor }}>
                {dp.brandCat}
              </span>
              <code {...makeEdProps('display', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '22px', fontWeight: 900 }}>
                {dp.modelCode}
              </code>
            </div>
            {trustArr.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' }}>
                {trustArr.map((tr, i) => (
                  <span key={i} style={{ background: surfaceBg, border: `1.5px solid ${lineColor}`, padding: '5px 12px', fontSize: '14px', fontWeight: 800 }}>
                    ✓ {tr}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ flex: 1, width: '100%', minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 0' }}>
            <img
              src={dispImg}
              alt={dp.modelCode}
              style={{ maxHeight: isWide ? '350px' : '400px', maxWidth: '540px', objectFit: 'contain', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.24))' }}
            />
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 3,
            background: '#16171A',
            color: '#FFFFFF',
            padding: isWide ? '18px 48px' : '24px 46px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {dp.listPrice && (
              <div style={{ fontSize: '19px', fontWeight: 700, color: 'rgba(255,255,255,0.72)' }}>
                정상출고가 <s>{formatManwonDisplay(dp.listPrice)}만원</s>
                {dp.showExtraCard && dp.displayPrice && Number.isFinite(nDisp) ? ` → 진열할인가 ${formatManwonDisplay(dp.displayPrice)}만원` : ''}
              </div>
            )}
            {diffAmt > 0 && (
              <span style={{ alignSelf: 'flex-start', background: theme.accent, color: '#FFFFFF', fontSize: '19px', fontWeight: 900, padding: '5px 14px' }}>
                총 {diffAmt}만원 즉시 세이브
              </span>
            )}
            <div {...makeEdProps('display', 'benefit')} style={{ fontSize: '14.5px', color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
              {dp.benefit}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'block', fontSize: '17.5px', fontWeight: 800, color: '#FFD84A' }}>
              {dp.showExtraCard ? '제휴혜택 최종 진열특가' : '전시 현품 특별할인가'}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: '#FFD84A' }}>
              <span
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: isWide ? '84px' : '104px', fontWeight: 900, lineHeight: 0.88, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatManwonDisplay(heroNum)}
              </span>
              <span style={{ fontSize: '35px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
            </div>
          </div>
        </div>

        {renderFooter()}
      </article>
    );
  }

  // [전시 형태 A] 아틀리에 컨디션 개런티 보증서형 (Condition Certificate)
  const certBorder = isDark ? theme.gold : theme.primary;
  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {spec.signature.atelierFrame && <AtelierFrameOverlay lineColor={lineColor} markColor={certBorder} />}
      {ornamentLayer}
      {renderMasthead('DISPLAY SPECIAL · VERIFIED CONDITION')}

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '20px 48px 16px' : '26px 46px 22px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '52% 48%' : undefined,
          gridTemplateRows: isWide ? '1fr auto' : undefined,
          gap: isWide ? '14px 34px' : undefined,
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <span {...makeEdProps('display', 'badgeText')} style={{ background: theme.accent, color: '#FFFFFF', fontSize: '15.5px', fontWeight: 900, padding: '5px 14px' }}>
                  {dp.badgeText}
                </span>
                <span {...makeEdProps('display', 'conditionGrade')} style={{ border: `1.5px solid ${certBorder}`, padding: '4px 12px', fontSize: '14.5px', fontWeight: 900, color: certBorder }}>
                  {dp.conditionGrade}
                </span>
              </div>
              <h1 {...makeEdProps('display', 'headline')} style={{ fontSize: isWide ? '42px' : '48px', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.04em' }}>
                {dp.headline}
              </h1>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
                <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '18.5px', fontWeight: 800, color: subColor }}>
                  {dp.brandCat}
                </span>
                <code {...makeEdProps('display', 'modelCode')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 900 }}>
                  {dp.modelCode}
                </code>
              </div>
            </div>

            {!isWide && (
              <SignatureEditorialSeal
                color={theme.accent}
                sub="DISPLAY CERTIFIED"
                badgeText={discPct > 0 ? `-${discPct}%` : 'S-GRADE'}
              />
            )}
          </div>

          {/* 3대 전시 안심 개런티 바 */}
          {trustArr.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${trustArr.length}, 1fr)`,
                gap: '8px',
                marginTop: '14px',
                padding: '10px 14px',
                background: surfaceBg,
                border: `1.5px solid ${lineColor}`,
              }}
            >
              {trustArr.map((tr, i) => (
                <div key={i} style={{ fontSize: '13.5px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: theme.accent, fontWeight: 900 }}>✓</span>
                  <span>{tr}</span>
                </div>
              ))}
            </div>
          )}

          {specArr.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '10px' }}>
              {specArr.map((sp, i) => (
                <span key={i} style={{ fontSize: '14px', fontWeight: 700, color: subColor, background: surfaceBg, border: `1px solid ${lineColor}`, borderRadius: '99px', padding: '4px 12px' }}>
                  {sp}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 무대 */}
        <div
          style={
            isWide
              ? { gridColumn: 2, gridRow: '1 / 3', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
              : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '10px 0' }
          }
        >
          <div style={{ position: 'absolute', width: '400px', height: '400px', borderRadius: '50%', background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 70%)` }} />
          <img
            src={dispImg}
            alt={dp.modelCode}
            style={{ maxHeight: isWide ? '390px' : '380px', maxWidth: '520px', objectFit: 'contain', position: 'relative', zIndex: 2, filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.2))' }}
          />
        </div>

        {/* 전시 보증 프라이스 티켓 */}
        <div
          style={{
            ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
            position: 'relative',
            background: surfaceBg,
            border: `2px solid ${certBorder}`,
            borderTopWidth: '6px',
            padding: isWide ? '16px 24px' : '20px 28px 18px',
          }}
        >
          {renderTicketNotches(certBorder)}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: `1.5px dashed ${lineColor}` }}>
            <span style={{ fontSize: '19.5px', fontWeight: 900, color: certBorder }}>
              {dp.showExtraCard ? '진열할인 + 제휴혜택 최종가' : '전시 정품 특별할인가'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {dp.listPrice && (
                <span style={{ fontSize: '17.5px', fontWeight: 700, color: subColor, textDecoration: 'line-through' }}>
                  출고가 {formatManwonDisplay(dp.listPrice)}만원
                </span>
              )}
              {diffAmt > 0 && (
                <span style={{ background: theme.accent, color: '#FFFFFF', fontSize: '15.5px', fontWeight: 900, padding: '4px 11px' }}>
                  -{diffAmt}만원 인하
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: isDark ? '#FFD84A' : theme.accent }}>
              <span
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: isWide ? '78px' : '94px', fontWeight: 900, lineHeight: 0.9, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatManwonDisplay(heroNum)}
              </span>
              <span style={{ fontSize: '34px', fontWeight: 900, color: inkColor }}>만원</span>
            </div>

            {dp.showExtraCard && dp.displayPrice && (
              <div style={{ textAlign: 'right', fontSize: '16px', fontWeight: 800, color: subColor }}>
                기본 진열특가 <b style={{ color: inkColor }}>{formatManwonDisplay(dp.displayPrice)}만원</b>
              </div>
            )}
          </div>

          <div {...makeEdProps('display', 'benefit')} style={{ marginTop: '8px', fontSize: '15.5px', fontWeight: 700, color: subColor }}>
            {dp.benefit}
          </div>
        </div>
      </div>

      {renderFooter()}
    </article>
  );
};
