import React from 'react';
import {
  ensureHighlightOnAnchor,
  ensureReadableTextOnBg,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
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
display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '22px', height: '82%', paddingBottom: '16px', zIndex: 2,
}}
>
<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
<span
style={{
marginBottom: '6px', width: '22px', height: '22px', borderRadius: '50%', background: primary, color: '#FFFFFF', fontSize: '11.5px', fontWeight: 900, display: 'flex', alignItems: 'center',
justifyContent: 'center',
}}
>
1
</span>
<div
style={{
width: '180px', height: '116px', borderRadius: '10px',
            background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
border: '4px solid #1E293B', boxShadow: '0 16px 26px rgba(0,0,0,0.22)',
}}
/>
<div style={{ width: '52px', height: '7px', background: '#475569', borderRadius: '0 0 4px 4px' }} />
</div>
<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
<span
style={{
marginBottom: '6px', width: '22px', height: '22px', borderRadius: '50%', background: accent, color: '#FFFFFF', fontSize: '11.5px', fontWeight: 900, display: 'flex', alignItems: 'center',
justifyContent: 'center',
}}
>
2
</span>
<div
style={{
width: '116px', height: '210px', borderRadius: '12px', background: cardBg, border: stroke, boxShadow: '0 18px 28px rgba(0,0,0,0.20)', display: 'grid', gridTemplateColumns: '1fr 1fr',
gridTemplateRows: '56% 44%', overflow: 'hidden',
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
marginBottom: '6px', width: '22px', height: '22px', borderRadius: '50%', background: primary, color: '#FFFFFF', fontSize: '11.5px', fontWeight: 900, display: 'flex', alignItems: 'center',
justifyContent: 'center',
}}
>
3
</span>
<div
style={{
width: '98px', height: '198px', borderRadius: '12px', background: cardBg, border: stroke, boxShadow: '0 18px 28px rgba(0,0,0,0.20)', display: 'flex', flexDirection: 'column', alignItems: 'center',
justifyContent: 'space-around', padding: '12px 0',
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
priceColor,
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
const hasFinalTotal = isMeaningfulPopValue(pk.finalTotal);
const dispFinalNum = hasFinalTotal
? formatManwonDisplay(pk.finalTotal)
: thumbnailMode
? isSub
? '14.9'
: '689'
: '';
const dispBaseNum = isMeaningfulPopValue(pk.baseTotal)
? formatManwonDisplay(pk.baseTotal)
: thumbnailMode
? isSub
? '23.8'
: '815'
: '';
const showPriceUnit = Boolean(dispFinalNum);
const saveTxt = isMeaningfulPopValue(pk.saveOverride)
? pk.saveOverride
: Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin && nFin > 0
    ? `${isSub ? '매월 -' : '-'}${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
: thumbnailMode
? isSub
? '다품목 구독 특별혜택'
: '다품목 세트 특별혜택'
: '';
const subCalc = computePackageSubCalculation(pk);
const subPeriodLabel = subCalc.periodBadgeLabel;
const showModeBadge = Boolean(items.length > 0 || isMeaningfulPopValue(pk.title) || thumbnailMode);
const modeBadgeLabel = showModeBadge
? isSub
      ? `다품목 구독 · ${subPeriodLabel}${items.length > 0 ? ` · ${items.length}품목` : ''}`
      : `스페셜 세트${items.length > 0 ? ` · ${items.length}품목` : ''}`
: '';
const basePriceLabel = isSub ? '월 기본 구독료 합산' : '단품 합산 기준가';
const saveTitleLabel = isSub
? subCalc.totalHiPlusAccounts > 0
      ? `Hi구독플러스 ${subCalc.totalHiPlusAccounts}구좌 혜택`
: '구독 결합 혜택'
: '세트 특별 혜택';
const finalPriceLabel =
pk.priceLabel !== undefined
? pk.priceLabel
: isSub
? subCalc.isMixedPeriod
? '구간별 맞춤 월 체감가 (36·60개월)'
        : `${subPeriodLabel} 약정 · 월 통합 체감가`
: '세트 최종 혜택 행사가';
const effectiveCardBenefitTitle =
pk.cardBenefitTitle !== undefined
? pk.cardBenefitTitle
: isSub
? subCalc.autoCardTitle
: '제휴카드 혜택';
const effectiveCardBenefitDesc =
isSub &&
subCalc.cardSpendStatusText &&
isMeaningfulPopValue(pk.cardBenefitDesc) &&
!pk.cardBenefitDesc.includes('실적') &&
!pk.cardBenefitDesc.includes('충족')
      ? `${pk.cardBenefitDesc} · ${subCalc.cardSpendStatusText}`
: isMeaningfulPopValue(pk.cardBenefitDesc)
? pk.cardBenefitDesc
: isSub
? subCalc.autoCardDesc
: '';
const effectivePreedBenefitTitle =
isSub && subCalc.totalHiPlusAccounts > 0
? isMeaningfulPopValue(pk.preedBenefitTitle) && !pk.preedBenefitTitle.includes('프리드 결합 혜택')
? pk.preedBenefitTitle
: subCalc.autoPreedTitle
: pk.preedBenefitTitle !== undefined
? pk.preedBenefitTitle
: '';
const effectivePreedBenefitDesc =
isSub &&
subCalc.totalHiPlusAccounts > 0 &&
!isMeaningfulPopValue(pk.preedBenefitDesc)
? subCalc.autoPreedDesc
: isMeaningfulPopValue(pk.preedBenefitDesc)
? pk.preedBenefitDesc
: '';
const hasSubPrincipalInfo = isSub && (subCalc.totalPrincipalWon > 0 || thumbnailMode);
const dispPrincipalWon =
subCalc.totalPrincipalWon > 0 ? subCalc.totalPrincipalWon : 11880000;
const dispNetPrincipalWon =
subCalc.totalPrincipalWon > 0 ? subCalc.totalNetPrincipalWon : 6480000;
const dispNetSurplusWon =
subCalc.totalPrincipalWon > 0 ? subCalc.totalNetSurplusWon : 0;
const hasSubCardRow =
isSub &&
!isMeaningfulPopValue(pk.saveOverride) &&
((pk.showCardBenefit && subCalc.rawCardMonthlyDiscountWon > 0) ||
(thumbnailMode && pk.showCardBenefit));
const hasSubPreedRow =
isSub &&
!isMeaningfulPopValue(pk.saveOverride) &&
((pk.showPreedBenefit && subCalc.hiPlusMonthlySupportWon > 0) ||
(thumbnailMode && pk.showPreedBenefit));
const useSplitSubBenefitCenter = isSub && !isMeaningfulPopValue(pk.saveOverride) && (hasSubCardRow || hasSubPreedRow);
const cardBenefitManStr =
subCalc.rawCardMonthlyDiscountWon > 0
? formatWonToManwonStr(subCalc.rawCardMonthlyDiscountWon)
: '1.8';
const preedSupportManStr =
subCalc.hiPlusMonthlySupportWon > 0
? formatWonToManwonStr(subCalc.hiPlusMonthlySupportWon)
: '7.2';
const isMixedSubHero =
isSub &&
(subCalc.isMixedPeriod || (thumbnailMode && items.length === 0));
const p1ManStr =
subCalc.baseMonthlyWon > 0
? formatWonToManwonStr(subCalc.phase1FinalWon)
: dispFinalNum || (thumbnailMode ? '14.8' : '');
const p2ManStr =
subCalc.baseMonthlyWon > 0
? formatWonToManwonStr(subCalc.phase2FinalWon)
: thumbnailMode
? '6.8'
: '';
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
(subCalc.rawCardMonthlyDiscountWon > 0 || isMeaningfulPopValue(effectiveCardBenefitDesc))
);
const hasSubPreed = Boolean(
pk.showPreedBenefit &&
(subCalc.hiPlusMonthlySupportWon > 0 || isMeaningfulPopValue(effectivePreedBenefitDesc))
);
const hasGenCard = Boolean(pk.showCardBenefit && isMeaningfulPopValue(pk.cardBenefitDesc));
const hasGenPreed = Boolean(pk.showPreedBenefit && isMeaningfulPopValue(pk.preedBenefitDesc));
const hasBridge = isSub ? hasSubCard || hasSubPreed : hasGenCard || hasGenPreed;
const cleanCondNote = isMeaningfulPopValue(pk.condNote)
? (pk.condNote || '').replace(/^[※*\s]+/, '').trim()
: '';
const hasCenterBenefit = useSplitSubBenefitCenter || isMeaningfulPopValue(saveTxt);
const renderCenterBenefitBox = (opts?: { compact?: boolean; lightCard?: boolean }) => {
const compact = Boolean(opts?.compact);
const lightCard = Boolean(opts?.lightCard);
if (!useSplitSubBenefitCenter) {
if (!isMeaningfulPopValue(saveTxt)) return null;
return (
<div
style={{
background: theme.accent, color: '#FFFFFF',
padding: compact ? '8px 14px' : '11px 20px',
borderRadius: compact ? '10px' : '14px',
textAlign: 'center', boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
}}
>
{!compact && (
<small style={{ display: 'block', fontSize: '12px', fontWeight: 800, opacity: 0.92 }}>
{saveTitleLabel}
</small>
)}
<b
{...makeEdProps('pkg', 'saveOverride')}
style={{
fontFamily: 'Inter, Pretendard, sans-serif',
fontSize: compact ? '17px' : '23px',
fontWeight: 900, whiteSpace: 'nowrap', letterSpacing: '-0.02em',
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
data-pop-sector="benefit"
style={{
background: boxBg, color: boxColor, border: boxBorder,
padding: compact ? '8px 13px' : '10px 16px',
borderRadius: compact ? '10px' : '14px',
display: 'flex', flexDirection: 'column',
gap: compact ? '4px' : '6px',
minWidth: compact ? '178px' : '212px',
}}
>
{hasSubCardRow && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', whiteSpace: 'nowrap' }}>
<span style={{ fontSize: compact ? '11.5px' : '13px', fontWeight: 800, opacity: lightCard ? 0.88 : 0.95 }}>
제휴카드 혜택
</span>
<b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: compact ? '15.5px' : '18px', fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: lightCard ? '#1D4ED8' : '#FFFFFF' }}>
월 -{cardBenefitManStr}만원
</b>
</div>
)}
{hasSubCardRow && hasSubPreedRow && <div style={{ borderTop: dividerBorder }} />}
{hasSubPreedRow && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', whiteSpace: 'nowrap' }}>
<span style={{ fontSize: compact ? '11.5px' : '13px', fontWeight: 800, opacity: lightCard ? 0.88 : 0.95 }}>
Hi구독플러스 지원
</span>
<b style={{ fontFamily: 'Inter, Pretendard, sans-serif', fontSize: compact ? '15.5px' : '18px', fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: lightCard ? '#0F766E' : '#FEF08A' }}>
월 -{preedSupportManStr}만원
</b>
</div>
)}
</div>
);
};
const renderContractPrincipalLine = (darkBgDeck: boolean) => {
if (!hasSubPrincipalInfo) return null;
return (
<div
style={{
marginTop: '3px', fontSize: '12px', fontWeight: 800,
color: darkBgDeck ? 'rgba(255,255,255,0.85)' : '#475569',
fontFamily: 'Inter, Pretendard, sans-serif', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
}}
>
계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
</div>
);
};
const renderTotalNetPrincipalLine = (darkBgDeck: boolean) => {
if (!hasSubPrincipalInfo) return null;
return (
<div
style={{
marginTop: '3px', fontSize: '12px', fontWeight: 900,
color: darkBgDeck
? dispNetSurplusWon > 0
? '#6EE7B7'
: '#FDE68A'
: dispNetSurplusWon > 0
? '#0F766E'
: theme.primary,
fontFamily: 'Inter, Pretendard, sans-serif', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', textAlign: 'right',
}}
>
{dispNetSurplusWon > 0
          ? `총 체감가 원금 0원 (+${dispNetSurplusWon.toLocaleString('ko-KR')}원 혜택)`
          : `총 체감가 원금 ${dispNetPrincipalWon.toLocaleString('ko-KR')}원`}
</div>
);
};
const renderHeroNetPriceZone = (opts: {
darkBgDeck: boolean;
heroColor: string;
unitColor: string;
labelColor: string;
maxHeroPx: number;
compactVault?: boolean;
}) => {
const { darkBgDeck, heroColor, unitColor, labelColor, maxHeroPx, compactVault } = opts;
if (isMixedSubHero && Boolean(p1ManStr)) {
const p1Base = compactVault ? (isWide ? 52 : 60) : isWide ? 58 : 70;
const p1FontPx = Math.max(12, Math.round(calcHeroPriceFontPx(p1ManStr, p1Base, 14) * priceSectorScale));
const p2FontPx = compactVault ? (isWide ? 28 : 32) : isWide ? 32 : 38;
return (
<div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
<div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px', whiteSpace: 'nowrap' }}>
<span
style={{
fontSize: '12.5px', fontWeight: 900, padding: '3px 9px', borderRadius: '99px',
background: darkBgDeck ? 'rgba(255,255,255,0.2)' : '#EFF6FF',
color: darkBgDeck ? '#FFFFFF' : '#1D4ED8',
}}
>
1~36개월
</span>
{subCalc.phase1SurplusWon > 0 ? (
<span
data-pop-role="hero-price"
data-pop-sized="1"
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
data-pop-sized="1"
{...makeEdProps('pkg', 'finalTotal')}
style={{
fontFamily: 'Inter, sans-serif',
                    fontSize: `${p1FontPx}px`,
fontWeight: 900, lineHeight: 0.88, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums',
}}
>
{p1ManStr}
</span>
<span style={{ fontSize: '23px', fontWeight: 900, color: unitColor }}>만원</span>
</span>
)}
</div>
{Boolean(p2ManStr) && (
<div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '7px', whiteSpace: 'nowrap' }}>
<span
style={{
fontSize: '12px', fontWeight: 900, padding: '2px 8px', borderRadius: '99px',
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
fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.042em', fontVariantNumeric: 'tabular-nums',
}}
>
{p2ManStr}
</span>
<span style={{ fontSize: '17px', fontWeight: 900, color: unitColor }}>만원</span>
</span>
)}
</div>
)}
{renderTotalNetPrincipalLine(darkBgDeck)}
</div>
);
}
if (isSub && subCalc.phase1SurplusWon > 0) {
return (
<div style={{ textAlign: 'right' }}>
{isMeaningfulPopValue(finalPriceLabel) && (
<small {...makeEdProps('pkg', 'priceLabel')} style={{ display: 'block', fontSize: '15px', fontWeight: 900, color: labelColor }}>
{finalPriceLabel}
</small>
)}
<div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px', marginTop: '2px', whiteSpace: 'nowrap' }}>
<span
data-pop-role="hero-price"
data-pop-sized="1"
style={{
fontFamily: 'Inter, Pretendard, sans-serif',
fontSize: compactVault ? '52px' : '64px',
fontWeight: 900, lineHeight: 0.9,
color: darkBgDeck ? '#6EE7B7' : '#0F766E',
}}
>
월 0원
</span>
<span
style={{
fontSize: '15px', fontWeight: 900, padding: '4px 11px', borderRadius: '8px', background: '#0F766E', color: '#FFFFFF', fontVariantNumeric: 'tabular-nums',
}}
>
+월 {formatWonToManwonStr(subCalc.phase1SurplusWon)}만 입금
</span>
</div>
{renderTotalNetPrincipalLine(darkBgDeck)}
</div>
);
}
const heroPx = Math.max(12, Math.round(calcHeroPriceFontPx(dispFinalNum || '689', maxHeroPx, 14) * priceSectorScale));
const unitPx = compactVault ? (isWide ? 28 : 32) : isWide ? 32 : 36;
return (
<div style={{ textAlign: 'right' }}>
{isMeaningfulPopValue(finalPriceLabel) && (
<small
{...makeEdProps('pkg', 'priceLabel')}
style={{ display: 'block', fontSize: '15.5px', fontWeight: 900, color: labelColor, marginBottom: '2px' }}
>
{finalPriceLabel}
</small>
)}
{Boolean(dispFinalNum) && (
<div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '5px', color: heroColor, whiteSpace: 'nowrap', flexWrap: 'nowrap' }}>
{isSub && showPriceUnit && (
              <span style={{ fontSize: `${unitPx}px`, fontWeight: 900, color: unitColor, marginRight: '3px', whiteSpace: 'nowrap', flexShrink: 0 }}>
월
</span>
)}
<span
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('pkg', 'finalTotal')}
style={{
fontFamily: 'Inter, sans-serif',
                fontSize: `${heroPx}px`,
whiteSpace: 'nowrap', fontWeight: 900, lineHeight: 0.85, letterSpacing: '-0.052em', fontVariantNumeric: 'tabular-nums',
}}
>
{dispFinalNum}
</span>
{showPriceUnit && (
              <span style={{ fontSize: `${unitPx}px`, fontWeight: 900, color: unitColor, whiteSpace: 'nowrap', flexShrink: 0 }}>
만원
</span>
)}
</div>
)}
{renderTotalNetPrincipalLine(darkBgDeck)}
</div>
);
};
const renderCompactItemsAndBenefits = (opts?: { hairlineMode?: boolean }) => {
const hairline = Boolean(opts?.hairlineMode);
if (previewItems.length === 0 && !hasBridge) return null;
return (
<div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
{previewItems.length > 0 && (
<div
data-pop-sector="model"
style={
hairline
? {
padding: '6px 0',
                    borderTop: `1.5px solid ${inkColor}`,
                    borderBottom: `1px solid ${lineColor}`,
display: 'flex', flexWrap: 'wrap', gap: '4px 14px',
}
: {
display: 'flex', flexWrap: 'wrap', gap: '5px',
}
}
>
{previewItems.map((it, idx) =>
hairline ? (
<span key={it.id} style={{ display: 'inline-flex', alignItems: 'baseline', gap: '4px', fontSize: '12.5px' }}>
<b style={{ fontFamily: 'Inter, sans-serif', fontWeight: 900, color: theme.accent }}>
0{idx + 1}
</b>
{isMeaningfulPopValue(it.cat) && <b style={{ fontWeight: 800, color: inkColor }}>{it.cat}</b>}
{isSub && it.subPeriod && (
<span style={{ fontSize: '11px', fontWeight: 900, color: theme.accent }}>
({it.subPeriod}M)
</span>
)}
{isMeaningfulPopValue(it.model) && (
<code style={{ fontFamily: 'Inter, sans-serif', fontSize: '11px', color: subColor }}>
{it.model}
</code>
)}
</span>
) : (
<span
key={it.id}
style={{
display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '99px', padding: '3px 10px', fontSize: '12px', fontWeight: 800,
color: '#0F172A',
}}
>
<b
style={{
width: '16px', height: '16px', borderRadius: '50%', background: theme.primary, color: '#FFFFFF', fontSize: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
}}
>
{idx + 1}
</b>
{isMeaningfulPopValue(it.cat) && <span>{it.cat}</span>}
{isSub && it.subPeriod && (
<span style={{ fontSize: '10.5px', fontWeight: 900, color: '#1D4ED8' }}>
{it.subPeriod}M
</span>
)}
{isMeaningfulPopValue(it.model) && (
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
gridTemplateColumns:
(isSub ? hasSubCard : hasGenCard) && (isSub ? hasSubPreed : hasGenPreed) ? '1fr 1fr' : '1fr',
gap: '8px',
}}
>
{(isSub ? hasSubCard : hasGenCard) && (
<div
style={
hairline
? { fontSize: '11.5px', lineHeight: 1.28, color: subColor, fontWeight: 700, wordBreak: 'keep-all' }
: {
background: surfaceBg, borderRadius: '10px',
                        border: `1px solid ${lineColor}`,
                        borderLeft: `4px solid #1B64DA`,
padding: '6px 10px', fontSize: '11.5px', lineHeight: 1.28, wordBreak: 'keep-all',
}
}
>
{isMeaningfulPopValue(effectiveCardBenefitTitle) && (
<b {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ color: '#1B64DA', marginRight: '5px', fontWeight: 900 }}>
[{effectiveCardBenefitTitle}]
</b>
)}
<span {...makeEdProps('pkg', 'cardBenefitDesc')} style={{ color: inkColor, fontWeight: 700 }}>
{effectiveCardBenefitDesc}
</span>
</div>
)}
{(isSub ? hasSubPreed : hasGenPreed) && (
<div
style={
hairline
? { fontSize: '11.5px', lineHeight: 1.28, color: subColor, fontWeight: 700, wordBreak: 'keep-all' }
: {
background: surfaceBg, borderRadius: '10px',
                        border: `1px solid ${lineColor}`,
                        borderLeft: `4px solid #D97706`,
padding: '6px 10px', fontSize: '11.5px', lineHeight: 1.28, wordBreak: 'keep-all',
}
}
>
{isMeaningfulPopValue(effectivePreedBenefitTitle) && (
<b {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ color: '#B45309', marginRight: '5px', fontWeight: 900 }}>
[{effectivePreedBenefitTitle}]
</b>
)}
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
position: 'relative', overflow: 'hidden',
display: items.length === 0 ? 'flex' : 'block',
alignItems: 'center', justifyContent: 'center',
...containerStyle,
}}
>
{opts?.extraBackdrop}
{showFloorLine && (
<div
style={{
position: 'absolute', left: '5%', right: '5%', bottom: '11%', height: '1.5px',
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
label="2단계에서 품목 모델코드를 입력해 [+ AI 실사 추가]를 누르거나 사진을 올려주세요 (터치 드래그·크기조절 지원)"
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
display: 'flex', flexDirection: 'column', alignItems: 'center',
cursor: interactive ? 'grab' : 'default',
touchAction: 'none',
outline: isSel ? '3px solid #2563EB' : 'none',
outlineOffset: '4px', borderRadius: '8px',
}}
>
<span
style={{
marginBottom: '5px', width: '24px', height: '24px', borderRadius: '50%', background: pinBg, color: pinColor, fontFamily: 'Inter, sans-serif', fontSize: '12px', fontWeight: 900, display: 'flex',
alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 8px rgba(0,0,0,0.24)', pointerEvents: 'none',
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
width: '100%', height: 'auto', maxHeight: '295px', objectFit: 'contain',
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
width: '100%', minHeight: '104px', padding: '12px 8px', borderRadius: '14px',
                      border: `2px dashed ${darkStage ? 'rgba(255,255,255,0.35)' : lineColor}`,
background: darkStage ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.86)',
textAlign: 'center', fontSize: '12.5px', fontWeight: 800,
color: darkStage ? '#F8FAFC' : subColor,
pointerEvents: 'none',
}}
>
{isMeaningfulPopValue(it.cat) && <div>{it.cat}</div>}
{isMeaningfulPopValue(it.model) && (
<div style={{ fontSize: '11px', fontWeight: 900, color: darkStage ? '#FDE68A' : theme.accent, marginTop: '3px' }}>
{it.model}
</div>
)}
</div>
)}
<div
style={{
width: '82%', height: '12px', marginTop: '-3px',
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
position: 'absolute', right: '-14px', bottom: '-14px', width: '32px', height: '32px', borderRadius: '50%', background: '#2563EB', border: '3px solid #FFFFFF', color: '#FFFFFF', fontSize: '15px',
fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'nwse-resize', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', touchAction: 'none',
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
const bottomGridCols = dispBaseNum
? hasCenterBenefit
? '0.9fr auto 1.45fr'
: '0.9fr 1.45fr'
: hasCenterBenefit
? 'auto 1fr'
: '1fr';
if (variant === 'E') {
const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || 'BENTO SET', isWide ? 48 : 58, 12) * headSectorScale));
const bentoStage = renderInteractiveStage(
{
flex: 1,
minHeight: isWide ? '220px' : '250px',
borderRadius: '24px', background: surfaceBg,
        border: `2px solid ${inkColor}`,
boxShadow: '0 14px 28px rgba(15,23,42,0.08)',
},
{
darkStage: isDarkHexColor(surfaceBg),
pinBg: theme.accent, pinColor: '#FFFFFF', showFloorLine: true,
}
);
return (
<article className="store-pop-artboard" style={baseBoardStyle}>
{renderMasthead('')}
<div
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0,
padding: isWide ? '12px 44px' : '16px 44px 14px',
display: 'grid',
gridTemplateColumns: isWide ? '44% 56%' : '1fr',
gridTemplateRows: isWide ? 'auto 1fr auto' : 'auto 1fr auto auto',
gap: '12px',
}}
>
<div
style={{
gridColumn: 1, gridRow: 1, background: theme.primary, color: '#FFFFFF', borderRadius: '24px',
padding: isWide ? '16px 22px' : '20px 26px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px',
}}
>
{(isMeaningfulPopValue(pk.subKicker) || isMeaningfulPopValue(pk.period)) && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
{isMeaningfulPopValue(pk.subKicker) ? (
<span
{...makeEdProps('pkg', 'subKicker')}
style={{
padding: '4px 12px', borderRadius: '99px', background: theme.gold, color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5), fontSize: '13px', fontWeight: 900,
}}
>
{pk.subKicker}
</span>
) : (
<span />
)}
{isMeaningfulPopValue(pk.period) && (
<span {...makeEdProps('pkg', 'period')} style={{ fontSize: '12.5px', fontWeight: 800, color: '#CBD5E1' }}>
{pk.period}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                  fontSize: `${headPx}px`,
fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.045em', color: '#FFFFFF', margin: 0, wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '벤토 그리드 스페셜 패키지' : '')}
</h1>
)}
</div>
<div
style={
isWide
? { gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }
: { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column' }
}
>
{bentoStage}
</div>
{(previewItems.length > 0 || hasBridge) && (
<div
style={{
gridColumn: 1,
gridRow: isWide ? 2 : 3,
background: surfaceBg, borderRadius: '20px',
                border: `1.5px solid ${lineColor}`,
padding: '12px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px',
}}
>
{previewItems.length > 0 && (
<div data-pop-sector="model" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
{previewItems.map((it, idx) => (
<div
key={it.id}
style={{
display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
                        borderBottom: idx < previewItems.length - 1 ? `1px dashed ${lineColor}` : 'none',
paddingBottom: idx < previewItems.length - 1 ? '3px' : 0,
fontSize: '12.5px',
}}
>
<span style={{ fontWeight: 900, color: inkColor }}>
<b style={{ color: theme.accent, marginRight: '6px' }}>0{idx + 1}</b>
{it.cat}
                        {isSub && it.subPeriod ? ` (${it.subPeriod}M)` : ''}
</span>
{isMeaningfulPopValue(it.model) && (
<code style={{ fontFamily: 'Inter, sans-serif', fontSize: '11.5px', fontWeight: 800, color: subColor }}>
{it.model}
</code>
)}
</div>
))}
</div>
)}
{hasBridge && renderCompactItemsAndBenefits({ hairlineMode: true })}
</div>
)}
<div
style={{
gridColumn: isWide ? '1 / 3' : 1,
gridRow: isWide ? 3 : 4,
position: 'relative', background: surfaceBg, borderRadius: '22px',
              border: `2.5px solid ${inkColor}`,
padding: isWide ? '13px 26px' : '16px 28px',
display: 'grid', gridTemplateColumns: bottomGridCols, alignItems: 'center', gap: '14px', boxShadow: '0 14px 30px rgba(15,23,42,0.1)',
}}
>
{renderTicketNotches(inkColor, theme.bg)}
{dispBaseNum && (
<div>
<small style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: subColor }}>{basePriceLabel}</small>
<s {...makeEdProps('pkg', 'baseTotal')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 800, color: subColor }}>
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
</s>
{renderContractPrincipalLine(false)}
</div>
)}
{renderCenterBenefitBox({ lightCard: !isDark })}
{renderHeroNetPriceZone({
darkBgDeck: isDarkHexColor(surfaceBg),
heroColor: priceColor, unitColor: inkColor, labelColor: theme.primary,
maxHeroPx: isWide ? 96 : 114,
})}
{cleanCondNote && (
<div
{...makeEdProps('pkg', 'condNote')}
style={{
gridColumn: '1 / -1', paddingTop: '4px',
                  borderTop: `1px dashed ${lineColor}`,
fontSize: '11.5px', fontWeight: 700, color: subColor,
}}
>
※ {cleanCondNote}
</div>
)}
</div>
</div>
{renderFooter('')}
</article>
);
}
if (variant === 'F') {
const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || 'ROYAL GALA', isWide ? 50 : 62, 12) * headSectorScale));
const goldHex = '#C6922C';
const galaStage = renderInteractiveStage(
{
flex: 1,
minHeight: isWide ? '215px' : '255px',
borderRadius: isWide ? '140px 140px 24px 24px' : '220px 220px 24px 24px',
        background: `radial-gradient(circle at 50% 42%, #FFFFFF 0%, ${theme.surfaceTint} 100%)`,
        border: `2.5px solid ${goldHex}`,
boxShadow: '0 22px 48px rgba(0,0,0,0.34)',
},
{
darkStage: false, pinBg: theme.primary, pinColor: '#FDE68A', showFloorLine: true,
}
);
return (
<article
className="store-pop-artboard"
style={{
...baseBoardStyle,
          background: `linear-gradient(170deg, ${theme.primary} 0%, #0B101D 100%)`,
color: '#FFFFFF',
}}
>
<div
aria-hidden="true"
style={{
position: 'absolute', inset: '14px',
            border: `1.5px solid rgba(253,224,71,0.36)`,
pointerEvents: 'none', zIndex: 1,
}}
/>
{renderMasthead('', { darkBg: true, rightColor: '#FDE68A', noBorder: true })}
<div
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0,
padding: isWide ? '8px 48px 14px' : '12px 48px 16px',
display: isWide ? 'grid' : 'flex',
flexDirection: 'column',
gridTemplateColumns: isWide ? '47% 53%' : undefined,
gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
gap: isWide ? '10px 26px' : '10px',
}}
>
<div style={isWide ? { gridColumn: 1, gridRow: 1 } : { textAlign: 'center' }}>
{(isMeaningfulPopValue(pk.subKicker) || isMeaningfulPopValue(pk.period)) && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: isWide ? 'flex-start' : 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
{isMeaningfulPopValue(pk.subKicker) && (
<span
{...makeEdProps('pkg', 'subKicker')}
style={{
padding: '4px 15px', borderRadius: '99px',
                      border: `1.5px solid ${goldHex}`,
background: 'rgba(198,146,44,0.18)', color: '#FDE68A', fontSize: '13.5px', fontWeight: 900,
}}
>
✦ {pk.subKicker}
</span>
)}
{isMeaningfulPopValue(pk.period) && (
<span {...makeEdProps('pkg', 'period')} style={{ fontSize: '12.5px', fontWeight: 800, color: '#CBD5E1' }}>
{pk.period}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                  fontSize: `${headPx}px`,
fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.044em', color: '#FFFFFF', margin: 0, wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '로얄 더블아치 웨딩·입주 세트' : '')}
</h1>
)}
</div>
{isWide ? (
<div style={{ gridColumn: 2, gridRow: '1 / 3', display: 'flex', flexDirection: 'column' }}>{galaStage}</div>
) : (
galaStage
)}
<div
style={
isWide
? {
gridColumn: 1, gridRow: 2, background: 'rgba(255,255,255,0.95)', color: '#0F172A', borderRadius: '18px', padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center',
}
: undefined
}
>
{renderCompactItemsAndBenefits()}
</div>
<div
style={{
...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
background: 'rgba(15,23,42,0.9)', borderRadius: '22px',
              border: `2px solid ${goldHex}`,
padding: isWide ? '13px 26px' : '16px 28px',
display: 'grid', gridTemplateColumns: bottomGridCols, alignItems: 'center', gap: '14px',
}}
>
{dispBaseNum && (
<div>
<small style={{ display: 'block', fontSize: '12px', color: '#CBD5E1', fontWeight: 700 }}>{basePriceLabel}</small>
<s {...makeEdProps('pkg', 'baseTotal')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 800, color: '#94A3B8' }}>
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
</s>
{renderContractPrincipalLine(true)}
</div>
)}
{renderCenterBenefitBox()}
{renderHeroNetPriceZone({
darkBgDeck: true, heroColor: '#FFE600', unitColor: '#FFFFFF', labelColor: '#FDE68A',
maxHeroPx: isWide ? 96 : 114,
})}
{cleanCondNote && (
<div
{...makeEdProps('pkg', 'condNote')}
style={{
gridColumn: '1 / -1', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.16)', fontSize: '11.5px', color: '#CBD5E1', fontWeight: 600,
}}
>
※ {cleanCondNote}
</div>
)}
</div>
</div>
{renderFooter('', true)}
</article>
);
}
if (variant === 'B') {
const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || '세트 특가', isWide ? 54 : 66, 12) * headSectorScale));
const stageEl = renderInteractiveStage(
{
flex: 1,
minHeight: isWide ? '220px' : '255px',
margin: isWide ? '0' : '8px 0',
borderRadius: '24px',
        background: `linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 74%, rgba(255,255,255,0.95) 74%, #FFFFFF 100%)`,
border: '1.5px solid rgba(255,255,255,0.26)', boxShadow: '0 20px 42px rgba(15,23,42,0.22)',
},
{
darkStage: true, pinBg: theme.accent, pinColor: '#FFFFFF', showFloorLine: false,
extraBackdrop: (
<div
aria-hidden="true"
style={{
position: 'absolute', left: '50%', top: '38%', width: '480px', height: '300px', transform: 'translate(-50%, -50%)', borderRadius: '50%',
              background: `radial-gradient(circle, ${theme.aura} 0%, rgba(255,255,255,0) 72%)`,
pointerEvents: 'none',
}}
/>
),
}
);
return (
<article className="store-pop-artboard" style={baseBoardStyle}>
<div
aria-hidden="true"
style={
isWide
? {
position: 'absolute', inset: 0,
                  background: `linear-gradient(135deg, ${theme.primary} 0%, #0B111E 62%, ${theme.primary} 100%)`,
zIndex: 0,
}
: {
position: 'absolute', left: 0, right: 0, top: 0, height: '56%',
                  background: `linear-gradient(165deg, ${theme.primary} 0%, #0A0F1C 72%, ${theme.primary} 100%)`,
zIndex: 0,
}
}
>
<div
style={{
position: 'absolute', left: 0, right: 0, bottom: 0, height: '5px',
              background: `linear-gradient(90deg, ${theme.accent} 0%, ${theme.gold} 100%)`,
}}
/>
</div>
{renderMasthead('', {
darkBg: true, rightColor: '#FDE68A', noBorder: true,
})}
<div
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0,
padding: isWide ? '12px 46px 12px' : '14px 46px 16px',
display: isWide ? 'grid' : 'flex',
flexDirection: 'column',
gridTemplateColumns: isWide ? '48% 52%' : undefined,
gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
gap: isWide ? '10px 26px' : '8px',
}}
>
<div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
{(Boolean(modeBadgeLabel) || isMeaningfulPopValue(pk.subKicker) || isMeaningfulPopValue(pk.period)) && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
{Boolean(modeBadgeLabel) && (
<span
style={{
background: theme.gold, color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5), fontSize: '13.5px', fontWeight: 900, padding: '4px 13px', borderRadius: '99px',
}}
>
{modeBadgeLabel}
</span>
)}
{isMeaningfulPopValue(pk.subKicker) && (
<span {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#FDE68A' }}>
{pk.subKicker}
</span>
)}
</div>
{!isWide && isMeaningfulPopValue(pk.period) && (
<span {...makeEdProps('pkg', 'period')} style={{ fontSize: '12.5px', fontWeight: 800, color: 'rgba(255,255,255,0.82)' }}>
{pk.period}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                  fontSize: `${headPx}px`,
fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.046em', color: '#FFFFFF', wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '혼수 · 입주 공간맞춤 세트' : '')}
</h1>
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
gridColumn: 1, gridRow: 2, background: 'rgba(255,255,255,0.96)', borderRadius: '16px', padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center',
}
: undefined
}
>
{renderCompactItemsAndBenefits()}
</div>
<div
style={{
...(isWide
? {
gridColumn: '1 / 3', gridRow: 3, background: '#FFFFFF', borderRadius: '18px', padding: '12px 24px', boxShadow: '0 16px 34px rgba(0,0,0,0.28)',
}
: {
paddingTop: '10px',
                    borderTop: `3.5px solid ${theme.primary}`,
}),
display: 'grid', gridTemplateColumns: bottomGridCols, alignItems: 'center', gap: '14px',
}}
>
{dispBaseNum && (
<div>
<small style={{ display: 'block', fontSize: '12.5px', color: '#64748B', fontWeight: 800 }}>
{basePriceLabel}
</small>
<s
{...makeEdProps('pkg', 'baseTotal')}
style={{
display: 'block', fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 800, color: '#475569', whiteSpace: 'nowrap',
}}
>
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
</s>
{renderContractPrincipalLine(false)}
</div>
)}
{renderCenterBenefitBox()}
{renderHeroNetPriceZone({
darkBgDeck: false, heroColor: priceColor, unitColor: '#0F172A', labelColor: theme.primary,
maxHeroPx: isWide ? 98 : 116,
})}
{cleanCondNote && (
<div
{...makeEdProps('pkg', 'condNote')}
style={{
gridColumn: '1 / -1', paddingTop: '4px', borderTop: '1px dashed #CBD5E1', fontSize: '11.5px', color: '#64748B', fontWeight: 700,
}}
>
※ {cleanCondNote}
</div>
)}
</div>
</div>
{renderFooter('', isWide)}
</article>
);
}
if (variant === 'C') {
const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || '세트 특가', isWide ? 60 : 74, 12) * headSectorScale));
const openStage = renderInteractiveStage(
{
flex: 1,
minHeight: isWide ? '220px' : '255px',
margin: isWide ? '0' : '6px 0',
background: 'transparent',
},
{
darkStage: false, pinBg: inkColor, pinColor: '#FFFFFF', showFloorLine: true,
extraBackdrop: (
<div
aria-hidden="true"
style={{
position: 'absolute', left: '50%', top: '50%', width: '500px', height: '300px', transform: 'translate(-50%, -50%)', borderRadius: '50%',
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
{renderMasthead('')}
<div
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0,
padding: isWide ? '14px 50px 12px' : '18px 50px 16px',
display: isWide ? 'grid' : 'flex',
flexDirection: 'column',
gridTemplateColumns: isWide ? '48% 52%' : undefined,
gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
gap: isWide ? '10px 28px' : '8px',
}}
>
<div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
{(Boolean(modeBadgeLabel) || isMeaningfulPopValue(pk.period)) && (
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
{Boolean(modeBadgeLabel) ? (
<span
style={{
fontFamily: 'Inter, Pretendard, sans-serif', fontSize: '14.5px', fontWeight: 900, letterSpacing: '0.06em', color: theme.accent,
}}
>
● {modeBadgeLabel}
</span>
) : (
<span />
)}
{isMeaningfulPopValue(pk.period) && (
<span
{...makeEdProps('pkg', 'period')}
style={{ fontFamily: 'Inter, sans-serif', fontSize: '13.5px', fontWeight: 800, color: subColor }}
>
{pk.period}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                  fontSize: `${headPx}px`,
fontWeight: 900, lineHeight: 1.02, letterSpacing: '-0.05em', color: ctx.titleColor, marginTop: '8px', wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '이 모든 걸 다 해도 요 금액' : '')}
</h1>
)}
{isMeaningfulPopValue(pk.subKicker) && (
<div
{...makeEdProps('pkg', 'subKicker')}
style={{ fontSize: '15.5px', fontWeight: 700, color: subColor, marginTop: '5px' }}
>
{pk.subKicker}
</div>
)}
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
<div
style={{
...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
paddingTop: '12px',
              borderTop: `4.5px solid ${inkColor}`,
display: 'grid', gridTemplateColumns: bottomGridCols, alignItems: 'center', gap: '14px',
}}
>
{dispBaseNum && (
<div>
<small style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: subColor }}>
{basePriceLabel}
</small>
<div
{...makeEdProps('pkg', 'baseTotal')}
style={{
fontSize: '20px', fontWeight: 800, color: subColor, textDecoration: 'line-through', whiteSpace: 'nowrap',
}}
>
                  {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
</div>
{renderContractPrincipalLine(false)}
{cleanCondNote && (
<div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '11.5px', fontWeight: 600, color: subColor, marginTop: '2px' }}>
※ {cleanCondNote}
</div>
)}
</div>
)}
{renderCenterBenefitBox({ lightCard: !isDark })}
{renderHeroNetPriceZone({
darkBgDeck: isDark,
heroColor: ensureReadableTextOnBg(priceColor, theme.bg, 3.2),
unitColor: inkColor,
labelColor: ensureReadableTextOnBg(isDark ? theme.gold : theme.primary, theme.bg, 4.2),
maxHeroPx: isWide ? 104 : 124,
})}
{!dispBaseNum && cleanCondNote && (
<div {...makeEdProps('pkg', 'condNote')} style={{ gridColumn: '1 / -1', fontSize: '11.5px', fontWeight: 600, color: subColor }}>
※ {cleanCondNote}
</div>
)}
</div>
</div>
{renderFooter('')}
</article>
);
}
if (variant === 'D') {
const headPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || '세트 특가', isWide ? 52 : 64, 12) * headSectorScale));
const hasAddonContent =
pk.zeroAddonEnabled !== false &&
(Boolean(pk.zeroAddonImg) ||
isMeaningfulPopValue(pk.zeroAddonCat) ||
isMeaningfulPopValue(pk.zeroAddonModel) ||
isMeaningfulPopValue(pk.zeroAddonOrigFee) ||
thumbnailMode);
const splitStage = renderInteractiveStage(
{
flex: 1,
minHeight: isWide ? '215px' : '245px',
background: surfaceBg, borderRadius: '22px',
        border: `1.5px solid ${lineColor}`,
},
{
darkStage: isDarkHexColor(surfaceBg),
pinBg: theme.accent, pinColor: '#FFFFFF', showFloorLine: true,
}
);
return (
<article className="store-pop-artboard" style={baseBoardStyle}>
<header
style={{
            background: `linear-gradient(105deg, ${theme.primary} 0%, ${mixHexColors(theme.primary, '#0B1120', 0.36)} 100%)`,
color: '#FFFFFF',
padding: isWide ? '14px 46px' : '20px 46px 18px',
            borderBottom: `4px solid ${theme.gold}`,
flexShrink: 0,
}}
>
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
<HimartOfficialCiSvg white heightPx={24} />
{isMeaningfulPopValue(spec.store.branchName) && (
<span
{...makeEdProps('store', 'branchName')}
style={{ fontSize: '17px', fontWeight: 900, paddingLeft: '10px', borderLeft: '1.5px solid rgba(255,255,255,0.4)' }}
>
{spec.store.branchName}
</span>
)}
</div>
<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
{Boolean(modeBadgeLabel) && (
<span
style={{
background: theme.gold, color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5), fontSize: '13.5px', fontWeight: 900, padding: '4px 13px', borderRadius: '99px',
}}
>
{modeBadgeLabel}
</span>
)}
{isMeaningfulPopValue(pk.period) && (
<span {...makeEdProps('pkg', 'period')} style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 800, color: 'rgba(255,255,255,0.9)' }}>
{pk.period}
</span>
)}
</div>
</div>
{isMeaningfulPopValue(pk.subKicker) && (
<div {...makeEdProps('pkg', 'subKicker')} style={{ fontSize: '14.5px', fontWeight: 800, color: '#FDE68A' }}>
{pk.subKicker}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                fontSize: `${headPx}px`,
fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.046em', marginTop: '4px', wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '주력 세트 + 추가 결합 스포트라이트' : '')}
</h1>
)}
</header>
<div
style={{
flex: 1, minHeight: 0,
padding: isWide ? '10px 44px' : '14px 42px 12px',
display: 'flex', flexDirection: 'column', gap: '10px',
}}
>
{hasAddonContent ? (
<div
style={{
flex: 1,
minHeight: isWide ? '215px' : '245px',
display: 'grid', gridTemplateColumns: '1.34fr 0.66fr', gap: '14px',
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
display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', textAlign: 'center', position: 'relative', boxShadow: '0 14px 28px rgba(15,23,42,0.18)',
}}
>
{(isMeaningfulPopValue(pk.zeroAddonCat) || thumbnailMode) && (
<span
{...makeEdProps('pkg', 'zeroAddonCat')}
style={{
padding: '5px 13px', borderRadius: '99px', background: theme.gold, color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5), fontSize: '12.5px', fontWeight: 900, whiteSpace: 'nowrap',
}}
>
{pk.zeroAddonCat || (thumbnailMode ? '+ 동시 결합 혜택' : '')}
</span>
)}
<div
style={{
width: isWide ? '112px' : '156px',
height: isWide ? '112px' : '156px',
borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(255,255,255,0.04) 75%)', border: '2px dashed rgba(250,204,21,0.72)', display: 'flex', flexDirection: 'column',
alignItems: 'center', justifyContent: 'center', padding: '12px', gap: '6px',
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
{(isMeaningfulPopValue(pk.zeroAddonModel) || thumbnailMode) && (
<span {...makeEdProps('pkg', 'zeroAddonModel')} style={{ fontSize: '14px', fontWeight: 900, lineHeight: 1.22, wordBreak: 'keep-all' }}>
{pk.zeroAddonModel || (thumbnailMode ? '인기 소형가전 결합' : '')}
</span>
)}
</>
)}
</div>
{isMeaningfulPopValue(pk.zeroAddonOrigFee) && (
<div {...makeEdProps('pkg', 'zeroAddonOrigFee')} style={{ fontSize: isWide ? '18px' : '21px', fontWeight: 900, color: '#FACC15', letterSpacing: '-0.02em' }}>
{pk.zeroAddonOrigFee}
</div>
)}
</div>
</div>
) : (
splitStage
)}
<div
style={{
position: 'relative', display: 'grid',
gridTemplateColumns: isWide ? '44% 56%' : '42% 58%',
borderRadius: '20px', overflow: 'hidden',
              border: `2.5px solid ${theme.primary}`,
background: surfaceBg, boxShadow: '0 14px 32px rgba(15,23,42,0.12)',
}}
>
{renderTicketNotches(theme.primary, theme.bg)}
<div style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '6px' }}>
<div>
{previewItems.length > 0 && (
<div data-pop-sector="model" style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 9px', marginBottom: '5px' }}>
{previewItems.map((it, idx) => (
<span key={it.id} style={{ fontSize: '12px', fontWeight: 800, color: inkColor }}>
<b style={{ color: theme.accent, marginRight: '3px' }}>{idx + 1}.</b>
{it.cat}
                        {isSub && it.subPeriod ? `(${it.subPeriod}M)` : ''}
</span>
))}
</div>
)}
{(isSub ? hasSubCard : hasGenCard) && (
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: inkColor, paddingTop: '4px', borderTop: `1px dashed ${lineColor}`, lineHeight: 1.28, wordBreak: 'keep-all' }}>
{isMeaningfulPopValue(effectiveCardBenefitTitle) && (
<b {...makeEdProps('pkg', 'cardBenefitTitle')} style={{ color: '#1B64DA', marginRight: '4px', fontWeight: 900 }}>
[{effectiveCardBenefitTitle}]
</b>
)}
<span {...makeEdProps('pkg', 'cardBenefitDesc')}>{effectiveCardBenefitDesc}</span>
</div>
)}
{(isSub ? hasSubPreed : hasGenPreed) && (
<div style={{ fontSize: '11.5px', fontWeight: 700, color: inkColor, paddingTop: '3px', lineHeight: 1.28, wordBreak: 'keep-all' }}>
{isMeaningfulPopValue(effectivePreedBenefitTitle) && (
<b {...makeEdProps('pkg', 'preedBenefitTitle')} style={{ color: '#B45309', marginRight: '4px', fontWeight: 900 }}>
[{effectivePreedBenefitTitle}]
</b>
)}
<span {...makeEdProps('pkg', 'preedBenefitDesc')}>{effectivePreedBenefitDesc}</span>
</div>
)}
</div>
<div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
{hasSubPrincipalInfo && (
<div style={{ fontSize: '11.5px', fontWeight: 900, color: inkColor, fontVariantNumeric: 'tabular-nums' }}>
계약금 {dispPrincipalWon.toLocaleString('ko-KR')}원
</div>
)}
{cleanCondNote && (
<div {...makeEdProps('pkg', 'condNote')} style={{ fontSize: '11px', fontWeight: 700, color: subColor }}>
※ {cleanCondNote}
</div>
)}
</div>
</div>
<div
style={{
background: '#111827', color: '#FFFFFF',
                borderLeft: `3px dashed ${theme.gold}`,
padding: '13px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', textAlign: 'right', gap: '6px',
}}
>
{(hasCenterBenefit || Boolean(dispBaseNum)) && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
{renderCenterBenefitBox({ compact: true }) || <span />}
{dispBaseNum && (
<s {...makeEdProps('pkg', 'baseTotal')} style={{ fontSize: '16px', fontWeight: 700, color: 'rgba(255,255,255,0.72)', whiteSpace: 'nowrap' }}>
                      {isSub ? `월 ${dispBaseNum}만` : `${dispBaseNum}만원`}
</s>
)}
</div>
)}
{renderHeroNetPriceZone({
darkBgDeck: true, heroColor: '#FFE600', unitColor: '#FFFFFF', labelColor: '#FFE600',
maxHeroPx: isWide ? 92 : 108,
compactVault: true,
})}
</div>
</div>
</div>
{renderFooter('', false)}
</article>
);
}
const aHeadPx = Math.max(12, Math.round(calcHeadlineFontPx(pk.title || '세트 특가', isWide ? 52 : 64, 12) * headSectorScale));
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
height: '8px', width: '100%',
          background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.gold} 50%, ${theme.accent} 100%)`,
flexShrink: 0,
}}
/>
{ornamentLayer}
{renderMasthead('')}
<div
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0,
padding: isWide ? '12px 46px 12px' : '16px 48px 14px',
display: isWide ? 'grid' : 'flex',
flexDirection: 'column',
gridTemplateColumns: isWide ? '48% 52%' : undefined,
gridTemplateRows: isWide ? 'auto 1fr auto' : undefined,
gap: isWide ? '10px 26px' : '8px',
}}
>
<div style={isWide ? { gridColumn: 1, gridRow: 1 } : undefined}>
{(Boolean(modeBadgeLabel) || isMeaningfulPopValue(pk.subKicker) || isMeaningfulPopValue(pk.period)) && (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
{Boolean(modeBadgeLabel) && (
<span
style={{
background: theme.primary, color: '#FFFFFF', fontSize: '13.5px', fontWeight: 900, padding: '4px 13px', borderRadius: '99px',
}}
>
{modeBadgeLabel}
</span>
)}
{isMeaningfulPopValue(pk.subKicker) && (
<span
{...makeEdProps('pkg', 'subKicker')}
style={{
fontSize: '15px', fontWeight: 800,
color: isDark ? theme.gold : theme.accent,
}}
>
{pk.subKicker}
</span>
)}
</div>
{!isWide && isMeaningfulPopValue(pk.period) && (
<span
{...makeEdProps('pkg', 'period')}
style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 800, color: subColor }}
>
{pk.period}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(pk.title) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('pkg', 'title')}
style={{
                fontSize: `${aHeadPx}px`,
fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.046em', color: ctx.titleColor, wordBreak: 'keep-all',
}}
>
{pk.title || (thumbnailMode ? '플래그십 다품목 쇼룸 세트' : '')}
</h1>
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
? { gridColumn: 1, gridRow: 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }
: undefined
}
>
{renderCompactItemsAndBenefits()}
</div>
<div
style={{
...(isWide ? { gridColumn: '1 / 3', gridRow: 3 } : {}),
            background: `linear-gradient(135deg, ${theme.primary} 0%, #11141D 100%)`,
color: '#FFFFFF', borderRadius: '20px',
            borderTop: `4px solid ${theme.gold}`,
padding: isWide ? '13px 26px' : '16px 28px',
display: 'grid', gridTemplateColumns: bottomGridCols, alignItems: 'center', gap: '14px', boxShadow: '0 18px 36px rgba(15,23,42,0.18)',
}}
>
{dispBaseNum && (
<div>
<small style={{ display: 'block', fontSize: '12.5px', color: 'rgba(255,255,255,0.76)', fontWeight: 700 }}>
{basePriceLabel}
</small>
<s
{...makeEdProps('pkg', 'baseTotal')}
style={{
display: 'block', fontFamily: 'Inter, sans-serif', fontSize: '21px', fontWeight: 800, color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap',
}}
>
                {isSub ? `월 ${dispBaseNum}만원` : `${dispBaseNum}만원`}
</s>
{renderContractPrincipalLine(true)}
</div>
)}
{renderCenterBenefitBox()}
{renderHeroNetPriceZone({
darkBgDeck: true, heroColor: ensureHighlightOnAnchor(theme.primary, '#FFE600'), unitColor: '#FFFFFF', labelColor: ensureHighlightOnAnchor(theme.primary, '#FDE68A'),
maxHeroPx: isWide ? 96 : 114,
})}
{cleanCondNote && (
<div
{...makeEdProps('pkg', 'condNote')}
style={{
gridColumn: '1 / -1', paddingTop: '5px', borderTop: '1px solid rgba(255,255,255,0.16)', fontSize: '11.5px', color: 'rgba(255,255,255,0.86)', fontWeight: 600,
}}
>
※ {cleanCondNote}
</div>
)}
</div>
</div>
{renderFooter('')}
</article>
);
};
