import React from 'react';
import {
  calcHeadlineFontPx,
  calcHeroPriceFontPx,
  computePackageSubCalculation,
  formatManwonDisplay,
  formatWonToManwonStr,
  normalizePackageSubPeriod,
  PackageStageItem,
  PackageSubPeriod,
  parseManwonNumber,
} from './storePopStudioConfig';
import {
  ArtboardSharedCtx,
  EmptyProductStagePrompt,
  HimartOfficialCiSvg,
} from './StorePopVectorParts';

/** 썸네일 미리보기 전용 3품목 가전 쇼룸 실루엣 (실제 캔버스에는 절대 노출되지 않음) */
const ThumbnailPackageSilhouette: React.FC<{
  dark?: boolean;
  primary: string;
  accent: string;
}> = ({ dark = false, primary, accent }) => {
  const cardBg = dark
    ? 'linear-gradient(160deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.08) 100%)'
    : 'linear-gradient(160deg, #FFFFFF 0%, #E2E8F0 100%)';
  const stroke = dark ? '2px solid rgba(255,255,255,0.28)' : '2px solid rgba(15,23,42,0.14)';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: '22px',
        height: '82%',
        paddingBottom: '18px',
        zIndex: 2,
      }}
    >
      {/* 1. 대형 TV 실루엣 */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '8px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: primary,
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          1
        </span>
        <div
          style={{
            width: '190px',
            height: '124px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
            border: '4px solid #1E293B',
            boxShadow: '0 18px 28px rgba(0,0,0,0.22)',
          }}
        />
        <div style={{ width: '56px', height: '8px', background: '#475569', borderRadius: '0 0 4px 4px' }} />
      </div>

      {/* 2. 4도어 냉장고 실루엣 */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '8px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: accent,
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          2
        </span>
        <div
          style={{
            width: '124px',
            height: '226px',
            borderRadius: '12px',
            background: cardBg,
            border: stroke,
            boxShadow: '0 20px 30px rgba(0,0,0,0.20)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '56% 44%',
            overflow: 'hidden',
          }}
        >
          <div style={{ borderRight: stroke, borderBottom: stroke }} />
          <div style={{ borderBottom: stroke }} />
          <div style={{ borderRight: stroke }} />
          <div />
        </div>
      </div>

      {/* 3. 워시타워 실루엣 */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '8px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: primary,
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          3
        </span>
        <div
          style={{
            width: '104px',
            height: '214px',
            borderRadius: '12px',
            background: cardBg,
            border: stroke,
            boxShadow: '0 20px 30px rgba(0,0,0,0.20)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '14px 0',
          }}
        >
          <div style={{ width: '54px', height: '54px', borderRadius: '50%', border: `5px solid ${primary}`, opacity: 0.75 }} />
          <div style={{ width: '76%', height: '4px', background: accent, borderRadius: '2px' }} />
          <div style={{ width: '54px', height: '54px', borderRadius: '50%', border: `5px solid ${primary}`, opacity: 0.75 }} />
        </div>
      </div>
    </div>
  );
};

export const StorePopArtboardPackage: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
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
    selectedPkgItemId,
    stageRef,
    onSelectPkgItem,
    makeEdProps,
    handleItemPointerDown,
    handleItemPointerMove,
    handleItemPointerUp,
    renderMasthead,
    renderFooter,
  } = ctx;

  const variant = spec.packageVariant || 'A';
  const pk = spec.pkg;
  const items = pk.items.slice(0, 6);
  const isSub = pk.saleMode === 'sub';

  const nBase = parseManwonNumber(pk.baseTotal);
  const nFin = parseManwonNumber(pk.finalTotal);
  const hasFinalTotal = Boolean(pk.finalTotal);
  const dispFinalNum = hasFinalTotal
    ? formatManwonDisplay(pk.finalTotal)
    : thumbnailMode
    ? isSub
      ? '14.9'
      : '689'
    : interactive
    ? '000'
    : '';
  const dispBaseNum = pk.baseTotal
    ? formatManwonDisplay(pk.baseTotal)
    : thumbnailMode
    ? isSub
      ? '23.8'
      : '815'
    : '';
  const showPriceUnit = hasFinalTotal || interactive || thumbnailMode;

  const saveTxt =
    pk.saveOverride ||
    (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
      ? `${isSub ? '매월 ' : '-'}${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
      : isSub
      ? '다품목 구독 결합 혜택'
      : '다품목 동시구매 혜택');

  const subCalc = computePackageSubCalculation(pk);
  const subPeriodLabel = subCalc.periodBadgeLabel;

  const modeBadgeLabel = isSub
    ? `다품목 구독 · ${subPeriodLabel}${items.length > 0 ? ` · ${items.length}품목` : ''}`
    : `스페셜 패키지${items.length > 0 ? ` · ${items.length}품목` : ''}`;
  const basePriceLabel = isSub ? '월 기본 구독료 합산' : '단품 개별 합산 기준가';
  const saveTitleLabel = isSub
    ? subCalc.totalHiPlusAccounts > 0
      ? `Hi구독플러스 ${subCalc.totalHiPlusAccounts}구좌 혜택`
      : '구독 결합 혜택'
    : '세트 특별 혜택';
  const finalPriceLabel = isSub
    ? subCalc.isMixedPeriod
      ? '구간별 맞춤 월 체감가 (36·60개월)'
      : `${subPeriodLabel} 약정 · 월 통합 체감가`
    : '세트 최종 체감가';
  const footerPrefix = isSub ? '구독 패키지 상담' : '세트 전담 상담';

  // 카드 혜택 & 프리드 만기환급 문구 정규화 (레거시 스펙도 자동 반영)
  const effectiveCardBenefitTitle =
    pk.cardBenefitTitle || (isSub ? subCalc.autoCardTitle : '제휴카드 혜택');
  const effectiveCardBenefitDesc =
    isSub &&
    subCalc.cardSpendStatusText &&
    pk.cardBenefitDesc &&
    !pk.cardBenefitDesc.includes('실적') &&
    !pk.cardBenefitDesc.includes('충족')
      ? `${pk.cardBenefitDesc} · ${subCalc.cardSpendStatusText}`
      : pk.cardBenefitDesc || (isSub ? subCalc.autoCardDesc : '');

  const effectivePreedBenefitTitle =
    isSub && subCalc.totalHiPlusAccounts > 0
      ? pk.preedBenefitTitle && !pk.preedBenefitTitle.includes('프리드 결합 혜택')
        ? pk.preedBenefitTitle
        : subCalc.autoPreedTitle
      : pk.preedBenefitTitle || '프리드 결합 혜택';
  const effectivePreedBenefitDesc =
    isSub &&
    subCalc.totalHiPlusAccounts > 0 &&
    (!pk.preedBenefitDesc || pk.preedBenefitDesc.includes('가전지원금'))
      ? subCalc.autoPreedDesc
      : pk.preedBenefitDesc;

  // 구독 계약금 & 총 체감가 원금 표시용 파생값
  const hasSubPrincipalInfo = isSub && (subCalc.totalPrincipalWon > 0 || thumbnailMode);
  const dispPrincipalWon =
    subCalc.totalPrincipalWon > 0 ? subCalc.totalPrincipalWon : 11880000;
  const dispNetPrincipalWon =
    subCalc.totalPrincipalWon > 0 ? subCalc.totalNetPrincipalWon : 6480000;
  const dispNetSurplusWon =
    subCalc.totalPrincipalWon > 0 ? subCalc.totalNetSurplusWon : 0;

  // 하단 가운데 혜택 2단 분리 여부 (위: 제휴카드 혜택 / 그 아래: 프리드지원금 혜택)
  const hasSubCardRow =
    isSub &&
    !pk.saveOverride.trim() &&
    ((pk.showCardBenefit && subCalc.rawCardMonthlyDiscountWon > 0) ||
      (thumbnailMode && pk.showCardBenefit));
  const hasSubPreedRow =
    isSub &&
    !pk.saveOverride.trim() &&
    ((pk.showPreedBenefit && subCalc.hiPlusMonthlySupportWon > 0) ||
      (thumbnailMode && pk.showPreedBenefit));
  const useSplitSubBenefitCenter = isSub && !pk.saveOverride.trim() && (hasSubCardRow || hasSubPreedRow);

  const cardBenefitManStr =
    subCalc.rawCardMonthlyDiscountWon > 0
      ? formatWonToManwonStr(subCalc.rawCardMonthlyDiscountWon)
      : '1.8';
  const preedSupportManStr =
    subCalc.hiPlusMonthlySupportWon > 0
      ? formatWonToManwonStr(subCalc.hiPlusMonthlySupportWon)
      : '7.2';

  // 36개월 + 60개월 혼합 구간별 체감가 분리 표시 여부
  const isMixedSubHero =
    isSub &&
    (subCalc.isMixedPeriod || (thumbnailMode && items.length === 0));
  const p1ManStr =
    subCalc.baseMonthlyWon > 0
      ? formatWonToManwonStr(subCalc.phase1FinalWon)
      : dispFinalNum || '14.8';
  const p2ManStr =
    subCalc.baseMonthlyWon > 0
      ? formatWonToManwonStr(subCalc.phase2FinalWon)
      : '6.8';

  const sortedByZ = [...items].sort((a, b) => (a.z || 1) - (b.z || 1));
  const previewItems: Array<{ id: string; cat: string; model: string; subPeriod?: PackageSubPeriod }> =
    items.length > 0
      ? items.map((it) => ({
          ...it,
          subPeriod: normalizePackageSubPeriod(it.subPeriod, subCalc.defaultPeriod),
        }))
      : thumbnailMode
      ? [
          { id: 't1', cat: '대형 올레드 TV', model: '77형 주력모델', subPeriod: 60 },
          { id: 't2', cat: '4도어 키친핏 냉장고', model: '에너지 1등급', subPeriod: 60 },
          { id: 't3', cat: '원바디 세탁건조기', model: '25kg 올인원', subPeriod: 36 },
        ]
      : [];

  const hasBridge = pk.showCardBenefit || pk.showPreedBenefit;

  /** 하단 가운데 혜택 박스 렌더러 (구독 시 위: 제휴카드 혜택 / 아래: 프리드지원금 혜택 2단 분리) */
  const renderCenterBenefitBox = (opts?: { compact?: boolean; lightCard?: boolean }) => {
    const compact = Boolean(opts?.compact);
    const lightCard = Boolean(opts?.lightCard);

    if (!useSplitSubBenefitCenter) {
      return (
        <div
          style={{
            background: theme.accent,
            color: '#FFFFFF',
            padding: compact ? '6px 12px' : '9px 16px',
            borderRadius: compact ? '8px' : '11px',
            textAlign: 'center',
          }}
        >
          {!compact && (
            <small style={{ display: 'block', fontSize: '11.5px', fontWeight: 800, opacity: 0.9 }}>
              {saveTitleLabel}
            </small>
          )}
          <b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: compact ? '13.5px' : '19px', fontWeight: 900, whiteSpace: 'nowrap' }}>
            {saveTxt}
          </b>
        </div>
      );
    }

    const boxBg = lightCard ? '#F8FAFC' : theme.accent;
    const boxColor = lightCard ? '#0F172A' : '#FFFFFF';
    const boxBorder = lightCard ? `1.5px solid ${theme.accent}` : 'none';
    const dividerBorder = lightCard
      ? '1px dashed #CBD5E1'
      : '1px dashed rgba(255,255,255,0.34)';

    return (
      <div
        style={{
          background: boxBg,
          color: boxColor,
          border: boxBorder,
          padding: compact ? '7px 11px' : '9px 15px',
          borderRadius: compact ? '9px' : '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: compact ? '4px' : '5px',
          minWidth: compact ? '168px' : '196px',
        }}
      >
        {hasSubCardRow && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontSize: compact ? '11.5px' : '12.5px',
                fontWeight: 800,
                opacity: lightCard ? 0.85 : 0.94,
              }}
            >
              제휴카드 혜택
            </span>
            <b
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compact ? '13.5px' : '15.5px',
                fontWeight: 900,
                fontVariantNumeric: 'tabular-nums',
                color: lightCard ? '#1D4ED8' : '#FFFFFF',
              }}
            >
              월 -{cardBenefitManStr}만원
            </b>
          </div>
        )}
        {hasSubCardRow && hasSubPreedRow && (
          <div style={{ borderTop: dividerBorder }} />
        )}
        {hasSubPreedRow && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontSize: compact ? '11.5px' : '12.5px',
                fontWeight: 800,
                opacity: lightCard ? 0.85 : 0.94,
              }}
            >
              프리드지원금 혜택
            </span>
            <b
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compact ? '13.5px' : '15.5px',
                fontWeight: 900,
                fontVariantNumeric: 'tabular-nums',
                color: lightCard ? '#0F766E' : '#FEF08A',
              }}
            >
              월 -{preedSupportManStr}만원
            </b>
          </div>
        )}
      </div>
    );
  };

  /** 좌측 기준가 하단 계약금(약정 원금 합계) 배지 */
  const renderContractPrincipalLine = (darkBgDeck: boolean) => {
    if (!hasSubPrincipalInfo) return null;
    return (
      <div
        style={{
          marginTop: '4px',
          fontSize: '12.5px',
          fontWeight: 800,
          color: darkBgDeck ? 'rgba(255,255,255,0.88)' : '#334155',
          fontFamily: 'Inter, Pretendard, sans-serif',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
      </div>
    );
  };

  /** 우측 월 체감가 하단 총 체감가 원금 배지 */
  const renderTotalNetPrincipalLine = (darkBgDeck: boolean) => {
    if (!hasSubPrincipalInfo) return null;
    return (
      <div
        style={{
          marginTop: '4px',
          fontSize: '12.5px',
          fontWeight: 900,
          color: darkBgDeck
            ? dispNetSurplusWon > 0
              ? '#6EE7B7'
              : '#FDE68A'
            : dispNetSurplusWon > 0
            ? '#0F766E'
            : theme.primary,
          fontFamily: 'Inter, Pretendard, sans-serif',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          textAlign: 'right',
        }}
      >
        {dispNetSurplusWon > 0
          ? `총 체감가 원금 0원 (+${dispNetSurplusWon.toLocaleString('ko-KR')}원 혜택)`
          : `총 체감가 원금 ${dispNetPrincipalWon.toLocaleString('ko-KR')}원`}
      </div>
    );
  };

  /** 우측 히어로 월 체감가 렌더러 (36·60개월 혼합 시 1~36개월 / 37~60개월 2단 명확 분리) */
  const renderHeroNetPriceZone = (opts: {
    darkBgDeck: boolean;
    heroColor: string;
    unitColor: string;
    labelColor: string;
    maxHeroPx: number;
    compactVault?: boolean;
  }) => {
    const { darkBgDeck, heroColor, unitColor, labelColor, maxHeroPx, compactVault } = opts;

    if (isMixedSubHero) {
      const p1FontPx = compactVault ? (isWide ? 30 : 34) : isWide ? 34 : 40;
      const p2FontPx = compactVault ? (isWide ? 22 : 25) : isWide ? 25 : 29;
      return (
        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          {/* 1구간: 1~36개월 */}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '7px', whiteSpace: 'nowrap' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: '99px',
                background: darkBgDeck ? 'rgba(255,255,255,0.18)' : '#EFF6FF',
                color: darkBgDeck ? '#FFFFFF' : '#1D4ED8',
              }}
            >
              1~36개월
            </span>
            {subCalc.phase1SurplusWon > 0 ? (
              <span
                data-pop-role="hero-price"
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: `${Math.round(p1FontPx * 0.68)}px`,
                  fontWeight: 900,
                  color: darkBgDeck ? '#6EE7B7' : '#0F766E',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                월 0원 (+월 {formatWonToManwonStr(subCalc.phase1SurplusWon)}만 입금)
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '3px', color: heroColor }}>
                <span style={{ fontSize: '18px', fontWeight: 900, color: unitColor }}>월</span>
                <span
                  data-pop-role="hero-price"
                  {...makeEdProps('pkg', 'finalTotal')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${p1FontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.95,
                    letterSpacing: '-0.045em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {p1ManStr}
                </span>
                <span style={{ fontSize: '18px', fontWeight: 900, color: unitColor }}>만원</span>
              </span>
            )}
          </div>

          {/* 2구간: 37~60개월 */}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '7px', whiteSpace: 'nowrap' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: '99px',
                background: darkBgDeck ? 'rgba(16,185,129,0.26)' : '#F0FDFA',
                color: darkBgDeck ? '#A7F3D0' : '#0F766E',
              }}
            >
              37~60개월
            </span>
            {subCalc.phase2SurplusWon > 0 ? (
              <span
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: `${Math.round(p2FontPx * 0.72)}px`,
                  fontWeight: 900,
                  color: darkBgDeck ? '#6EE7B7' : '#0F766E',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                월 0원 (+월 {formatWonToManwonStr(subCalc.phase2SurplusWon)}만 입금)
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '3px', color: darkBgDeck ? '#FDE68A' : '#0F766E' }}>
                <span style={{ fontSize: '15.5px', fontWeight: 900, color: unitColor }}>월</span>
                <span
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${p2FontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.95,
                    letterSpacing: '-0.04em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {p2ManStr}
                </span>
                <span style={{ fontSize: '15.5px', fontWeight: 900, color: unitColor }}>만원</span>
              </span>
            )}
          </div>

          {renderTotalNetPrincipalLine(darkBgDeck)}
        </div>
      );
    }

    // 단일 약정 또는 일반 패키지
    if (isSub && subCalc.phase1SurplusWon > 0) {
      return (
        <div style={{ textAlign: 'right' }}>
          <small style={{ display: 'block', fontSize: '14.5px', fontWeight: 900, color: labelColor }}>
            {finalPriceLabel}
          </small>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '6px', marginTop: '2px', whiteSpace: 'nowrap' }}>
            <span
              data-pop-role="hero-price"
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compactVault ? '34px' : '42px',
                fontWeight: 900,
                lineHeight: 0.95,
                color: darkBgDeck ? '#6EE7B7' : '#0F766E',
              }}
            >
              월 0원
            </span>
            <span
              style={{
                fontSize: '13.5px',
                fontWeight: 900,
                padding: '3px 9px',
                borderRadius: '8px',
                background: '#0F766E',
                color: '#FFFFFF',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              +월 {formatWonToManwonStr(subCalc.phase1SurplusWon)}만 입금
            </span>
          </div>
          {renderTotalNetPrincipalLine(darkBgDeck)}
        </div>
      );
    }

    return (
      <div style={{ textAlign: 'right' }}>
        <small style={{ display: 'block', fontSize: '14.5px', fontWeight: 900, color: labelColor }}>
          {finalPriceLabel}
        </small>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: heroColor }}>
          {isSub && showPriceUnit && (
            <span style={{ fontSize: compactVault ? '24px' : '28px', fontWeight: 900, color: unitColor, marginRight: '3px' }}>
              월
            </span>
          )}
          <span
            data-pop-role="hero-price"
            {...makeEdProps('pkg', 'finalTotal')}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: hasFinalTotal || thumbnailMode ? `${calcHeroPriceFontPx(dispFinalNum, maxHeroPx, 36)}px` : '42px',
              whiteSpace: 'nowrap',
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: '-0.048em',
              fontVariantNumeric: 'tabular-nums',
              opacity: hasFinalTotal || thumbnailMode ? 1 : interactive ? 0.35 : 0,
            }}
          >
            {dispFinalNum}
          </span>
          {showPriceUnit && (
            <span style={{ fontSize: compactVault ? '24px' : '28px', fontWeight: 900, color: unitColor }}>
              만원
            </span>
          )}
        </div>
        {renderTotalNetPrincipalLine(darkBgDeck)}
      </div>
    );
  };

  /** 4종 시안 모두에서 터치 드래그·우측하단 크기조절(↘)이 동일하게 작동하는 공통 무대 렌더러 */
  const renderInteractiveStage = (
    containerStyle: React.CSSProperties,
    opts?: { darkStage?: boolean; pinBg?: string; pinColor?: string; showFloorLine?: boolean; extraBackdrop?: React.ReactNode }
  ) => {
    const darkStage = Boolean(opts?.darkStage);
    const pinBg = opts?.pinBg || theme.primary;
    const pinColor = opts?.pinColor || '#FFFFFF';
    const showFloorLine = opts?.showFloorLine !== false;

    return (
      <div
        ref={stageRef}
        onClick={() => interactive && onSelectPkgItem?.(null)}
        style={{
          position: 'relative',
          overflow: 'hidden',
          display: items.length === 0 ? 'flex' : 'block',
          alignItems: 'center',
          justifyContent: 'center',
          ...containerStyle,
        }}
      >
        {opts?.extraBackdrop}

        {showFloorLine && (
          <div
            style={{
              position: 'absolute',
              left: '5%',
              right: '5%',
              bottom: '11%',
              height: '1.5px',
              background: darkStage ? 'rgba(255,255,255,0.22)' : lineColor,
              pointerEvents: 'none',
            }}
          />
        )}

        {items.length === 0 ? (
          thumbnailMode ? (
            <ThumbnailPackageSilhouette dark={darkStage} primary={theme.primary} accent={theme.accent} />
          ) : (
            <EmptyProductStagePrompt
              interactive={interactive}
              thumbnailMode={false}
              dark={darkStage}
              accentColor={theme.accent}
              label="좌측 세트 품목 추가란에 모델코드를 입력해 [+ AI 실사 추가]를 누르거나 사진을 올려주세요 (터치 드래그·크기조절 지원)"
            />
          )
        ) : (
          sortedByZ.map((it: PackageStageItem) => {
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
                    background: pinBg,
                    color: pinColor,
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '13px',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.24)',
                    pointerEvents: 'none',
                  }}
                >
                  {origIdx + 1}
                </span>

                {it.customImg ? (
                  <img
                    data-pop-role="product-img"
                    src={it.customImg}
                    alt={it.cat || it.model}
                    draggable={false}
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: '305px',
                      objectFit: 'contain',
                      transform: it.flip ? 'scaleX(-1)' : undefined,
                      filter: darkStage
                        ? 'drop-shadow(0 20px 28px rgba(0,0,0,0.52))'
                        : 'drop-shadow(0 16px 22px rgba(0,0,0,0.22))',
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
                      border: `2px dashed ${darkStage ? 'rgba(255,255,255,0.35)' : lineColor}`,
                      background: darkStage ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.86)',
                      textAlign: 'center',
                      fontSize: '13px',
                      fontWeight: 800,
                      color: darkStage ? '#F8FAFC' : subColor,
                      pointerEvents: 'none',
                    }}
                  >
                    <div>{it.cat || '품목'}</div>
                    <div style={{ fontSize: '11.5px', fontWeight: 900, color: darkStage ? '#FDE68A' : theme.accent, marginTop: '3px' }}>
                      {it.model}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    width: '82%',
                    height: '14px',
                    marginTop: '-4px',
                    background: darkStage
                      ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 72%)'
                      : 'radial-gradient(ellipse at center, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 72%)',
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
  };

  /* ═══════════════════════════════════════════════════════════════════
     [시안 B] 컬러월 아키텍처 쇼룸 (진한 시즌 컬러 뒷배경 무대 + 플로팅 화이트 데크)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const stageEl = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '255px' : '295px',
        margin: isWide ? '0' : '10px 0',
        borderRadius: '24px',
        background: `linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 74%, rgba(255,255,255,0.92) 74%, #FFFFFF 100%)`,
        border: '1.5px solid rgba(255,255,255,0.24)',
        boxShadow: '0 22px 44px rgba(15,23,42,0.20)',
      },
      {
        darkStage: true,
        pinBg: theme.accent,
        pinColor: '#FFFFFF',
        showFloorLine: false,
        extraBackdrop: (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              top: '38%',
              width: '480px',
              height: '320px',
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 72%)`,
              pointerEvents: 'none',
            }}
          />
        ),
      }
    );

    return (
      <article
        className="store-pop-artboard"
        style={{ ...baseBoardStyle, background: '#FFFFFF', color: '#0F172A' }}
      >
        <div
          aria-hidden="true"
          style={
            isWide
              ? {
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(135deg, ${theme.primary} 0%, #0B111E 62%, ${theme.primary} 100%)`,
                  zIndex: 0,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: '56%',
                  background: `linear-gradient(165deg, ${theme.primary} 0%, #0A0F1C 72%, ${theme.primary} 100%)`,
                  zIndex: 0,
                }
          }
        >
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

        {renderMasthead(`${theme.en} · SHOWROOM PACKAGE`, {
          darkBg: true,
          rightColor: '#FDE68A',
          noBorder: true,
        })}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 46px 14px' : '16px 46px 16px',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: theme.accent,
                    color: '#FFFFFF',
                    fontSize: '14.5px',
                    fontWeight: 900,
                    padding: '5px 14px',
                    borderRadius: '99px',
                  }}
                >
                  {modeBadgeLabel}
                </span>
                <span
                  {...makeEdProps('pkg', 'subKicker')}
                  style={{ fontSize: '16px', fontWeight: 800, color: '#FDE68A' }}
                >
                  {pk.subKicker}
                </span>
              </div>
              <h1
                data-pop-role="headline"
                {...makeEdProps('pkg', 'title')}
                style={{
                  fontSize: `${calcHeadlineFontPx(pk.title, isWide ? 36 : 46, 26)}px`,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: '-0.042em',
                  color: '#FFFFFF',
                }}
              >
                {pk.title}
              </h1>
            </div>
            {!isWide && (
              <div style={{ textAlign: 'right', fontSize: '13.5px', fontWeight: 800, color: 'rgba(255,255,255,0.78)' }}>
                행사기간
                <br />
                <b {...makeEdProps('pkg', 'period')} style={{ color: '#FFFFFF' }}>
                  {pk.period}
                </b>
              </div>
            )}
          </div>

          {isWide ? (
            <div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>
              {stageEl}
            </div>
          ) : (
            stageEl
          )}

          <div
            style={
              isWide
                ? {
                    gridColumn: 1,
                    gridRow: 2,
                    background: 'rgba(255,255,255,0.96)',
                    borderRadius: '18px',
                    padding: '12px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    justifyContent: 'center',
                  }
                : { marginTop: '4px' }
            }
          >
            {previewItems.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '7px',
                  marginBottom: '8px',
                }}
              >
                {previewItems.map((it, idx) => (
                  <span
                    key={it.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: theme.surfaceTint,
                      border: '1px solid #CBD5E1',
                      borderRadius: '99px',
                      padding: '4px 12px',
                      fontSize: '13px',
                      fontWeight: 800,
                      color: '#0F172A',
                    }}
                  >
                    <b
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        background: theme.primary,
                        color: '#FFFFFF',
                        fontSize: '10.5px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {idx + 1}
                    </b>
                    <span>{it.cat}</span>
                    {isSub && it.subPeriod && (
                      <span style={{ fontSize: '11px', fontWeight: 900, color: '#1D4ED8', background: '#EFF6FF', padding: '1px 6px', borderRadius: '99px' }}>
                        {it.subPeriod}개월
                      </span>
                    )}
                    {it.model && (
                      <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: theme.accent, fontWeight: 900 }}>
                        {it.model}
                      </code>
                    )}
                  </span>
                ))}
              </div>
            )}

            {hasBridge && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: pk.showCardBenefit && pk.showPreedBenefit ? '1fr 1fr' : '1fr',
                  gap: '10px',
                  marginBottom: isWide ? 0 : '8px',
                }}
              >
                {pk.showCardBenefit && (
                  <div
                    style={{
                      background: '#F8FAFC',
                      borderRadius: '12px',
                      border: '1.5px solid #CBD5E1',
                      borderLeft: `5px solid ${theme.accent}`,
                      padding: '8px 13px',
                    }}
                  >
                    <div {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ fontSize: '12px', fontWeight: 900, color: theme.accent }}>
                      {effectiveCardBenefitTitle}
                    </div>
                    <div {...makeEdProps('pkg', 'cardBenefitDesc')} style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginTop: '2px', lineHeight: 1.3, wordBreak: 'keep-all' }}>
                      {effectiveCardBenefitDesc}
                    </div>
                  </div>
                )}
                {pk.showPreedBenefit && (
                  <div
                    style={{
                      background: '#F8FAFC',
                      borderRadius: '12px',
                      border: '1.5px solid #CBD5E1',
                      borderLeft: `5px solid ${theme.gold}`,
                      padding: '8px 13px',
                    }}
                  >
                    <div {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ fontSize: '12px', fontWeight: 900, color: '#B45309' }}>
                      {effectivePreedBenefitTitle}
                    </div>
                    <div {...makeEdProps('pkg', 'preedBenefitDesc')} style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginTop: '2px', lineHeight: 1.3, wordBreak: 'keep-all' }}>
                      {effectivePreedBenefitDesc}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            style={{
              ...(isWide
                ? {
                    gridColumn: '1 / 3',
                    gridRow: 3,
                    background: '#FFFFFF',
                    borderRadius: '18px',
                    padding: '12px 24px',
                  }
                : {
                    paddingTop: '10px',
                    borderTop: `3px solid ${theme.primary}`,
                  }),
              display: 'grid',
              gridTemplateColumns: '1fr auto 1.35fr',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '13px', color: '#64748B', fontWeight: 800 }}>
                {basePriceLabel}
              </small>
              {dispBaseNum ? (
                <s
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '23px',
                    fontWeight: 800,
                    color: '#475569',
                    marginTop: '1px',
                  }}
                >
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
                </s>
              ) : (
                <span
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{ display: 'block', fontSize: '16px', fontWeight: 700, color: '#94A3B8', marginTop: '2px' }}
                >
                  {interactive ? '합산 기준가 입력' : '-'}
                </span>
              )}
              {renderContractPrincipalLine(false)}
            </div>

            {renderCenterBenefitBox()}

            {renderHeroNetPriceZone({
              darkBgDeck: false,
              heroColor: theme.accent,
              unitColor: '#0F172A',
              labelColor: theme.primary,
              maxHeroPx: isWide ? 62 : 76,
            })}

            {pk.condNote && (
              <div
                {...makeEdProps('pkg', 'condNote')}
                style={{
                  gridColumn: '1 / -1',
                  paddingTop: '6px',
                  borderTop: '1px dashed #CBD5E1',
                  fontSize: '13px',
                  color: '#475569',
                  fontWeight: 700,
                }}
              >
                ※ {pk.condNote}
              </div>
            )}
          </div>
        </div>

        {renderFooter(footerPrefix, isWide)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 노박스 에디토리얼 룩북 (무박스 대형 타이포 + 오픈 플로어 + 빅 넘버)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const openStage = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '255px' : '295px',
        margin: isWide ? '0' : '8px 0',
        background: 'transparent',
      },
      {
        darkStage: false,
        pinBg: inkColor,
        pinColor: '#FFFFFF',
        showFloorLine: true,
        extraBackdrop: (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: '520px',
              height: '320px',
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.surfaceTint} 0%, ${theme.aura} 45%, rgba(255,255,255,0) 72%)`,
              pointerEvents: 'none',
            }}
          />
        ),
      }
    );

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {ornamentLayer}
        {renderMasthead(`${theme.en} · EDITORIAL LOOKBOOK`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 50px 14px' : '22px 50px 18px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '46% 54%' : undefined,
            gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
            gap: isWide ? '10px 30px' : undefined,
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '15px',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  color: theme.accent,
                  textTransform: 'uppercase',
                }}
              >
                {modeBadgeLabel}
              </span>
              <span
                {...makeEdProps('pkg', 'period')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '14.5px', fontWeight: 800, color: subColor }}
              >
                {pk.period}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('pkg', 'title')}
              style={{
                fontSize: `${calcHeadlineFontPx(pk.title, isWide ? 40 : 52, 26)}px`,
                fontWeight: 900,
                lineHeight: 1.03,
                letterSpacing: '-0.048em',
                color: inkColor,
                marginTop: '8px',
                wordBreak: 'keep-all',
              }}
            >
              {pk.title}
            </h1>

            <div
              {...makeEdProps('pkg', 'subKicker')}
              style={{ fontSize: '18px', fontWeight: 700, color: subColor, marginTop: '6px' }}
            >
              {pk.subKicker}
            </div>
          </div>

          {isWide ? (
            <div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>
              {openStage}
            </div>
          ) : (
            openStage
          )}

          <div
            style={
              isWide
                ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '8px' }
                : { marginBottom: '10px' }
            }
          >
            {previewItems.length > 0 && (
              <div
                style={{
                  paddingTop: '8px',
                  paddingBottom: '8px',
                  borderTop: `1.5px solid ${inkColor}`,
                  borderBottom: `1px solid ${lineColor}`,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '7px 16px',
                }}
              >
                {previewItems.map((it, idx) => (
                  <div key={it.id} style={{ display: 'inline-flex', alignItems: 'baseline', gap: '5px', fontSize: '14px' }}>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 900, color: theme.accent }}>
                      0{idx + 1}
                    </span>
                    <b style={{ fontWeight: 900, color: inkColor }}>{it.cat}</b>
                    {isSub && it.subPeriod && (
                      <span style={{ fontSize: '11.5px', fontWeight: 900, color: theme.accent }}>
                        ({it.subPeriod}개월)
                      </span>
                    )}
                    {it.model && (
                      <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: subColor }}>
                        {it.model}
                      </code>
                    )}
                  </div>
                ))}
              </div>
            )}

            {hasBridge && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: pk.showCardBenefit && pk.showPreedBenefit ? '1fr 1fr' : '1fr',
                  gap: '14px',
                  paddingTop: '8px',
                }}
              >
                {pk.showCardBenefit && (
                  <div>
                    <div {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ fontSize: '12px', fontWeight: 900, color: theme.accent }}>
                      — {effectiveCardBenefitTitle}
                    </div>
                    <div {...makeEdProps('pkg', 'cardBenefitDesc')} style={{ fontSize: '13px', fontWeight: 700, color: inkColor, marginTop: '2px', lineHeight: 1.3, wordBreak: 'keep-all' }}>
                      {effectiveCardBenefitDesc}
                    </div>
                  </div>
                )}
                {pk.showPreedBenefit && (
                  <div>
                    <div {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ fontSize: '12px', fontWeight: 900, color: theme.primary }}>
                      — {effectivePreedBenefitTitle}
                    </div>
                    <div {...makeEdProps('pkg', 'preedBenefitDesc')} style={{ fontSize: '13px', fontWeight: 700, color: inkColor, marginTop: '2px', lineHeight: 1.3, wordBreak: 'keep-all' }}>
                      {effectivePreedBenefitDesc}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            style={{
              ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
              paddingTop: '12px',
              borderTop: `3.5px solid ${inkColor}`,
              display: 'grid',
              gridTemplateColumns: '1fr auto 1.35fr',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: subColor }}>
                {basePriceLabel}
              </small>
              {dispBaseNum && (
                <div
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    fontSize: '21px',
                    fontWeight: 800,
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                    marginTop: '2px',
                  }}
                >
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
                </div>
              )}
              {renderContractPrincipalLine(false)}
              {pk.condNote && (
                <div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '12.5px', fontWeight: 600, color: subColor, marginTop: '3px' }}>
                  ※ {pk.condNote}
                </div>
              )}
            </div>

            {renderCenterBenefitBox({ lightCard: !isDark })}

            {renderHeroNetPriceZone({
              darkBgDeck: isDark,
              heroColor: theme.accent,
              unitColor: inkColor,
              labelColor: theme.primary,
              maxHeroPx: isWide ? 68 : 82,
            })}
          </div>
        </div>

        {renderFooter(footerPrefix, false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 마스터 스플릿 견적형 (상단 풀배너 + 하단 좌·우 2단 견적 비교 보드)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const splitStage = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '240px' : '280px',
        background: '#FFFFFF',
        borderRadius: '20px',
        border: '1.5px solid #CBD5E1',
      },
      {
        darkStage: false,
        pinBg: theme.accent,
        pinColor: '#FFFFFF',
        showFloorLine: true,
      }
    );

    return (
      <article
        className="store-pop-artboard"
        style={{ ...baseBoardStyle, background: '#F8FAFC', color: '#0F172A' }}
      >
        <header
          style={{
            background: `linear-gradient(100deg, ${theme.primary} 0%, ${theme.accent} 140%)`,
            color: '#FFFFFF',
            padding: isWide ? '16px 46px' : '22px 46px 20px',
            borderBottom: `4px solid ${theme.gold}`,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <HimartOfficialCiSvg white heightPx={24} />
              <span
                {...makeEdProps('store', 'branchName')}
                style={{ fontSize: '17.5px', fontWeight: 900, paddingLeft: '10px', borderLeft: '1.5px solid rgba(255,255,255,0.4)' }}
              >
                {spec.store.branchName}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  background: '#FFE600',
                  color: '#0F172A',
                  fontSize: '14px',
                  fontWeight: 900,
                  padding: '5px 14px',
                  borderRadius: '99px',
                }}
              >
                {modeBadgeLabel}
              </span>
              <span {...makeEdProps('pkg', 'period')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 800, color: 'rgba(255,255,255,0.9)' }}>
                {pk.period}
              </span>
            </div>
          </div>

          <div {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '16px', fontWeight: 800, color: '#FDE68A' }}>
            {pk.subKicker}
          </div>
          <h1
            data-pop-role="headline"
            {...makeEdProps('pkg', 'title')}
            style={{
              fontSize: `${calcHeadlineFontPx(pk.title, isWide ? 34 : 44, 26)}px`,
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: '-0.04em',
              marginTop: '4px',
            }}
          >
            {pk.title}
          </h1>
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '12px 44px' : '16px 42px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {splitStage}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isWide ? '52% 48%' : '50% 50%',
              borderRadius: '20px',
              overflow: 'hidden',
              border: `2.5px solid ${theme.primary}`,
              background: '#FFFFFF',
              boxShadow: '0 14px 32px rgba(15,23,42,0.10)',
            }}
          >
            {/* 좌측: 구성 명세 & 카드/프리드 체크 내역 */}
            <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 900, letterSpacing: '0.06em', color: theme.accent, marginBottom: '5px' }}>
                  PACKAGE SPECIFICATION · 구성 및 혜택
                </div>
                {previewItems.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', marginBottom: '7px' }}>
                    {previewItems.map((it, idx) => (
                      <span key={it.id} style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B' }}>
                        <b style={{ color: theme.accent, marginRight: '3px' }}>{idx + 1}.</b>
                        {it.cat}
                        {isSub && it.subPeriod ? `(${it.subPeriod}개월)` : ''}
                      </span>
                    ))}
                  </div>
                )}

                {pk.showCardBenefit && (
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#334155', paddingTop: '5px', borderTop: '1px dashed #E2E8F0', lineHeight: 1.32, wordBreak: 'keep-all' }}>
                    <b {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ color: '#1B64DA', marginRight: '5px' }}>
                      [{effectiveCardBenefitTitle}]
                    </b>
                    <span {...makeEdProps('pkg', 'cardBenefitDesc')}>{effectiveCardBenefitDesc}</span>
                  </div>
                )}
                {pk.showPreedBenefit && (
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#334155', paddingTop: '4px', lineHeight: 1.32, wordBreak: 'keep-all' }}>
                    <b {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ color: '#B45309', marginRight: '5px' }}>
                      [{effectivePreedBenefitTitle}]
                    </b>
                    <span {...makeEdProps('pkg', 'preedBenefitDesc')}>{effectivePreedBenefitDesc}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {hasSubPrincipalInfo && (
                  <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
                    계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
                  </div>
                )}
                {pk.condNote && (
                  <div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748B' }}>
                    ※ {pk.condNote}
                  </div>
                )}
              </div>
            </div>

            {/* 우측: 2단 분리 혜택 + 최종 구간별 체감가 볼트 */}
            <div
              style={{
                background: theme.primary,
                color: '#FFFFFF',
                padding: '14px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'right',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                {renderCenterBenefitBox({ compact: true })}
                {dispBaseNum && (
                  <s {...makeEdProps('pkg', 'baseTotal')} style={{ fontSize: '15px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap' }}>
                    {isSub ? `월 ${dispBaseNum}만` : `${dispBaseNum}만원`}
                  </s>
                )}
              </div>

              {renderHeroNetPriceZone({
                darkBgDeck: true,
                heroColor: '#FFE600',
                unitColor: '#FFFFFF',
                labelColor: '#FFE600',
                maxHeroPx: isWide ? 56 : 64,
                compactVault: true,
              })}
            </div>
          </div>
        </div>

        {renderFooter(footerPrefix, false)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 A] 클래식 큐레이션 쇼룸
     ═══════════════════════════════════════════════════════════════════ */
  const classicStage = renderInteractiveStage(
    {
      flex: 1,
      minHeight: isWide ? '255px' : '295px',
      margin: isWide ? '0' : '10px 0',
      borderRadius: '22px',
      background: isDark
        ? `linear-gradient(180deg, ${theme.surfaceTint} 0%, rgba(255,255,255,0.06) 86%, rgba(255,255,255,0.12) 100%)`
        : `linear-gradient(180deg, #FFFFFF 0%, ${theme.surfaceTint} 84%, rgba(15,23,42,0.07) 100%)`,
      border: `1.5px solid ${lineColor}`,
      boxShadow: 'inset 0 2px 20px rgba(0,0,0,0.03)',
    },
    {
      darkStage: isDark,
      pinBg: isDark ? theme.gold : theme.primary,
      pinColor: isDark ? '#111827' : '#FFFFFF',
      showFloorLine: true,
    }
  );

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      <div
        style={{
          height: '8px',
          width: '100%',
          background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.gold} 50%, ${theme.accent} 100%)`,
          flexShrink: 0,
        }}
      />
      {ornamentLayer}
      {renderMasthead(`${theme.en} · ${isSub ? 'SUBSCRIPTION SET' : 'CURATED LIVING SET'}`)}

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          padding: isWide ? '14px 46px 14px' : '20px 48px 16px',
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
                  background: theme.primary,
                  color: '#FFFFFF',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  padding: '4px 13px',
                  borderRadius: '99px',
                }}
              >
                {modeBadgeLabel}
              </span>
              <span
                {...makeEdProps('pkg', 'subKicker')}
                style={{
                  fontSize: '16.5px',
                  fontWeight: 800,
                  color: isDark ? theme.gold : theme.accent,
                }}
              >
                {pk.subKicker}
              </span>
            </div>
            <h1
              data-pop-role="headline"
              {...makeEdProps('pkg', 'title')}
              style={{
                fontSize: `${calcHeadlineFontPx(pk.title, isWide ? 34 : 42, 26)}px`,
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
                color: subColor,
              }}
            >
              행사기간
              <br />
              <b {...makeEdProps('pkg', 'period')} style={{ color: inkColor }}>
                {pk.period}
              </b>
            </div>
          )}
        </div>

        {isWide ? (
          <div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>
            {classicStage}
          </div>
        ) : (
          classicStage
        )}

        <div
          style={
            isWide
              ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'flex-end' }
              : undefined
          }
        >
          {previewItems.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isWide ? '1fr' : '1fr 1fr',
                gap: '6px 18px',
                padding: '10px 15px',
                background: surfaceBg,
                borderRadius: '14px',
                border: `1.5px solid ${lineColor}`,
                marginBottom: isWide ? 0 : '8px',
              }}
            >
              {previewItems.map((it, idx) => (
                <div
                  key={it.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '3px 0',
                    borderBottom: `1px dashed ${lineColor}`,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: isDark ? theme.gold : inkColor,
                      color: isDark ? '#111827' : '#FFFFFF',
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
                      fontSize: '13.5px',
                      fontWeight: 700,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <b style={{ fontWeight: 900, marginRight: '6px' }}>{it.cat}</b>
                    {isSub && it.subPeriod && (
                      <span style={{ fontSize: '11.5px', fontWeight: 900, color: isDark ? theme.gold : '#1D4ED8', marginRight: '6px' }}>
                        {it.subPeriod}개월
                      </span>
                    )}
                    <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: subColor }}>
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
                marginBottom: isWide ? 0 : '8px',
              }}
            >
              {pk.showCardBenefit && (
                <div
                  style={{
                    background: surfaceBg,
                    borderRadius: '12px',
                    border: `1.5px solid ${lineColor}`,
                    borderLeft: '5px solid #1B64DA',
                    padding: '9px 13px',
                  }}
                >
                  <div
                    {...makeEdProps('pkg', 'cardBenefitTitle')}
                    style={{
                      fontSize: '12px',
                      fontWeight: 900,
                      color: isDark ? '#93C5FD' : '#1B64DA',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {effectiveCardBenefitTitle}
                  </div>
                  <div
                    {...makeEdProps('pkg', 'cardBenefitDesc')}
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: inkColor,
                      marginTop: '2px',
                      lineHeight: 1.3,
                      wordBreak: 'keep-all',
                    }}
                  >
                    {effectiveCardBenefitDesc}
                  </div>
                </div>
              )}
              {pk.showPreedBenefit && (
                <div
                  style={{
                    background: surfaceBg,
                    borderRadius: '12px',
                    border: `1.5px solid ${lineColor}`,
                    borderLeft: '5px solid #D97706',
                    padding: '9px 13px',
                  }}
                >
                  <div
                    {...makeEdProps('pkg', 'preedBenefitTitle')}
                    style={{
                      fontSize: '12px',
                      fontWeight: 900,
                      color: isDark ? theme.gold : '#B45309',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {effectivePreedBenefitTitle}
                  </div>
                  <div
                    {...makeEdProps('pkg', 'preedBenefitDesc')}
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: inkColor,
                      marginTop: '2px',
                      lineHeight: 1.3,
                      wordBreak: 'keep-all',
                    }}
                  >
                    {effectivePreedBenefitDesc}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div
          style={{
            ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
            background: `linear-gradient(135deg, ${theme.primary} 0%, #14161D 100%)`,
            color: '#FFFFFF',
            borderRadius: '18px',
            padding: isWide ? '14px 24px' : '16px 26px',
            display: 'grid',
            gridTemplateColumns: '1fr auto 1.35fr',
            alignItems: 'center',
            gap: '14px',
            boxShadow: '0 16px 34px rgba(15,23,42,0.16)',
          }}
        >
          <div>
            <small style={{ display: 'block', fontSize: '13px', color: 'rgba(255,255,255,0.75)', fontWeight: 700 }}>
              {basePriceLabel}
            </small>
            {dispBaseNum ? (
              <s
                {...makeEdProps('pkg', 'baseTotal')}
                style={{
                  display: 'block',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '23px',
                  fontWeight: 800,
                  color: 'rgba(255,255,255,0.85)',
                  marginTop: '1px',
                }}
              >
                {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
              </s>
            ) : (
              <span
                {...makeEdProps('pkg', 'baseTotal')}
                style={{
                  display: 'block',
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.45)',
                  marginTop: '2px',
                }}
              >
                {interactive ? '합산 기준가 입력' : '-'}
              </span>
            )}
            {renderContractPrincipalLine(true)}
          </div>

          {renderCenterBenefitBox()}

          {renderHeroNetPriceZone({
            darkBgDeck: true,
            heroColor: '#FACC15',
            unitColor: '#FFFFFF',
            labelColor: '#FACC15',
            maxHeroPx: isWide ? 60 : 72,
          })}

          {pk.condNote && (
            <div
              {...makeEdProps('pkg', 'condNote')}
              style={{
                gridColumn: '1 / -1',
                paddingTop: '7px',
                borderTop: '1px solid rgba(255,255,255,0.18)',
                fontSize: '13px',
                color: 'rgba(255,255,255,0.88)',
                fontWeight: 600,
              }}
            >
              ※ {pk.condNote}
            </div>
          )}
        </div>
      </div>

      {renderFooter(footerPrefix, false)}
    </article>
  );
};
