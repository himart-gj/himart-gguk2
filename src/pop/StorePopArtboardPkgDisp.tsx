import React from 'react';
import {
  formatManwonDisplay,
  MonthlyThemeToken,
  PackageStageItem,
  parseManwonNumber,
  StorePopSpec,
} from './storePopStudioConfig';
import {
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
  SignatureEditorialSeal,
} from './StorePopVectorParts';

export interface PkgDispBoardContext {
  spec: StorePopSpec;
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
  makeEdProps: (
    section: 'store' | 'single' | 'display' | 'pkg',
    field: string,
    placeholder?: string
  ) => React.HTMLAttributes<HTMLElement>;
  handleItemPointerDown: (
    e: React.PointerEvent<HTMLElement>,
    item: PackageStageItem,
    mode: 'move' | 'resize'
  ) => void;
  handleItemPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  handleItemPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  renderMasthead: (rightEditionLabel: string, customRightColor?: string) => React.ReactNode;
  renderFooter: (rightPrefix?: string, darkOverride?: boolean) => React.ReactNode;
  renderTicketNotches: (borderColor: string, customCanvasBg?: string) => React.ReactNode;
}

export const StorePopArtboardPkgDisp: React.FC<{ ctx: PkgDispBoardContext }> = ({ ctx }) => {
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
  } = ctx;

  /* [3] 세트 판매형 POP (일반 일시불 쇼룸 vs 로얄 코발트 구독 라운지 완전 분리) */
  if (spec.tpl === 'package') {
    const pk = spec.pkg;
    const items = pk.items.slice(0, 6);
    const isSub = pk.saleMode === 'sub';
    const nBase = parseManwonNumber(pk.baseTotal);
    const nFin = parseManwonNumber(pk.finalTotal);
    const hasFinalTotal = Boolean(pk.finalTotal);
    const saveTxt =
      pk.saveOverride ||
      (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
        ? `${isSub ? '매월 ' : '-'}${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
        : isSub
        ? '다품목 구독 결합 혜택'
        : '다품목 동시구매 혜택');

    const sortedByZ = [...items].sort((a, b) => (a.z || 1) - (b.z || 1));

    const pkgCanvasBg = isSub ? '#F4F8FF' : theme.bg;
    const pkgPrimary = isSub ? '#1034A6' : theme.primary;
    const pkgAccent = isSub ? '#1D4ED8' : theme.accent;
    const pkgGold = isSub ? '#FFE600' : '#FACC15';
    const pkgInk = isSub ? '#0F172A' : inkColor;
    const pkgSub = isSub ? '#475569' : subColor;
    const pkgLine = isSub ? 'rgba(16,52,166,0.14)' : lineColor;
    const pkgCardBg = isSub ? '#FFFFFF' : surfaceBg;
    const pkgDarkMode = isSub ? false : isDark;

    const stageBlock = (
      <div
        ref={stageRef}
        onClick={() => interactive && onSelectPkgItem?.(null)}
        style={{
          flex: 1,
          minHeight: isWide ? '265px' : '310px',
          position: 'relative',
          margin: isWide ? '0' : '12px 0',
          borderRadius: '22px',
          background: isSub
            ? 'linear-gradient(180deg, #FFFFFF 0%, #EAF2FF 82%, #D8E7FF 100%)'
            : pkgDarkMode
            ? `linear-gradient(180deg, ${theme.surfaceTint} 0%, rgba(255,255,255,0.06) 86%, rgba(255,255,255,0.12) 100%)`
            : `linear-gradient(180deg, #FFFFFF 0%, ${theme.surfaceTint} 84%, rgba(15,23,42,0.07) 100%)`,
          border: `1.5px solid ${pkgLine}`,
          boxShadow: isSub
            ? 'inset 0 2px 20px rgba(29,78,216,0.05)'
            : 'inset 0 2px 20px rgba(0,0,0,0.03)',
          overflow: 'hidden',
          display: items.length === 0 ? 'flex' : 'block',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '5%',
            right: '5%',
            bottom: '11%',
            height: '1.5px',
            background: pkgLine,
            pointerEvents: 'none',
          }}
        />

        {items.length === 0 ? (
          <EmptyProductStagePrompt
            interactive={interactive}
            dark={pkgDarkMode}
            accentColor={pkgAccent}
            label="좌측 세트 품목 추가란에 모델코드를 입력해 [+ AI 실사 추가]를 누르거나 사진을 올려주세요 (터치 드래그·크기조절 지원)"
          />
        ) : (
          sortedByZ.map((it) => {
            const origIdx = items.findIndex((x) => x.id === it.id);
            const isSel = interactive && selectedPkgItemId === it.id;
            const baseWidthPct = Math.max(12, Math.min(56, (it.baseW || 0.22) * 108 * (it.scale || 1)));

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
                  borderRadius: '8px',
                }}
              >
                <span
                  style={{
                    marginBottom: '6px',
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: isSub ? '#1D4ED8' : pkgDarkMode ? theme.gold : theme.primary,
                    color: isSub ? '#FFFFFF' : pkgDarkMode ? '#111827' : '#FFFFFF',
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

                {it.customImg ? (
                  <img
                    src={it.customImg}
                    alt={it.cat || it.model}
                    draggable={false}
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: '305px',
                      objectFit: 'contain',
                      transform: it.flip ? 'scaleX(-1)' : undefined,
                      filter: 'drop-shadow(0 16px 22px rgba(0,0,0,0.22))',
                      pointerEvents: 'none',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      minHeight: '110px',
                      padding: '14px 10px',
                      borderRadius: '14px',
                      border: `2px dashed ${pkgLine}`,
                      background: 'rgba(255,255,255,0.82)',
                      textAlign: 'center',
                      fontSize: '13px',
                      fontWeight: 800,
                      color: pkgSub,
                      pointerEvents: 'none',
                    }}
                  >
                    <div>{it.cat || '품목'}</div>
                    <div style={{ fontSize: '11.5px', fontWeight: 900, color: pkgAccent, marginTop: '3px' }}>
                      {it.model}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    width: '82%',
                    height: '14px',
                    marginTop: '-4px',
                    background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 72%)',
                    pointerEvents: 'none',
                  }}
                />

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
          })
        )}
      </div>
    );

    const hasBridge = pk.showCardBenefit || pk.showPreedBenefit;

    return (
      <article
        className="store-pop-artboard"
        style={{
          ...baseBoardStyle,
          background: pkgCanvasBg,
          color: pkgInk,
        }}
      >
        {isSub ? (
          <header
            style={{
              position: 'relative',
              zIndex: 3,
              background: 'linear-gradient(90deg, #0B2559 0%, #1447E6 65%, #1D4ED8 100%)',
              color: '#FFFFFF',
              padding: isWide ? '18px 46px' : '22px 48px',
              borderBottom: '4px solid #38BDF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <HimartOfficialCiSvg white heightPx={25} />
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
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#E0F2FE',
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '13px',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  padding: '6px 12px',
                  borderRadius: '99px',
                }}
              >
                Hi 구독 MULTI-PACK
              </span>
              <span
                style={{
                  background: '#FFE600',
                  color: '#0F172A',
                  fontSize: '15px',
                  fontWeight: 900,
                  padding: '6px 14px',
                  borderRadius: '99px',
                }}
              >
                {pk.subMonths} 정기케어 · 무상A/S
              </span>
            </div>
          </header>
        ) : (
          <>
            <div
              style={{
                height: '8px',
                width: '100%',
                background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.gold} 50%, ${theme.accent} 100%)`,
                flexShrink: 0,
              }}
            />
            {ornamentLayer}
            {renderMasthead(`${theme.en} · CURATED LIVING SET`)}
          </>
        )}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 46px 14px' : '22px 48px 18px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '46% 54%' : undefined,
            gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
            gap: isWide ? '10px 28px' : undefined,
          }}
        >
          <div
            style={
              isWide
                ? { gridColumn: 1, gridRow: 1 }
                : { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }
            }
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: isSub ? '#DBEAFE' : pkgPrimary,
                    color: isSub ? '#1E40AF' : '#FFFFFF',
                    fontSize: '14.5px',
                    fontWeight: 900,
                    padding: '4px 13px',
                    borderRadius: '99px',
                  }}
                >
                  {isSub
                    ? `다품목 구독${items.length > 0 ? ` · ${items.length}품목` : ''}`
                    : `스페셜 패키지${items.length > 0 ? ` · ${items.length}품목` : ''}`}
                </span>
                <span
                  {...makeEdProps('pkg', 'subKicker')}
                  style={{
                    fontSize: '16.5px',
                    fontWeight: 800,
                    color: isSub ? '#1D4ED8' : pkgDarkMode ? theme.gold : theme.accent,
                  }}
                >
                  {pk.subKicker}
                </span>
              </div>
              <h1
                {...makeEdProps('pkg', 'title')}
                style={{
                  fontSize: isWide ? '34px' : '42px',
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.04em',
                }}
              >
                {pk.title}
              </h1>
            </div>
            {!isWide && (
              <div
                style={{
                  textAlign: 'right',
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: pkgSub,
                }}
              >
                행사기간
                <br />
                <b {...makeEdProps('pkg', 'period')} style={{ color: pkgInk }}>
                  {pk.period}
                </b>
              </div>
            )}
          </div>

          {isWide ? (
            <div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>
              {stageBlock}
            </div>
          ) : (
            stageBlock
          )}

          <div
            style={
              isWide
                ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'flex-end' }
                : undefined
            }
          >
            {items.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isWide ? '1fr' : '1fr 1fr',
                  gap: '6px 18px',
                  padding: '11px 16px',
                  background: pkgCardBg,
                  borderRadius: '14px',
                  border: `1.5px solid ${pkgLine}`,
                  marginBottom: isWide ? 0 : '10px',
                }}
              >
                {items.map((it, idx) => (
                  <div
                    key={it.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '3px 0',
                      borderBottom: `1px dashed ${pkgLine}`,
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: isSub ? '#1D4ED8' : pkgDarkMode ? theme.gold : pkgInk,
                        color: isSub ? '#FFFFFF' : pkgDarkMode ? '#111827' : '#FFFFFF',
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
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <b style={{ fontWeight: 900, marginRight: '6px' }}>{it.cat}</b>
                      <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '12.5px', color: pkgSub }}>
                        {it.model}
                      </code>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {hasBridge && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: pk.showCardBenefit && pk.showPreedBenefit ? '1fr 1fr' : '1fr',
                  gap: '10px',
                  marginBottom: isWide ? 0 : '10px',
                }}
              >
                {pk.showCardBenefit && (
                  <div
                    style={{
                      background: pkgCardBg,
                      borderRadius: '12px',
                      border: `1.5px solid ${pkgLine}`,
                      borderLeft: '5px solid #1B64DA',
                      padding: '10px 14px',
                    }}
                  >
                    <div
                      {...makeEdProps('pkg', 'cardBenefitTitle')}
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 900,
                        color: pkgDarkMode ? '#93C5FD' : '#1B64DA',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {pk.cardBenefitTitle || '제휴카드 혜택'}
                    </div>
                    <div
                      {...makeEdProps('pkg', 'cardBenefitDesc')}
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        color: pkgInk,
                        marginTop: '2px',
                        lineHeight: 1.32,
                      }}
                    >
                      {pk.cardBenefitDesc}
                    </div>
                  </div>
                )}
                {pk.showPreedBenefit && (
                  <div
                    style={{
                      background: pkgCardBg,
                      borderRadius: '12px',
                      border: `1.5px solid ${pkgLine}`,
                      borderLeft: `5px solid ${isSub ? '#0D9488' : '#D97706'}`,
                      padding: '10px 14px',
                    }}
                  >
                    <div
                      {...makeEdProps('pkg', 'preedBenefitTitle')}
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 900,
                        color: isSub ? '#0F766E' : pkgDarkMode ? theme.gold : '#B45309',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {pk.preedBenefitTitle || '프리드 결합 혜택'}
                    </div>
                    <div
                      {...makeEdProps('pkg', 'preedBenefitDesc')}
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        color: pkgInk,
                        marginTop: '2px',
                        lineHeight: 1.32,
                      }}
                    >
                      {pk.preedBenefitDesc}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            style={{
              ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
              background: isSub
                ? 'linear-gradient(135deg, #0B2559 0%, #1447E6 60%, #1D4ED8 100%)'
                : `linear-gradient(135deg, ${theme.primary} 0%, #14161D 100%)`,
              color: '#FFFFFF',
              borderRadius: '18px',
              padding: isWide ? '16px 26px' : '20px 28px',
              display: 'grid',
              gridTemplateColumns: '1fr auto 1.35fr',
              alignItems: 'center',
              gap: '16px',
              boxShadow: isSub
                ? '0 16px 34px rgba(20,71,230,0.22)'
                : '0 16px 34px rgba(15,23,42,0.16)',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '13.5px', color: 'rgba(255,255,255,0.75)', fontWeight: 700 }}>
                {isSub ? '월 기본 구독료 합산' : '단품 개별 합산 기준가'}
              </small>
              {pk.baseTotal ? (
                <s
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '25px',
                    fontWeight: 800,
                    color: 'rgba(255,255,255,0.85)',
                    marginTop: '2px',
                  }}
                >
                  {isSub ? `월 ${formatManwonDisplay(pk.baseTotal)}만원` : `${formatManwonDisplay(pk.baseTotal)}만원`}
                </s>
              ) : (
                <span
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    display: 'block',
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'rgba(255,255,255,0.45)',
                    marginTop: '2px',
                  }}
                >
                  {interactive ? '합산 기준가 입력' : '-'}
                </span>
              )}
            </div>

            <div
              style={{
                background: isSub ? '#FFE600' : theme.accent,
                color: isSub ? '#0F172A' : '#FFFFFF',
                padding: '9px 18px',
                borderRadius: '12px',
                textAlign: 'center',
              }}
            >
              <small style={{ display: 'block', fontSize: '11.5px', fontWeight: 800, opacity: 0.88 }}>
                {isSub ? '구독 결합 혜택' : '세트 특별 혜택'}
              </small>
              <b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '20px', fontWeight: 900 }}>
                {saveTxt}
              </b>
            </div>

            <div style={{ textAlign: 'right' }}>
              <small style={{ display: 'block', fontSize: '15px', fontWeight: 800, color: pkgGold }}>
                {isSub ? `${pk.subMonths} 약정 · 월 통합 체감가` : '세트 최종 체감가'}
              </small>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: pkgGold }}>
                {isSub && (hasFinalTotal || interactive) && (
                  <span style={{ fontSize: '28px', fontWeight: 900, color: '#FFFFFF', marginRight: '4px' }}>월</span>
                )}
                <span
                  {...makeEdProps('pkg', 'finalTotal')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: hasFinalTotal ? (isWide ? '62px' : '76px') : '42px',
                    fontWeight: 900,
                    lineHeight: 0.92,
                    letterSpacing: '-0.045em',
                    fontVariantNumeric: 'tabular-nums',
                    opacity: hasFinalTotal ? 1 : interactive ? 0.35 : 0,
                  }}
                >
                  {hasFinalTotal ? formatManwonDisplay(pk.finalTotal) : interactive ? '000' : ''}
                </span>
                {(hasFinalTotal || interactive) && (
                  <span style={{ fontSize: '28px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
                )}
              </div>
            </div>

            {pk.condNote && (
              <div
                {...makeEdProps('pkg', 'condNote')}
                style={{
                  gridColumn: '1 / -1',
                  paddingTop: '8px',
                  borderTop: '1px solid rgba(255,255,255,0.18)',
                  fontSize: '13.5px',
                  color: 'rgba(255,255,255,0.88)',
                  fontWeight: 600,
                }}
              >
                ※ {pk.condNote}
              </div>
            )}
          </div>
        </div>

        {renderFooter(isSub ? '구독 패키지 상담' : '세트 전담 상담', false)}
      </article>
    );
  }

  /* [4] 전시상품 전용 POP (형태 A 정품 컨디션 보증서형 / 형태 B 메가 클리어런스형) */
  const dp = spec.display;
  const nList = parseManwonNumber(dp.listPrice);
  const nCard = parseManwonNumber(dp.extraCardPrice);
  const heroNum = dp.showExtraCard && Number.isFinite(nCard) && nCard > 0 ? dp.extraCardPrice : dp.displayPrice;
  const nHero = parseManwonNumber(heroNum);
  const hasHeroNum = Boolean(heroNum);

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

  if (spec.displayVariant === 'B') {
    return (
      <article className="store-pop-artboard" style={{ ...baseBoardStyle, background: '#F8F9FB', color: '#111827' }}>
        <div
          style={{
            height: '10px',
            background:
              'repeating-linear-gradient(-45deg, #E60012 0px, #E60012 14px, #FFE600 14px, #FFE600 28px)',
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
                  background: '#111318',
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
                    background: '#E60012',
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
              {...makeEdProps('display', 'headline')}
              style={{
                fontSize: isWide ? '46px' : '56px',
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.042em',
                color: '#111827',
              }}
            >
              {dp.headline}
            </h1>

            {(dp.brandCat || dp.modelCode || interactive) && (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
                <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '19px', fontWeight: 800, color: dp.brandCat ? '#4B5563' : '#9CA3AF' }}>
                  {dp.brandCat || (interactive ? '브랜드 · 품목명' : '')}
                </span>
                <code
                  {...makeEdProps('display', 'modelCode')}
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: '22px', fontWeight: 900, color: dp.modelCode ? '#E60012' : '#9CA3AF' }}
                >
                  {dp.modelCode || (interactive ? '모델코드' : '')}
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
                background: 'radial-gradient(circle, rgba(230,0,18,0.10) 0%, rgba(255,255,255,0) 70%)',
              }}
            />
            {dp.customImg ? (
              <img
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
              <EmptyProductStagePrompt interactive={interactive} accentColor="#E60012" />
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
            borderTop: '4px solid #E60012',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {dp.listPrice && (
              <div style={{ fontSize: '19px', fontWeight: 700, color: 'rgba(255,255,255,0.72)' }}>
                정상출고가 <s>{formatManwonDisplay(dp.listPrice)}만원</s>
                {dp.showExtraCard && dp.displayPrice
                  ? ` → 진열특가 ${formatManwonDisplay(dp.displayPrice)}만원`
                  : ''}
              </div>
            )}
            {diffAmt > 0 && (
              <span
                style={{
                  alignSelf: 'flex-start',
                  background: '#E60012',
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
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: hasHeroNum ? (isWide ? '86px' : '106px') : '50px',
                  fontWeight: 900,
                  lineHeight: 0.88,
                  letterSpacing: '-0.05em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasHeroNum ? 1 : interactive ? 0.35 : 0,
                }}
              >
                {hasHeroNum ? formatManwonDisplay(heroNum) : interactive ? '000' : ''}
              </span>
              {(hasHeroNum || interactive) && (
                <span style={{ fontSize: '35px', fontWeight: 900, color: '#FFFFFF' }}>만원</span>
              )}
            </div>
          </div>
        </div>

        {renderFooter('전시재고 문의', true)}
      </article>
    );
  }

  const certInk = '#172536';
  const certGold = '#9A7226';
  const certAccent = '#C8102E';
  const certBg = '#FCFBF7';

  return (
    <article
      className="store-pop-artboard"
      style={{
        ...baseBoardStyle,
        background: certBg,
        color: certInk,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '14px',
          border: `2px solid rgba(154,114,38,0.42)`,
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '5px',
            border: `1px solid rgba(154,114,38,0.22)`,
          }}
        />
      </div>

      {renderMasthead('OFFICIAL DISPLAY CERTIFICATE · 진열정품 보증', certGold)}

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '20px 48px 16px' : '26px 48px 22px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '52% 48%' : undefined,
          gridTemplateRows: isWide ? '1fr auto' : undefined,
          gap: isWide ? '14px 34px' : undefined,
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <span
                  {...makeEdProps('display', 'badgeText')}
                  style={{
                    background: certAccent,
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: 900,
                    padding: '5px 14px',
                    borderRadius: '6px',
                  }}
                >
                  {dp.badgeText}
                </span>
                <span
                  {...makeEdProps('display', 'conditionGrade')}
                  style={{
                    border: `1.5px solid ${certGold}`,
                    background: '#FFFDF7',
                    padding: '4px 13px',
                    borderRadius: '6px',
                    fontSize: '14.5px',
                    fontWeight: 900,
                    color: certGold,
                  }}
                >
                  {dp.conditionGrade}
                </span>
              </div>

              <h1
                {...makeEdProps('display', 'headline')}
                style={{
                  fontSize: isWide ? '42px' : '48px',
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.04em',
                  color: certInk,
                }}
              >
                {dp.headline}
              </h1>

              {(dp.brandCat || dp.modelCode || interactive) && (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <span {...makeEdProps('display', 'brandCat')} style={{ fontSize: '18.5px', fontWeight: 800, color: dp.brandCat ? '#475569' : '#9CA3AF' }}>
                    {dp.brandCat || (interactive ? '브랜드 · 품목명' : '')}
                  </span>
                  <code
                    {...makeEdProps('display', 'modelCode')}
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 900, color: dp.modelCode ? certInk : '#9CA3AF' }}
                  >
                    {dp.modelCode || (interactive ? '모델코드' : '')}
                  </code>
                </div>
              )}
            </div>

            {!isWide && (
              <SignatureEditorialSeal
                color={certAccent}
                sub="DISPLAY CERTIFIED"
                badgeText={discPct > 0 ? `-${discPct}%` : 'VERIFIED'}
              />
            )}
          </div>

          {trustArr.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${trustArr.length}, 1fr)`,
                gap: '10px',
                marginTop: '16px',
              }}
            >
              {trustArr.map((tr, i) => (
                <div
                  key={i}
                  style={{
                    padding: '10px 12px',
                    background: '#FFFFFF',
                    border: '1.5px solid rgba(154,114,38,0.28)',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    color: certInk,
                  }}
                >
                  <span
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: '#059669',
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
                  <span style={{ lineHeight: 1.25 }}>{tr}</span>
                </div>
              ))}
            </div>
          )}

          {specArr.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '10px' }}>
              {specArr.map((sp, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#475569',
                    background: '#F3EFE4',
                    borderRadius: '99px',
                    padding: '5px 13px',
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
              ? { gridColumn: 2, gridRow: '1 / 3', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }
              : { flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '12px 0' }
          }
        >
          <div
            style={{
              position: 'absolute',
              width: isWide ? '390px' : '440px',
              height: '92%',
              borderRadius: '24px',
              background: 'linear-gradient(180deg, #F5F0E3 0%, #FFFFFF 95%)',
              border: '1px solid rgba(154,114,38,0.22)',
            }}
          />
          {dp.customImg ? (
            <img
              src={dp.customImg}
              alt={dp.modelCode || '전시 제품'}
              style={{
                maxHeight: isWide ? '390px' : '385px',
                maxWidth: '520px',
                objectFit: 'contain',
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 20px 28px rgba(0,0,0,0.20))',
              }}
            />
          ) : (
            <EmptyProductStagePrompt interactive={interactive} accentColor={certAccent} />
          )}
        </div>

        <div
          style={{
            ...(isWide ? { gridColumn: 1, gridRow: 2 } : {}),
            position: 'relative',
            background: '#FFFFFF',
            borderRadius: '16px',
            border: `2px solid ${certInk}`,
            borderTop: `7px solid ${certGold}`,
            padding: isWide ? '16px 26px' : '20px 30px 18px',
            boxShadow: '0 14px 32px rgba(23,37,54,0.08)',
          }}
        >
          {renderTicketNotches(certInk, certBg)}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '10px',
              borderBottom: '1.5px dashed rgba(23,37,54,0.16)',
            }}
          >
            <span style={{ fontSize: '19.5px', fontWeight: 900, color: certInk }}>
              {dp.showExtraCard ? '진열할인 + 제휴혜택 최종가' : '전시 정품 보증 특별할인가'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {dp.listPrice && (
                <span style={{ fontSize: '17.5px', fontWeight: 700, color: '#64748B', textDecoration: 'line-through' }}>
                  출고가 {formatManwonDisplay(dp.listPrice)}만원
                </span>
              )}
              {diffAmt > 0 && (
                <span
                  style={{
                    background: certAccent,
                    color: '#FFFFFF',
                    fontSize: '15.5px',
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
              marginTop: '10px',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            {dp.showExtraCard && dp.displayPrice ? (
              <div style={{ fontSize: '16.5px', fontWeight: 800, color: '#475569' }}>
                기본 진열특가 <b style={{ color: certInk }}>{formatManwonDisplay(dp.displayPrice)}만원</b>
              </div>
            ) : (
              <span />
            )}

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', color: certAccent }}>
              <span
                {...makeEdProps('display', dp.showExtraCard ? 'extraCardPrice' : 'displayPrice')}
                style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: hasHeroNum ? (isWide ? '80px' : '96px') : '46px',
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: '-0.048em',
                  fontVariantNumeric: 'tabular-nums',
                  opacity: hasHeroNum ? 1 : interactive ? 0.28 : 0,
                }}
              >
                {hasHeroNum ? formatManwonDisplay(heroNum) : interactive ? '000' : ''}
              </span>
              {(hasHeroNum || interactive) && (
                <span style={{ fontSize: '34px', fontWeight: 900, color: certInk }}>만원</span>
              )}
            </div>
          </div>

          <div {...makeEdProps('display', 'benefit')} style={{ marginTop: '8px', fontSize: '15px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>
            {dp.benefit}
          </div>
        </div>
      </div>

      {renderFooter('전시 보증 상담', false)}
    </article>
  );
};
