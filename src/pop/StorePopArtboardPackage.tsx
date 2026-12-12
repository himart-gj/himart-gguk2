import React from 'react';
import { ensureReadableTextOnBg, isMeaningfulPopValue } from './storePopPaletteAndTypo';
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
        paddingBottom: '16px',
        zIndex: 2,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            background: primary,
            color: '#FFFFFF',
            fontSize: '11.5px',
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
            width: '180px',
            height: '116px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
            border: '4px solid #1E293B',
            boxShadow: '0 16px 26px rgba(0,0,0,0.22)',
          }}
        />
        <div style={{ width: '52px', height: '7px', background: '#475569', borderRadius: '0 0 4px 4px' }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            background: accent,
            color: '#FFFFFF',
            fontSize: '11.5px',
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
            width: '116px',
            height: '210px',
            borderRadius: '12px',
            background: cardBg,
            border: stroke,
            boxShadow: '0 18px 28px rgba(0,0,0,0.20)',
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

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span
          style={{
            marginBottom: '6px',
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            background: primary,
            color: '#FFFFFF',
            fontSize: '11.5px',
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
            width: '98px',
            height: '198px',
            borderRadius: '12px',
            background: cardBg,
            border: stroke,
            boxShadow: '0 18px 28px rgba(0,0,0,0.20)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '12px 0',
          }}
        >
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: `5px solid ${primary}`, opacity: 0.75 }} />
          <div style={{ width: '76%', height: '4px', background: accent, borderRadius: '2px' }} />
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: `5px solid ${primary}`, opacity: 0.75 }} />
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
    renderTicketNotches,
  } = ctx;

  const variant = spec.packageVariant || 'A';
  const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * ctx.titleScale;
  const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * ctx.priceScale;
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
      ? `${isSub ? '매월 -' : '-'}${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
      : isSub
      ? '다품목 구독 특별혜택'
      : '다품목 세트 특별혜택');

  const subCalc = computePackageSubCalculation(pk);
  const subPeriodLabel = subCalc.periodBadgeLabel;

  const modeBadgeLabel = isSub
    ? `다품목 구독 · ${subPeriodLabel}${items.length > 0 ? ` · ${items.length}품목` : ''}`
    : `스페셜 세트${items.length > 0 ? ` · ${items.length}품목` : ''}`;
  const basePriceLabel = isSub ? '월 기본 구독료 합산' : '단품 합산 기준가';
  const saveTitleLabel = isSub
    ? subCalc.totalHiPlusAccounts > 0
      ? `Hi구독플러스 ${subCalc.totalHiPlusAccounts}구좌 혜택`
      : '구독 결합 혜택'
    : '세트 특별 혜택';
  const finalPriceLabel = isSub
    ? subCalc.isMixedPeriod
      ? '구간별 맞춤 월 체감가 (36·60개월)'
      : `${subPeriodLabel} 약정 · 월 통합 체감가`
    : '세트 최종 혜택 행사가';
  const footerPrefix = isSub ? '구독 패키지 상담' : '세트 전담 상담';

  // 카드 혜택 & 프리드 만기환급 문구 정규화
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

  // 하단 가운데 혜택 2단 분리 여부 (위: 제휴카드 혜택 / 아래: 프리드지원금 혜택)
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
          { id: 't1', cat: '대형 올레드 TV', model: '77형 주력', subPeriod: 60 },
          { id: 't2', cat: '4도어 냉장고', model: '1등급', subPeriod: 60 },
          { id: 't3', cat: '원바디 세탁건조기', model: '25kg', subPeriod: 36 },
        ]
      : [];

  const hasSubCard = Boolean(
    pk.showCardBenefit &&
      (subCalc.rawCardMonthlyDiscountWon > 0 || isMeaningfulPopValue(pk.cardBenefitDesc) || thumbnailMode)
  );
  const hasSubPreed = Boolean(
    pk.showPreedBenefit &&
      (subCalc.hiPlusMonthlySupportWon > 0 || isMeaningfulPopValue(pk.preedBenefitDesc) || thumbnailMode)
  );
  const hasGenCard = Boolean(pk.showCardBenefit && isMeaningfulPopValue(pk.cardBenefitDesc));
  const hasGenPreed = Boolean(pk.showPreedBenefit && isMeaningfulPopValue(pk.preedBenefitDesc));
  const hasBridge = isSub ? hasSubCard || hasSubPreed : hasGenCard || hasGenPreed;
  const cleanCondNote = (pk.condNote || '').replace(/^[※*\s]+/, '').trim();

  /** 하단 가운데 혜택 금액 박스 (세트 할인액 또는 제휴카드 혜택 / 프리드지원금 혜택 2단 대형 표기) */
  const renderCenterBenefitBox = (opts?: { compact?: boolean; lightCard?: boolean }) => {
    const compact = Boolean(opts?.compact);
    const lightCard = Boolean(opts?.lightCard);

    if (!useSplitSubBenefitCenter) {
      return (
        <div
          style={{
            background: theme.accent,
            color: '#FFFFFF',
            padding: compact ? '8px 14px' : '11px 20px',
            borderRadius: compact ? '10px' : '14px',
            textAlign: 'center',
            boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
          }}
        >
          {!compact && (
            <small style={{ display: 'block', fontSize: '12px', fontWeight: 800, opacity: 0.92 }}>
              {saveTitleLabel}
            </small>
          )}
          <b
            style={{
              fontFamily: 'Inter, Pretendard, sans-serif',
              fontSize: compact ? '17px' : '23px',
              fontWeight: 900,
              whiteSpace: 'nowrap',
              letterSpacing: '-0.02em',
            }}
          >
            {saveTxt}
          </b>
        </div>
      );
    }

    const boxBg = lightCard ? '#F8FAFC' : theme.accent;
    const boxColor = lightCard ? '#0F172A' : '#FFFFFF';
    const boxBorder = lightCard ? `2px solid ${theme.accent}` : 'none';
    const dividerBorder = lightCard
      ? '1px dashed #CBD5E1'
      : '1px dashed rgba(255,255,255,0.36)';

    return (
      <div
        style={{
          background: boxBg,
          color: boxColor,
          border: boxBorder,
          padding: compact ? '8px 13px' : '10px 16px',
          borderRadius: compact ? '10px' : '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: compact ? '4px' : '6px',
          minWidth: compact ? '178px' : '212px',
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
                fontSize: compact ? '11.5px' : '13px',
                fontWeight: 800,
                opacity: lightCard ? 0.88 : 0.95,
              }}
            >
              제휴카드 혜택
            </span>
            <b
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compact ? '15.5px' : '18px',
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
                fontSize: compact ? '11.5px' : '13px',
                fontWeight: 800,
                opacity: lightCard ? 0.88 : 0.95,
              }}
            >
              프리드지원금 혜택
            </span>
            <b
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compact ? '15.5px' : '18px',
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

  /** 좌측 기준가 하단 계약금(약정 원금 합계) 컴팩트 라인 */
  const renderContractPrincipalLine = (darkBgDeck: boolean) => {
    if (!hasSubPrincipalInfo) return null;
    return (
      <div
        style={{
          marginTop: '3px',
          fontSize: '12px',
          fontWeight: 800,
          color: darkBgDeck ? 'rgba(255,255,255,0.85)' : '#475569',
          fontFamily: 'Inter, Pretendard, sans-serif',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
      </div>
    );
  };

  /** 우측 월 체감가 하단 총 체감가 원금 컴팩트 라인 */
  const renderTotalNetPrincipalLine = (darkBgDeck: boolean) => {
    if (!hasSubPrincipalInfo) return null;
    return (
      <div
        style={{
          marginTop: '3px',
          fontSize: '12px',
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

  /** 우측 초대형 히어로 가격 존 ("얼마야"가 멀리서도 한눈에 꽂히도록 대폭 확대) */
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
      const p1Base = compactVault ? (isWide ? 52 : 60) : isWide ? 58 : 70;
      const p1FontPx = Math.max(12, Math.round(calcHeroPriceFontPx(p1ManStr, p1Base, 14) * priceSectorScale));
      const p2FontPx = compactVault ? (isWide ? 28 : 32) : isWide ? 32 : 38;
      return (
        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          {/* 1구간: 1~36개월 초대형 강조 */}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px', whiteSpace: 'nowrap' }}>
            <span
              style={{
                fontSize: '12.5px',
                fontWeight: 900,
                padding: '3px 9px',
                borderRadius: '99px',
                background: darkBgDeck ? 'rgba(255,255,255,0.2)' : '#EFF6FF',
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
                  fontSize: `${Math.round(p1FontPx * 0.64)}px`,
                  fontWeight: 900,
                  color: darkBgDeck ? '#6EE7B7' : '#0F766E',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                월 0원 (+월 {formatWonToManwonStr(subCalc.phase1SurplusWon)}만 입금)
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: '4px', color: heroColor }}>
                <span style={{ fontSize: '23px', fontWeight: 900, color: unitColor }}>월</span>
                <span
                  data-pop-role="hero-price"
                  {...makeEdProps('pkg', 'finalTotal')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${p1FontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.88,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {p1ManStr}
                </span>
                <span style={{ fontSize: '23px', fontWeight: 900, color: unitColor }}>만원</span>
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
                background: darkBgDeck ? 'rgba(16,185,129,0.28)' : '#F0FDFA',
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
                <span style={{ fontSize: '17px', fontWeight: 900, color: unitColor }}>월</span>
                <span
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: `${p2FontPx}px`,
                    fontWeight: 900,
                    lineHeight: 0.92,
                    letterSpacing: '-0.042em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {p2ManStr}
                </span>
                <span style={{ fontSize: '17px', fontWeight: 900, color: unitColor }}>만원</span>
              </span>
            )}
          </div>

          {renderTotalNetPrincipalLine(darkBgDeck)}
        </div>
      );
    }

    if (isSub && subCalc.phase1SurplusWon > 0) {
      return (
        <div style={{ textAlign: 'right' }}>
          <small style={{ display: 'block', fontSize: '15px', fontWeight: 900, color: labelColor }}>
            {finalPriceLabel}
          </small>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px', marginTop: '2px', whiteSpace: 'nowrap' }}>
            <span
              data-pop-role="hero-price"
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: compactVault ? '52px' : '64px',
                fontWeight: 900,
                lineHeight: 0.9,
                color: darkBgDeck ? '#6EE7B7' : '#0F766E',
              }}
            >
              월 0원
            </span>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 900,
                padding: '4px 11px',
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

    const heroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum, maxHeroPx, 14) * priceSectorScale));
    const unitPx = compactVault ? (isWide ? 28 : 32) : isWide ? 32 : 36;

    return (
      <div style={{ textAlign: 'right' }}>
        <small style={{ display: 'block', fontSize: '15.5px', fontWeight: 900, color: labelColor, marginBottom: '2px' }}>
          {finalPriceLabel}
        </small>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: heroColor }}>
          {isSub && showPriceUnit && (
            <span style={{ fontSize: `${unitPx}px`, fontWeight: 900, color: unitColor, marginRight: '3px' }}>
              월
            </span>
          )}
          <span
            data-pop-role="hero-price"
            {...makeEdProps('pkg', 'finalTotal')}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: hasFinalTotal || thumbnailMode ? `${heroPx}px` : '48px',
              whiteSpace: 'nowrap',
              fontWeight: 900,
              lineHeight: 0.85,
              letterSpacing: '-0.052em',
              fontVariantNumeric: 'tabular-nums',
              opacity: hasFinalTotal || thumbnailMode ? 1 : interactive ? 0.35 : 0,
            }}
          >
            {dispFinalNum}
          </span>
          {showPriceUnit && (
            <span style={{ fontSize: `${unitPx}px`, fontWeight: 900, color: unitColor }}>
              만원
            </span>
          )}
        </div>
        {renderTotalNetPrincipalLine(darkBgDeck)}
      </div>
    );
  };

  /** 세부 구성품 & 카드/프리드 조건은 한눈에 읽히되 부피를 줄여 메인 타이틀·가격이 압도하도록 컴팩트 렌더 */
  const renderCompactItemsAndBenefits = (opts?: { darkTextOnLight?: boolean; hairlineMode?: boolean }) => {
    const hairline = Boolean(opts?.hairlineMode);
    if (previewItems.length === 0 && !hasBridge) return null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {previewItems.length > 0 && (
          <div
            style={
              hairline
                ? {
                    padding: '6px 0',
                    borderTop: `1.5px solid ${inkColor}`,
                    borderBottom: `1px solid ${lineColor}`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '4px 14px',
                  }
                : {
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '5px',
                  }
            }
          >
            {previewItems.map((it, idx) =>
              hairline ? (
                <span key={it.id} style={{ display: 'inline-flex', alignItems: 'baseline', gap: '4px', fontSize: '12.5px' }}>
                  <b style={{ fontFamily: 'Inter, sans-serif', fontWeight: 900, color: theme.accent }}>
                    0{idx + 1}
                  </b>
                  <b style={{ fontWeight: 800, color: inkColor }}>{it.cat}</b>
                  {isSub && it.subPeriod && (
                    <span style={{ fontSize: '11px', fontWeight: 900, color: theme.accent }}>
                      ({it.subPeriod}M)
                    </span>
                  )}
                  {it.model && (
                    <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '11px', color: subColor }}>
                      {it.model}
                    </code>
                  )}
                </span>
              ) : (
                <span
                  key={it.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '99px',
                    padding: '3px 10px',
                    fontSize: '12px',
                    fontWeight: 800,
                    color: '#0F172A',
                  }}
                >
                  <b
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: theme.primary,
                      color: '#FFFFFF',
                      fontSize: '10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {idx + 1}
                  </b>
                  <span>{it.cat}</span>
                  {isSub && it.subPeriod && (
                    <span style={{ fontSize: '10.5px', fontWeight: 900, color: '#1D4ED8' }}>
                      {it.subPeriod}M
                    </span>
                  )}
                  {it.model && (
                    <code style={{ fontFamily: 'Inter, sans-serif', fontSize: '11px', color: '#64748B', fontWeight: 800 }}>
                      {it.model}
                    </code>
                  )}
                </span>
              )
            )}
          </div>
        )}

        {hasBridge && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: pk.showCardBenefit && pk.showPreedBenefit ? '1fr 1fr' : '1fr',
              gap: '8px',
            }}
          >
            {(isSub ? hasSubCard : (pk.showCardBenefit && isMeaningfulPopValue(pk.cardBenefitDesc))) && (
              <div
                style={
                  hairline
                    ? { fontSize: '11.5px', lineHeight: 1.28, color: subColor, fontWeight: 700, wordBreak: 'keep-all' }
                    : {
                        background: surfaceBg,
                        borderRadius: '10px',
                        border: `1px solid ${lineColor}`,
                        borderLeft: `4px solid #1B64DA`,
                        padding: '6px 10px',
                        fontSize: '11.5px',
                        lineHeight: 1.28,
                        wordBreak: 'keep-all',
                      }
                }
              >
                <b {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ color: '#1B64DA', marginRight: '5px', fontWeight: 900 }}>
                  [{effectiveCardBenefitTitle}]
                </b>
                <span {...makeEdProps('pkg', 'cardBenefitDesc')} style={{ color: inkColor, fontWeight: 700 }}>
                  {effectiveCardBenefitDesc}
                </span>
              </div>
            )}
            {(isSub ? hasSubPreed : (pk.showPreedBenefit && isMeaningfulPopValue(pk.preedBenefitDesc))) && (
              <div
                style={
                  hairline
                    ? { fontSize: '11.5px', lineHeight: 1.28, color: subColor, fontWeight: 700, wordBreak: 'keep-all' }
                    : {
                        background: surfaceBg,
                        borderRadius: '10px',
                        border: `1px solid ${lineColor}`,
                        borderLeft: `4px solid #D97706`,
                        padding: '6px 10px',
                        fontSize: '11.5px',
                        lineHeight: 1.28,
                        wordBreak: 'keep-all',
                      }
                }
              >
                <b {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ color: '#B45309', marginRight: '5px', fontWeight: 900 }}>
                  [{effectivePreedBenefitTitle}]
                </b>
                <span {...makeEdProps('pkg', 'preedBenefitDesc')} style={{ color: inkColor, fontWeight: 700 }}>
                  {effectivePreedBenefitDesc}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  /** 4종 시안 공통 터치 드래그·크기조절(↘) 다품목 무대 렌더러 */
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
                    marginBottom: '5px',
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: pinBg,
                    color: pinColor,
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '12px',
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
                      maxHeight: '295px',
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
                      minHeight: '104px',
                      padding: '12px 8px',
                      borderRadius: '14px',
                      border: `2px dashed ${darkStage ? 'rgba(255,255,255,0.35)' : lineColor}`,
                      background: darkStage ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.86)',
                      textAlign: 'center',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      color: darkStage ? '#F8FAFC' : subColor,
                      pointerEvents: 'none',
                    }}
                  >
                    <div>{it.cat || '품목'}</div>
                    <div style={{ fontSize: '11px', fontWeight: 900, color: darkStage ? '#FDE68A' : theme.accent, marginTop: '3px' }}>
                      {it.model}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    width: '82%',
                    height: '12px',
                    marginTop: '-3px',
                    background: darkStage
                      ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 72%)'
                      : 'radial-gradient(ellipse at center, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0) 72%)',
                    pointerEvents: 'none',
                  }}
                />

                {isSel && (
                  <span
                    className="no-print"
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
     [시안 B] 컬러월 파노라마 스테이지 (딥 시즌 컬러 벽면 + 역상 빅타이틀 + 화이트 빅프라이스 데크)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title, isWide ? 54 : 66, 12) * headSectorScale));
    const stageEl = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '220px' : '255px',
        margin: isWide ? '0' : '8px 0',
        borderRadius: '24px',
        background: `linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 74%, rgba(255,255,255,0.95) 74%, #FFFFFF 100%)`,
        border: '1.5px solid rgba(255,255,255,0.26)',
        boxShadow: '0 20px 42px rgba(15,23,42,0.22)',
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
              height: '300px',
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
        style={baseBoardStyle}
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

        {renderMasthead(`${theme.en} · PANORAMA SET`, {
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
            padding: isWide ? '12px 46px 12px' : '14px 46px 16px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '48% 52%' : undefined,
            gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
            gap: isWide ? '10px 26px' : '8px',
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: theme.gold,
                    color: '#0F172A',
                    fontSize: '13.5px',
                    fontWeight: 900,
                    padding: '4px 13px',
                    borderRadius: '99px',
                  }}
                >
                  {modeBadgeLabel}
                </span>
                <span {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#FDE68A' }}>
                  {pk.subKicker}
                </span>
              </div>
              {!isWide && (
                <span {...makeEdProps('pkg', 'period')} style={{ fontSize: '12.5px', fontWeight: 800, color: 'rgba(255,255,255,0.82)' }}>
                  {pk.period}
                </span>
              )}
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('pkg', 'title')}
              style={{
                fontSize: `${headPx}px`,
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.046em',
                color: '#FFFFFF',
                wordBreak: 'keep-all',
              }}
            >
              {pk.title}
            </h1>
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
                    borderRadius: '16px',
                    padding: '10px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }
                : undefined
            }
          >
            {renderCompactItemsAndBenefits()}
          </div>

          {/* 하단 화이트 초대형 가격 데크 */}
          <div
            style={{
              ...(isWide
                ? {
                    gridColumn: '1 / 3',
                    gridRow: 3,
                    background: '#FFFFFF',
                    borderRadius: '18px',
                    padding: '12px 24px',
                    boxShadow: '0 16px 34px rgba(0,0,0,0.28)',
                  }
                : {
                    paddingTop: '10px',
                    borderTop: `3.5px solid ${theme.primary}`,
                  }),
              display: 'grid',
              gridTemplateColumns: '0.9fr auto 1.45fr',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '12.5px', color: '#64748B', fontWeight: 800 }}>
                {basePriceLabel}
              </small>
              {dispBaseNum ? (
                <s
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '21px',
                    fontWeight: 800,
                    color: '#475569',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
                </s>
              ) : (
                <span {...makeEdProps('pkg', 'baseTotal')} style={{ display: 'block', fontSize: '15px', fontWeight: 700, color: '#94A3B8' }}>
                  {interactive ? '기준가 입력' : '-'}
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
              maxHeroPx: isWide ? 98 : 116,
            })}

            {cleanCondNote && (
              <div
                {...makeEdProps('pkg', 'condNote')}
                style={{
                  gridColumn: '1 / -1',
                  paddingTop: '4px',
                  borderTop: '1px dashed #CBD5E1',
                  fontSize: '11.5px',
                  color: '#64748B',
                  fontWeight: 700,
                }}
              >
                ※ {cleanCondNote}
              </div>
            )}
          </div>
        </div>

        {renderFooter(footerPrefix, isWide)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 C] 노박스 빅카피 매거진 ("이 모든 걸 다 해도 요 금액" 74px 극태 타이틀 + 124px 오픈 가격)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'C') {
    const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title, isWide ? 60 : 74, 12) * headSectorScale));
    const openStage = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '220px' : '255px',
        margin: isWide ? '0' : '6px 0',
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
              width: '500px',
              height: '300px',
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
        {renderMasthead(`${theme.en} · BIG-COPY MAGAZINE`)}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 50px 12px' : '18px 50px 16px',
            display: isWide ? 'grid' : 'flex',
            flexDirection: 'column',
            gridTemplateColumns: isWide ? '48% 52%' : undefined,
            gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
            gap: isWide ? '10px 28px' : '8px',
          }}
        >
          <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span
                style={{
                  fontFamily: 'Inter, Pretendard, sans-serif',
                  fontSize: '14.5px',
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                  color: theme.accent,
                }}
              >
                ● {modeBadgeLabel}
              </span>
              <span
                {...makeEdProps('pkg', 'period')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: subColor }}
              >
                {pk.period}
              </span>
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('pkg', 'title')}
              style={{
                fontSize: `${headPx}px`,
                fontWeight: 900,
                lineHeight: 1.02,
                letterSpacing: '-0.05em',
                color: inkColor,
                marginTop: '8px',
                wordBreak: 'keep-all',
              }}
            >
              {pk.title}
            </h1>

            <div
              {...makeEdProps('pkg', 'subKicker')}
              style={{ fontSize: '15.5px', fontWeight: 700, color: subColor, marginTop: '5px' }}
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
                ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }
                : undefined
            }
          >
            {renderCompactItemsAndBenefits({ hairlineMode: true })}
          </div>

          {/* 무박스 굵은 실선 + 초대형 오픈 체감가 */}
          <div
            style={{
              ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
              paddingTop: '12px',
              borderTop: `4.5px solid ${inkColor}`,
              display: 'grid',
              gridTemplateColumns: '0.9fr auto 1.45fr',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div>
              <small style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: subColor }}>
                {basePriceLabel}
              </small>
              {dispBaseNum && (
                <div
                  {...makeEdProps('pkg', 'baseTotal')}
                  style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    color: subColor,
                    textDecoration: 'line-through',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
                </div>
              )}
              {renderContractPrincipalLine(false)}
              {cleanCondNote && (
                <div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '11.5px', fontWeight: 600, color: subColor, marginTop: '2px' }}>
                  ※ {cleanCondNote}
                </div>
              )}
            </div>

            {renderCenterBenefitBox({ lightCard: !isDark })}

            {renderHeroNetPriceZone({
              darkBgDeck: isDark,
              heroColor: ensureReadableTextOnBg(theme.accent, theme.bg, 3.6),
              unitColor: inkColor,
              labelColor: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 4.2),
              maxHeroPx: isWide ? 104 : 124,
            })}
          </div>
        </div>

        {renderFooter(footerPrefix)}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 D] 빅프라이스 히어로 티켓 (상단 고대비 풀배너 타이틀 + 하단 타공 히어로 가격 티켓 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title, isWide ? 52 : 64, 12) * headSectorScale));
    const splitStage = renderInteractiveStage(
      {
        flex: 1,
        minHeight: isWide ? '215px' : '245px',
        background: '#FFFFFF',
        borderRadius: '22px',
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
        style={baseBoardStyle}
      >
        {/* 상단 풀폭 고대비 타이틀 배너 */}
        <header
          style={{
            background: `linear-gradient(105deg, ${theme.primary} 0%, ${theme.accent} 140%)`,
            color: '#FFFFFF',
            padding: isWide ? '14px 46px' : '20px 46px 18px',
            borderBottom: `4px solid ${theme.gold}`,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <HimartOfficialCiSvg white heightPx={24} />
              <span
                {...makeEdProps('store', 'branchName')}
                style={{ fontSize: '17px', fontWeight: 900, paddingLeft: '10px', borderLeft: '1.5px solid rgba(255,255,255,0.4)' }}
              >
                {spec.store.branchName}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  background: theme.gold,
                  color: '#0F172A',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  padding: '4px 13px',
                  borderRadius: '99px',
                }}
              >
                {modeBadgeLabel}
              </span>
              <span {...makeEdProps('pkg', 'period')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 800, color: 'rgba(255,255,255,0.9)' }}>
                {pk.period}
              </span>
            </div>
          </div>

          <div {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#FDE68A' }}>
            {pk.subKicker}
          </div>
          <h1
            data-pop-role="headline"
            {...makeEdProps('pkg', 'title')}
            style={{
              fontSize: `${headPx}px`,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: '-0.046em',
              marginTop: '4px',
              wordBreak: 'keep-all',
            }}
          >
            {pk.title}
          </h1>
        </header>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '10px 44px' : '14px 42px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {pk.zeroAddonEnabled !== false ? (
            <div
              style={{
                flex: 1,
                minHeight: isWide ? '215px' : '245px',
                display: 'grid',
                gridTemplateColumns: '1.34fr 0.66fr',
                gap: '14px',
              }}
            >
              {splitStage}
              <div
                style={{
                  borderRadius: '22px',
                  background: `linear-gradient(155deg, ${theme.primary} 0%, #0B1120 100%)`,
                  color: '#FFFFFF',
                  border: `2.5px solid ${theme.gold}`,
                  padding: isWide ? '14px 16px' : '20px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'center',
                  position: 'relative',
                  boxShadow: '0 14px 28px rgba(15,23,42,0.18)',
                }}
              >
                <span
                  style={{
                    padding: '5px 13px',
                    borderRadius: '99px',
                    background: theme.gold,
                    color: '#0F172A',
                    fontSize: '12.5px',
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                  }}
                >
                  + 동시 결합 스포트라이트
                </span>

                <div
                  style={{
                    width: isWide ? '112px' : '156px',
                    height: isWide ? '112px' : '156px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(255,255,255,0.04) 75%)',
                    border: '2px dashed rgba(250,204,21,0.72)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '12px',
                    gap: '6px',
                  }}
                >
                  {pk.zeroAddonImg ? (
                    <img
                      src={pk.zeroAddonImg}
                      alt={pk.zeroAddonModel || '결합 소형가전'}
                      style={{ maxWidth: '88%', maxHeight: '88%', objectFit: 'contain' }}
                    />
                  ) : (
                    <>
                      <svg aria-hidden="true" viewBox="0 0 64 52" style={{ width: isWide ? '40px' : '54px', height: isWide ? '34px' : '44px' }}>
                        <rect x="10" y="16" width="44" height="28" rx="10" fill="rgba(255,255,255,0.14)" stroke="#FDE047" strokeWidth="2.5" />
                        <path d="M 18 16 Q 32 6 46 16" fill="none" stroke="#FDE047" strokeWidth="2.5" />
                        <rect x="25" y="25" width="14" height="8" rx="3" fill="#FDE047" />
                      </svg>
                      <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FDE68A' }}>
                        {pk.zeroAddonCat || '인기 소형가전 결합'}
                      </span>
                      <span style={{ fontSize: '14px', fontWeight: 900, lineHeight: 1.22, wordBreak: 'keep-all' }}>
                        {pk.zeroAddonModel || '필립스 면도기 / 플럭스 IH밥솥'}
                      </span>
                    </>
                  )}
                </div>

                <div>
                  {pk.zeroAddonOrigFee && (
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#CBD5E1', textDecoration: 'line-through', marginBottom: '2px' }}>
                      단독 구독 {pk.zeroAddonOrigFee}
                    </div>
                  )}
                  <div style={{ fontSize: isWide ? '25px' : '30px', fontWeight: 900, color: '#FACC15', letterSpacing: '-0.03em' }}>
                    체감 월 0원
                  </div>
                </div>
              </div>
            </div>
          ) : (
            splitStage
          )}

          {/* 하단 비대칭 히어로 티켓 보드 (좌측 컴팩트 구성 · 우측 초대형 가격 볼트) */}
          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: isWide ? '44% 56%' : '42% 58%',
              borderRadius: '20px',
              overflow: 'hidden',
              border: `2.5px solid ${theme.primary}`,
              background: '#FFFFFF',
              boxShadow: '0 14px 32px rgba(15,23,42,0.12)',
            }}
          >
            {renderTicketNotches(theme.primary, '#F8FAFC')}

            {/* 좌측: 컴팩트 구성 & 혜택 요약 */}
            <div style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '6px' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.06em', color: theme.accent, marginBottom: '4px' }}>
                  SET ITEMS & BENEFITS
                </div>
                {previewItems.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 9px', marginBottom: '5px' }}>
                    {previewItems.map((it, idx) => (
                      <span key={it.id} style={{ fontSize: '12px', fontWeight: 800, color: '#1E293B' }}>
                        <b style={{ color: theme.accent, marginRight: '3px' }}>{idx + 1}.</b>
                        {it.cat}
                        {isSub && it.subPeriod ? `(${it.subPeriod}M)` : ''}
                      </span>
                    ))}
                  </div>
                )}

                {(isSub ? hasSubCard : (pk.showCardBenefit && isMeaningfulPopValue(pk.cardBenefitDesc))) && (
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#334155', paddingTop: '4px', borderTop: '1px dashed #E2E8F0', lineHeight: 1.28, wordBreak: 'keep-all' }}>
                    <b {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ color: '#1B64DA', marginRight: '4px', fontWeight: 900 }}>
                      [{effectiveCardBenefitTitle}]
                    </b>
                    <span {...makeEdProps('pkg', 'cardBenefitDesc')}>{effectiveCardBenefitDesc}</span>
                  </div>
                )}
                {(isSub ? hasSubPreed : (pk.showPreedBenefit && isMeaningfulPopValue(pk.preedBenefitDesc))) && (
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#334155', paddingTop: '3px', lineHeight: 1.28, wordBreak: 'keep-all' }}>
                    <b {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ color: '#B45309', marginRight: '4px', fontWeight: 900 }}>
                      [{effectivePreedBenefitTitle}]
                    </b>
                    <span {...makeEdProps('pkg', 'preedBenefitDesc')}>{effectivePreedBenefitDesc}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {hasSubPrincipalInfo && (
                  <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
                    계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
                  </div>
                )}
                {cleanCondNote && (
                  <div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '11px', fontWeight: 700, color: '#64748B' }}>
                    ※ {cleanCondNote}
                  </div>
                )}
              </div>
            </div>

            {/* 우측: 다크·네온골드 초대형 가격 볼트 */}
            <div
              style={{
                background: '#111827',
                color: '#FFFFFF',
                borderLeft: `3px dashed ${theme.gold}`,
                padding: '13px 22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'right',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                {renderCenterBenefitBox({ compact: true })}
                {dispBaseNum && (
                  <s {...makeEdProps('pkg', 'baseTotal')} style={{ fontSize: '16px', fontWeight: 700, color: 'rgba(255,255,255,0.72)', whiteSpace: 'nowrap' }}>
                    {isSub ? `월 ${dispBaseNum}만` : `${dispBaseNum}만원`}
                  </s>
                )}
              </div>

              {renderHeroNetPriceZone({
                darkBgDeck: true,
                heroColor: '#FFE600',
                unitColor: '#FFFFFF',
                labelColor: '#FFE600',
                maxHeroPx: isWide ? 92 : 108,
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
     [시안 A] 플래그십 큐레이션 쇼룸 (대형 타이틀 + 플린스 쇼룸 무대 + 다크골드 히어로 볼트)
     ═══════════════════════════════════════════════════════════════════ */
  const aHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title, isWide ? 52 : 64, 12) * headSectorScale));
  const classicStage = renderInteractiveStage(
    {
      flex: 1,
      minHeight: isWide ? '220px' : '255px',
      margin: isWide ? '0' : '8px 0',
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
          padding: isWide ? '12px 46px 12px' : '16px 48px 14px',
          display: isWide ? 'grid' : 'flex',
          flexDirection: 'column',
          gridTemplateColumns: isWide ? '48% 52%' : undefined,
          gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
          gap: isWide ? '10px 26px' : '8px',
        }}
      >
        <div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  background: theme.primary,
                  color: '#FFFFFF',
                  fontSize: '13.5px',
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
                  fontSize: '15px',
                  fontWeight: 800,
                  color: isDark ? theme.gold : theme.accent,
                }}
              >
                {pk.subKicker}
              </span>
            </div>
            {!isWide && (
              <span
                {...makeEdProps('pkg', 'period')}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 800, color: subColor }}
              >
                {pk.period}
              </span>
            )}
          </div>

          <h1
            data-pop-role="headline"
            {...makeEdProps('pkg', 'title')}
            style={{
              fontSize: `${aHeadPx}px`,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: '-0.046em',
              wordBreak: 'keep-all',
            }}
          >
            {pk.title}
          </h1>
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
              ? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }
              : undefined
          }
        >
          {renderCompactItemsAndBenefits()}
        </div>

        {/* 하단 플래그십 다크골드 초대형 가격 볼트 */}
        <div
          style={{
            ...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
            background: `linear-gradient(135deg, ${theme.primary} 0%, #11141D 100%)`,
            color: '#FFFFFF',
            borderRadius: '20px',
            borderTop: `4px solid ${theme.gold}`,
            padding: isWide ? '13px 26px' : '16px 28px',
            display: 'grid',
            gridTemplateColumns: '0.9fr auto 1.45fr',
            alignItems: 'center',
            gap: '14px',
            boxShadow: '0 18px 36px rgba(15,23,42,0.18)',
          }}
        >
          <div>
            <small style={{ display: 'block', fontSize: '12.5px', color: 'rgba(255,255,255,0.76)', fontWeight: 700 }}>
              {basePriceLabel}
            </small>
            {dispBaseNum ? (
              <s
                {...makeEdProps('pkg', 'baseTotal')}
                style={{
                  display: 'block',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '21px',
                  fontWeight: 800,
                  color: 'rgba(255,255,255,0.85)',
                  whiteSpace: 'nowrap',
                }}
              >
                {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
              </s>
            ) : (
              <span
                {...makeEdProps('pkg', 'baseTotal')}
                style={{
                  display: 'block',
                  fontSize: '15px',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.45)',
                }}
              >
                {interactive ? '기준가 입력' : '-'}
              </span>
            )}
            {renderContractPrincipalLine(true)}
          </div>

          {renderCenterBenefitBox()}

          {renderHeroNetPriceZone({
            darkBgDeck: true,
            heroColor: '#FFE600',
            unitColor: '#FFFFFF',
            labelColor: '#FFE600',
            maxHeroPx: isWide ? 96 : 114,
          })}

          {cleanCondNote && (
            <div
              {...makeEdProps('pkg', 'condNote')}
              style={{
                gridColumn: '1 / -1',
                paddingTop: '5px',
                borderTop: '1px solid rgba(255,255,255,0.16)',
                fontSize: '11.5px',
                color: 'rgba(255,255,255,0.86)',
                fontWeight: 600,
              }}
            >
              ※ {cleanCondNote}
            </div>
          )}
        </div>
      </div>

      {renderFooter(footerPrefix)}
    </article>
  );
};
