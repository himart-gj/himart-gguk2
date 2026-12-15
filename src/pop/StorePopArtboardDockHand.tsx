import React from 'react';
import {
ensureReadableTextOnBg,
isDarkHexColor,
isMeaningfulPopValue,
mixHexColors,
splitIntoDesignTiles,
} from './storePopPaletteAndTypo';
import {
calcHeadlineFontPx,
calcHeroPriceFontPx,
formatManwonDisplay,
parseManwonNumber,
} from './storePopStudioConfig';
import { ArtboardSharedCtx, EmptyProductStagePrompt, HimartOfficialCiSvg } from './StorePopVectorParts';
function formatMarkerWonString(raw: string, fallbackWon: string): string {
const trimmed = String(raw || '').trim();
if (!trimmed || !isMeaningfulPopValue(trimmed)) return fallbackWon;
const num = parseManwonNumber(trimmed);
if (!Number.isFinite(num) || num <= 0) return trimmed;
if (num >= 10000) {
return Math.round(num).toLocaleString('ko-KR');
}
return Math.round(num * 10000).toLocaleString('ko-KR');
}
function formatSubMarkerHero(rawSub: string, rawSale: string, thumbnailMode: boolean): {
prefix: string;
digits: string;
unit: string;
} {
const candidate = isMeaningfulPopValue(rawSub)
? String(rawSub).trim()
: isMeaningfulPopValue(rawSale)
? String(rawSale).trim()
: '';
if (!candidate) {
return thumbnailMode
? { prefix: '월 ', digits: '42,900', unit: '원' }
: { prefix: '', digits: '', unit: '' };
}
const stripped = candidate.replace(/^월\s*/, '').replace(/원$/g, '').trim();
const numOnly = parseFloat(stripped.replace(/,/g, '').replace(/만$/, ''));
if (stripped.endsWith('만') && Number.isFinite(numOnly) && numOnly > 0) {
return { prefix: '월 ', digits: Math.round(numOnly * 10000).toLocaleString('ko-KR'), unit: '원' };
}
if (Number.isFinite(numOnly) && numOnly >= 500) {
return { prefix: '월 ', digits: Math.round(numOnly).toLocaleString('ko-KR'), unit: '원' };
}
if (Number.isFinite(numOnly) && numOnly > 0 && numOnly < 500) {
return { prefix: '월 ', digits: Math.round(numOnly * 10000).toLocaleString('ko-KR'), unit: '원' };
}
return {
prefix: candidate.startsWith('월') ? '' : '월 ',
digits: stripped || candidate,
unit: candidate.endsWith('원') ? '원' : '',
};
}
export const StorePopArtboardDockHand: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
const {
spec,
theme,
isWide,
isDark,
surfaceBg,
inkColor,
subColor,
titleColor,
priceColor,
lineColor,
headlineFontFamily,
numberFontFamily,
titleScale,
priceScale,
baseBoardStyle,
interactive,
makeEdProps,
renderMasthead,
renderFooter,
thumbnailMode,
renderTicketNotches,
} = ctx;
const variant = spec.dockHandVariant || 'A';
const dh = spec.dockHand;
const isSubSingle = spec.singleSaleKind === 'sub';
const headerBg = theme.primary;
const headerOnText = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);
const headerDark = isDarkHexColor(headerBg);
const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * titleScale;
const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * priceScale;
const nList = parseManwonNumber(dh.listPrice);
const nSale = parseManwonNumber(dh.salePrice);
const saveDiffMan =
!isSubSingle && Number.isFinite(nList) && Number.isFinite(nSale) && nList > nSale && nSale > 0
? Math.round((nList - nSale) * 10) / 10
: 0;
const pills = String(dh.specPills || '')
.split(',')
.map((x) => x.trim())
.filter(Boolean)
.slice(0, 3);
const resolvedPriceTopBadge =
dh.priceTopBadge !== undefined
? dh.priceTopBadge
: isSubSingle
      ? `${spec.salesCalc.subPeriod}개월 무상케어 구독`
: '일시불 · 카드 · 결합 최대혜택';
const resolvedPriceLabel =
dh.priceLabel !== undefined
? dh.priceLabel
: isSubSingle
? '월 체감 구독료'
: '최대 혜택 구매 체감가';
const resolvedSubTopBadge =
dh.subTopBadge !== undefined ? dh.subTopBadge : '초기 목돈 부담 ZERO · 무상케어 구독';
const resolvedSubPriceLabel =
dh.subPriceLabel !== undefined ? dh.subPriceLabel : '제휴·결합 월 체감 구독료';
const resolvedHandStamp = dh.handStampBadge !== undefined ? dh.handStampBadge : '';
const resolvedHandSubNotice = dh.handSubNotice !== undefined ? dh.handSubNotice : '';
if (variant === 'A') {
const hasSaleInput = isMeaningfulPopValue(dh.salePrice);
const hasSubInput = isMeaningfulPopValue(dh.subMonthlyText);
const dispSale = hasSaleInput
? formatManwonDisplay(dh.salePrice)
: thumbnailMode && !isSubSingle
? '429'
: '';
const dispList = isMeaningfulPopValue(dh.listPrice)
? formatManwonDisplay(dh.listPrice)
: thumbnailMode && !isSubSingle
? '540'
: '';
const dispSubText = hasSubInput
? dh.subMonthlyText
: isSubSingle && hasSaleInput
? formatSubMarkerHero('', dh.salePrice, false).prefix +
formatSubMarkerHero('', dh.salePrice, false).digits +
formatSubMarkerHero('', dh.salePrice, false).unit
: thumbnailMode
? '월 42,900원'
: '';
const showLumpVault = Boolean(dispSale) || (!dispSubText && !isSubSingle);
const showSubVault = Boolean(dispSubText) || (isSubSingle && !dispSale);
const dualVault = showLumpVault && showSubVault;
const heroPx = Math.max(
14,
Math.round(calcHeroPriceFontPx(dispSale || '429', isWide ? 86 : 112, 14) * priceSectorScale)
);
const subHeroPx = Math.max(
14,
Math.round((dualVault ? (isWide ? 44 : 50) : isWide ? 74 : 88) * priceSectorScale)
);
const featPx = Math.max(
12,
Math.round(calcHeadlineFontPx(dh.featureOneLine || '핵심 장점', isWide ? 34 : 40, 12) * headSectorScale)
);
const hasAllCareContent =
dh.showAllCareBar &&
(isMeaningfulPopValue(dh.allCareTitle) ||
isMeaningfulPopValue(dh.allCareDesc) ||
isMeaningfulPopValue(dh.allCarePrice));
return (
<article className="store-pop-artboard" style={baseBoardStyle}>
{renderMasthead('', {
darkBg: isDark,
rightColor: ensureReadableTextOnBg(theme.accent, theme.bg, 3.8),
})}
<div
style={{
flex: 1, minHeight: 0,
padding: isWide ? '18px 46px 16px' : '24px 46px 20px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
gap: isWide ? '14px' : '18px',
zIndex: 2,
}}
>
<section
style={{
background: surfaceBg, borderRadius: '26px',
padding: isWide ? '20px 28px' : '26px 32px',
              border: `2px solid ${lineColor}`,
boxShadow: isDark
? '0 16px 36px rgba(0,0,0,0.34)'
: '0 14px 32px rgba(15,23,42,0.06)',
display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '22px',
}}
>
<div style={{ flex: 1, minWidth: 0 }}>
{(isMeaningfulPopValue(dh.brandCat) || isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<div
style={{
display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
marginBottom: isMeaningfulPopValue(dh.featureOneLine) ? '10px' : '0',
}}
>
{(isMeaningfulPopValue(dh.brandCat) || thumbnailMode) && (
<span
style={{
padding: '5px 14px', borderRadius: '99px', background: headerBg, color: headerOnText, fontSize: '14px', fontWeight: 900, letterSpacing: '-0.01em',
}}
{...makeEdProps('dockHand', 'brandCat')}
>
{dh.brandCat || (thumbnailMode ? '프리미엄 주력 모델' : '')}
</span>
)}
{(isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<span
style={{ maxWidth: '100%', overflowWrap: 'anywhere',
fontFamily: numberFontFamily, fontSize: '16.5px', fontWeight: 900,
color: isDark ? '#CBD5E1' : '#475569',
letterSpacing: '0.02em',
}}
{...makeEdProps('dockHand', 'modelCode')}
>
{dh.modelCode || (thumbnailMode ? 'ESL-DOCK' : '')}
</span>
)}
</div>
)}
{(isMeaningfulPopValue(dh.featureOneLine) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('dockHand', 'featureOneLine')}
style={{
fontFamily: headlineFontFamily,
                    fontSize: `${featPx}px`,
fontWeight: 900, lineHeight: 1.18, letterSpacing: '-0.035em', color: titleColor, margin: 0, wordBreak: 'keep-all',
}}
>
{dh.featureOneLine || (thumbnailMode ? '전자가격표 옆 핵심 혜택 올인원 요약' : '')}
</h1>
)}
{pills.length > 0 && (
<div
data-pop-sector="body"
style={{
display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px',
}}
>
{pills.map((pl, idx) => (
<span
key={idx}
style={{
padding: '6px 14px', borderRadius: '10px',
background: isDark ? 'rgba(255,255,255,0.09)' : theme.surfaceTint,
color: inkColor, fontSize: '14.5px', fontWeight: 800,
}}
>
✓ {pl}
</span>
))}
</div>
)}
</div>
{dh.customImg ? (
<div
style={{
width: isWide ? '150px' : '176px',
height: isWide ? '130px' : '158px',
flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
}}
>
<img
src={dh.customImg}
alt={dh.modelCode || '제품 이미지'}
style={{
maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.22))',
}}
/>
</div>
) : null}
</section>
<section
style={{
position: 'relative', flex: 1, display: 'grid',
gridTemplateColumns: dualVault ? (isWide ? '1.18fr 0.82fr' : '1fr') : '1fr',
gridTemplateRows: dualVault ? (isWide ? '1fr' : '1.18fr 0.82fr') : '1fr',
gap: '16px',
}}
>
{showLumpVault && (
<div
style={{
position: 'relative', background: surfaceBg, borderRadius: '26px',
padding: isWide ? '22px 30px' : '26px 34px',
                  border: `2.5px solid ${theme.gold}`,
display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
boxShadow: isDark
? '0 18px 40px rgba(0,0,0,0.45)'
: '0 16px 36px rgba(15,23,42,0.08)',
}}
>
{renderTicketNotches(theme.gold, theme.bg)}
{(isMeaningfulPopValue(resolvedPriceTopBadge) || saveDiffMan > 0) && (
<div
style={{
display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
}}
>
{isMeaningfulPopValue(resolvedPriceTopBadge) ? (
<span
{...makeEdProps('dockHand', 'priceTopBadge')}
style={{
padding: '5px 14px', borderRadius: '99px',
background: isDark ? 'rgba(255,255,255,0.10)' : theme.surfaceTint,
color: isDark ? '#F8FAFC' : '#0F172A',
fontSize: '14px', fontWeight: 900, letterSpacing: '-0.01em',
}}
>
{resolvedPriceTopBadge}
</span>
) : (
<span />
)}
{saveDiffMan > 0 && (
<span
data-pop-sector="benefit"
style={{
padding: '6px 16px', borderRadius: '99px', background: priceColor,
color: ensureReadableTextOnBg('#FFFFFF', priceColor, 4.2),
fontSize: '15.5px', fontWeight: 900, fontVariantNumeric: 'tabular-nums',
}}
>
총 -{saveDiffMan.toLocaleString('ko-KR')}만원 세이브
</span>
)}
</div>
)}
<div
style={{
display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '20px',
margin: isWide ? '6px 0' : '12px 0',
}}
>
<div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
{Boolean(dispList) && (
<div
style={{
fontFamily: numberFontFamily, fontSize: '24px', fontWeight: 800, color: subColor, textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums',
}}
{...makeEdProps('dockHand', 'listPrice')}
>
{dispList}만원
</div>
)}
{isMeaningfulPopValue(resolvedPriceLabel) && (
<div
{...makeEdProps('dockHand', 'priceLabel')}
style={{
fontSize: '19px', fontWeight: 900,
color: isDark ? '#F8FAFC' : '#1E293B',
letterSpacing: '-0.02em',
}}
>
{resolvedPriceLabel}
</div>
)}
</div>
{Boolean(dispSale) && (
<div
style={{
display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '8px', flexShrink: 0,
}}
>
<span
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', 'salePrice')}
style={{
fontFamily: numberFontFamily,
                          fontSize: `${heroPx}px`,
fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.045em', color: priceColor, fontVariantNumeric: 'tabular-nums',
}}
>
{dispSale}
</span>
<span
style={{
fontSize: isWide ? '30px' : '38px',
fontWeight: 900, color: inkColor,
}}
>
만원
</span>
</div>
)}
</div>
{isMeaningfulPopValue(dh.cardBenefitNote) && (
<div
{...makeEdProps('dockHand', 'cardBenefitNote')}
style={{
fontSize: '14.5px', fontWeight: 700, color: subColor,
                      borderTop: `1px dashed ${lineColor}`,
paddingTop: '10px',
}}
>
• {dh.cardBenefitNote}
</div>
)}
</div>
)}
{showSubVault && (
<div
style={{
background: isDark
? 'linear-gradient(135deg, #172033 0%, #0F172A 100%)'
: headerBg,
color: isDark ? '#FFFFFF' : headerOnText,
                  border: isDark ? `1.5px solid rgba(255,255,255,0.16)` : `2px solid ${theme.gold}`,
borderRadius: '26px',
padding: isWide ? '22px 28px' : '24px 34px',
display: 'flex',
flexDirection: dualVault && isWide ? 'column' : dualVault ? 'row' : 'column',
alignItems: dualVault && !isWide ? 'center' : 'stretch',
justifyContent: 'space-between', gap: '16px',
}}
>
<div>
{isMeaningfulPopValue(resolvedSubTopBadge) && (
<span
{...makeEdProps('dockHand', 'subTopBadge')}
style={{
display: 'inline-block', padding: '5px 13px', borderRadius: '99px',
background: isDark ? 'rgba(250,204,21,0.16)' : 'rgba(255,255,255,0.18)',
color: isDark ? '#FDE047' : headerOnText,
fontSize: '13.5px', fontWeight: 900, marginBottom: '8px',
}}
>
{resolvedSubTopBadge}
</span>
)}
{isMeaningfulPopValue(dh.subPeriodNote) && (
<div
{...makeEdProps('dockHand', 'subPeriodNote')}
style={{
fontSize: dualVault ? '16px' : '18px',
fontWeight: 800, opacity: 0.94, wordBreak: 'keep-all',
}}
>
{dh.subPeriodNote}
</div>
)}
</div>
<div style={{ textAlign: 'right', flexShrink: 0 }}>
{isMeaningfulPopValue(resolvedSubPriceLabel) && (
<div
{...makeEdProps('dockHand', 'subPriceLabel')}
style={{ fontSize: dualVault ? '13px' : '17px', fontWeight: 800, opacity: 0.86, marginBottom: '4px' }}
>
{resolvedSubPriceLabel}
</div>
)}
{Boolean(dispSubText) && (
<div
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', 'subMonthlyText')}
style={{
fontFamily: numberFontFamily,
                        fontSize: `${subHeroPx}px`,
fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 0.95,
color: isDark || headerDark ? '#FDE047' : headerOnText,
fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
}}
>
{dispSubText}
</div>
)}
</div>
{!dualVault && isMeaningfulPopValue(dh.cardBenefitNote) && (
<div
{...makeEdProps('dockHand', 'cardBenefitNote')}
style={{
fontSize: '14px', fontWeight: 700, opacity: 0.88, borderTop: '1px dashed rgba(255,255,255,0.25)', paddingTop: '10px',
}}
>
• {dh.cardBenefitNote}
</div>
)}
</div>
)}
</section>
{hasAllCareContent && (
<section
style={{
background: isDark
? 'linear-gradient(90deg, #1E293B 0%, #0F172A 100%)'
                  : `linear-gradient(90deg, ${theme.surfaceTint} 0%, #FFFFFF 100%)`,
borderRadius: '22px',
padding: isWide ? '16px 26px' : '20px 28px',
                border: `2px solid ${theme.gold}`,
display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '18px',
}}
>
<div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
<div
style={{
width: '52px', height: '52px', borderRadius: '15px', background: theme.gold,
color: ensureReadableTextOnBg('#FFFFFF', theme.gold, 4.2),
display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '12px', lineHeight: 1.1, flexShrink: 0,
}}
>
<span>ALL</span>
<span>CARE</span>
</div>
<div style={{ minWidth: 0 }}>
{isMeaningfulPopValue(dh.allCareTitle) && (
<div
{...makeEdProps('dockHand', 'allCareTitle')}
style={{
fontSize: '19.5px', fontWeight: 900, color: inkColor, letterSpacing: '-0.02em',
}}
>
{dh.allCareTitle}
</div>
)}
{isMeaningfulPopValue(dh.allCareDesc) && (
<div
{...makeEdProps('dockHand', 'allCareDesc')}
style={{
fontSize: '14.5px', fontWeight: 700, color: subColor, marginTop: '2px',
}}
>
{dh.allCareDesc}
</div>
)}
</div>
</div>
{isMeaningfulPopValue(dh.allCarePrice) && (
<div
style={{
padding: '10px 20px', borderRadius: '15px',
background: isDark ? '#0B0F17' : headerBg,
color: isDark ? '#FDE047' : headerOnText,
                    border: isDark ? `1.5px solid ${theme.gold}` : 'none',
fontFamily: numberFontFamily, fontSize: '24px', fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums',
}}
{...makeEdProps('dockHand', 'allCarePrice')}
>
{dh.allCarePrice}
</div>
)}
</section>
)}
</div>
{renderFooter('')}
</article>
);
}
if (variant === 'F') {
const subParts = formatSubMarkerHero(dh.subMonthlyText, dh.salePrice, Boolean(thumbnailMode));
const dispHero = isSubSingle
? subParts.digits
        ? `${subParts.prefix}${subParts.digits}`
: ''
: isMeaningfulPopValue(dh.salePrice)
? formatManwonDisplay(dh.salePrice)
: thumbnailMode
? '349'
: '';
const dispUnit = isSubSingle ? subParts.unit : dispHero ? '만원' : '';
const dispList = !isSubSingle && isMeaningfulPopValue(dh.listPrice)
? formatManwonDisplay(dh.listPrice)
: thumbnailMode && !isSubSingle
? '429'
: '';
const heroPx = Math.max(
16,
Math.round(calcHeroPriceFontPx(dispHero || '349', isWide ? 88 : 114, 14) * priceSectorScale)
);
const featPx = Math.max(
14,
Math.round(calcHeadlineFontPx(dh.featureOneLine || '프리미엄 태그', isWide ? 36 : 44, 12) * headSectorScale)
);
const ribbonText = isSubSingle
? isMeaningfulPopValue(resolvedSubTopBadge)
? resolvedSubTopBadge
: resolvedPriceTopBadge
: resolvedPriceTopBadge;
return (
<article
className="store-pop-artboard"
style={{
...baseBoardStyle,
          background: `linear-gradient(160deg, ${headerBg} 0%, ${mixHexColors(headerBg, '#090D16', 0.55)} 100%)`,
padding: isWide ? '20px 36px 18px' : '28px 38px 22px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px',
}}
>
<div
style={{
position: 'relative', flex: 1, minHeight: 0, background: surfaceBg, color: inkColor,
clipPath: isWide
? 'polygon(36px 0, calc(100% - 36px) 0, 100% 36px, 100% 100%, 0 100%, 0 36px)'
: 'polygon(64px 0, calc(100% - 64px) 0, 100% 64px, 100% 100%, 0 100%, 0 64px)',
borderRadius: '0 0 28px 28px', boxShadow: '0 26px 56px rgba(0,0,0,0.42)',
padding: isWide ? '22px 42px 20px' : '58px 40px 26px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden',
}}
>
<div
aria-hidden="true"
style={{
position: 'absolute',
top: isWide ? '8px' : '14px',
left: '50%', transform: 'translateX(-50%)',
width: isWide ? '30px' : '40px',
height: isWide ? '30px' : '40px',
borderRadius: '50%', background: headerBg,
              border: `6px solid ${theme.gold}`,
boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.45), 0 4px 12px rgba(0,0,0,0.18)', zIndex: 4,
}}
/>
{isMeaningfulPopValue(ribbonText) && (
<div
{...makeEdProps('dockHand', isSubSingle ? 'subTopBadge' : 'priceTopBadge')}
style={{
position: 'absolute',
top: isWide ? '34px' : '44px',
right: isWide ? '-54px' : '-50px',
width: '260px', padding: '7px 14px', background: theme.accent,
color: ensureReadableTextOnBg('#FFFFFF', theme.accent, 4.2),
textAlign: 'center', fontSize: '11.5px', fontWeight: 900, transform: 'rotate(34deg)', boxShadow: '0 6px 16px rgba(0,0,0,0.22)', zIndex: 5, overflow: 'hidden', textOverflow: 'ellipsis',
whiteSpace: 'nowrap',
}}
>
{ribbonText}
</div>
)}
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingRight: isMeaningfulPopValue(ribbonText) ? '84px' : 0 }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
<HimartOfficialCiSvg white={isDarkHexColor(surfaceBg)} heightPx={22} />
{isMeaningfulPopValue(spec.store.branchName) && (
<span
{...makeEdProps('store', 'branchName')}
                  style={{ fontSize: '15.5px', fontWeight: 900, color: subColor, paddingLeft: '10px', borderLeft: `1.5px solid ${lineColor}` }}
>
{spec.store.branchName}
</span>
)}
</div>
{(isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<code
{...makeEdProps('dockHand', 'modelCode')}
style={{ maxWidth: '100%', overflowWrap: 'anywhere',
fontFamily: numberFontFamily, fontSize: '16px', fontWeight: 900, padding: '4px 12px', borderRadius: '8px', background: theme.surfaceTint, color: priceColor,
}}
>
{dh.modelCode || (thumbnailMode ? 'LUX-TAG-01' : '')}
</code>
)}
</div>
<div
style={{
flex: 1, minHeight: 0,
display: isWide ? 'grid' : 'flex',
flexDirection: 'column',
gridTemplateColumns: isWide ? '55% 45%' : undefined,
alignItems: 'center', justifyContent: 'space-between', gap: '16px', margin: '12px 0',
}}
>
<div style={{ width: '100%' }}>
{(isMeaningfulPopValue(dh.brandCat) || thumbnailMode) && (
<div
{...makeEdProps('dockHand', 'brandCat')}
style={{ fontSize: '16px', fontWeight: 900, color: theme.accent, marginBottom: '6px' }}
>
{dh.brandCat || (thumbnailMode ? 'PREMIUM SIGNATURE SELECTION' : '')}
</div>
)}
{(isMeaningfulPopValue(dh.featureOneLine) || thumbnailMode) && (
<h1
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('dockHand', 'featureOneLine')}
style={{
fontFamily: headlineFontFamily,
                    fontSize: `${featPx}px`,
fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.04em', color: inkColor, margin: 0, wordBreak: 'keep-all',
}}
>
{dh.featureOneLine || (thumbnailMode ? '시선을 사로잡는 백화점 명품 행택 쇼카드' : '')}
</h1>
)}
{pills.length > 0 && (
<div data-pop-sector="body" style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '12px' }}>
{pills.map((pl, i) => (
<span
key={i}
style={{
padding: '5px 13px', borderRadius: '99px',
                        border: `1.5px solid ${theme.gold}`,
background: theme.surfaceTint, color: inkColor, fontSize: '13.5px', fontWeight: 800,
}}
>
✦ {pl}
</span>
))}
</div>
)}
</div>
<div
style={{
flex: 1, width: '100%', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
}}
>
<div
aria-hidden="true"
style={{
position: 'absolute',
width: isWide ? '220px' : '290px',
height: isWide ? '220px' : '290px',
borderRadius: '50%',
                  background: `radial-gradient(circle, ${theme.surfaceTint} 0%, rgba(255,255,255,0) 72%)`,
                  border: `1.5px dashed ${theme.gold}`,
}}
/>
{dh.customImg ? (
<img
data-pop-role="product-img"
src={dh.customImg}
alt={dh.modelCode || '제품 이미지'}
style={{
maxHeight: isWide ? '235px' : '310px',
maxWidth: '90%', objectFit: 'contain', position: 'relative', zIndex: 2, filter: 'drop-shadow(0 20px 30px rgba(15,23,42,0.24))',
}}
/>
) : (
<EmptyProductStagePrompt
interactive={interactive}
thumbnailMode={thumbnailMode}
dark={isDarkHexColor(surfaceBg)}
accentColor={theme.accent}
/>
)}
</div>
</div>
<div
style={{
position: 'relative',
              borderTop: `2.5px dashed ${theme.gold}`,
paddingTop: isWide ? '14px' : '18px',
display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px',
}}
>
<div style={{ minWidth: 0 }}>
{Boolean(dispList) && (
<div
{...makeEdProps('dockHand', 'listPrice')}
style={{
fontFamily: numberFontFamily, fontSize: '20px', fontWeight: 800, color: subColor, textDecoration: 'line-through', marginBottom: '4px',
}}
>
{dispList}만원
</div>
)}
{isMeaningfulPopValue(isSubSingle ? resolvedSubPriceLabel : resolvedPriceLabel) && (
<div
{...makeEdProps('dockHand', isSubSingle ? 'subPriceLabel' : 'priceLabel')}
style={{
fontSize: '18.5px', fontWeight: 900, color: inkColor,
}}
>
{isSubSingle ? resolvedSubPriceLabel : resolvedPriceLabel}
</div>
)}
{isMeaningfulPopValue(isSubSingle ? dh.subPeriodNote || dh.cardBenefitNote : dh.cardBenefitNote) && (
<div
{...makeEdProps('dockHand', isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? 'subPeriodNote' : 'cardBenefitNote')}
style={{ fontSize: '13.5px', fontWeight: 700, color: subColor, marginTop: '4px' }}
>
{isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote}
</div>
)}
</div>
{Boolean(dispHero) && (
<div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexShrink: 0 }}>
<span
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', isSubSingle ? 'subMonthlyText' : 'salePrice')}
style={{
fontFamily: numberFontFamily,
                    fontSize: `${heroPx}px`,
fontWeight: 900, lineHeight: 0.88, letterSpacing: '-0.045em', color: priceColor, fontVariantNumeric: 'tabular-nums',
}}
>
{dispHero}
</span>
{dispUnit && (
<span style={{ fontSize: isWide ? '28px' : '36px', fontWeight: 900, color: inkColor }}>
{dispUnit}
</span>
)}
</div>
)}
</div>
</div>
{renderFooter('', true)}
</article>
);
}
const customTypoActive =
spec.typoConfig?.style === 'impact' || spec.typoConfig?.style === 'editorial';
const markerFontStack = customTypoActive
? headlineFontFamily
: "'Gaegu', 'Nanum Pen Script', 'Black Han Sans', cursive, sans-serif";
const subMarkerParts = formatSubMarkerHero(dh.subMonthlyText, dh.salePrice, Boolean(thumbnailMode));
const listWonStr = !isSubSingle && isMeaningfulPopValue(dh.listPrice)
? formatMarkerWonString(dh.listPrice, '')
: thumbnailMode && !isSubSingle
? '5,400,000'
: '';
const saleWonStr = isSubSingle
? subMarkerParts.digits
: isMeaningfulPopValue(dh.salePrice)
? formatMarkerWonString(dh.salePrice, '')
: thumbnailMode
? '4,290,000'
: '';
const salePrefixStr = isSubSingle ? subMarkerParts.prefix : '';
const saleUnitStr = isSubSingle ? subMarkerParts.unit : saleWonStr ? '원' : '';
if (variant === 'D') {
const chalkBg = isDarkHexColor(surfaceBg) ? surfaceBg : '#121923';
const neonYellow = '#FDE047';
const neonPink = ensureReadableTextOnBg(priceColor, chalkBg, 3.8);
const neonCyan = '#38BDF8';
const markerPx = Math.max(
18,
Math.round((saleWonStr.length >= 10 ? 80 : saleWonStr.length >= 9 ? 92 : 108) * (isWide ? 0.78 : 1) * priceSectorScale)
);
const titleKwPx = Math.max(
18,
Math.round((isWide ? 58 : 76) * headSectorScale)
);
return (
<article
className="store-pop-artboard"
style={{
...baseBoardStyle,
background: headerBg,
padding: isWide ? '18px 26px' : '24px 28px',
}}
>
<div
style={{
position: 'relative', flex: 1, minHeight: 0, background: chalkBg, color: '#F8FAFC', borderRadius: '26px',
            border: `4px solid ${theme.gold}`,
boxShadow: 'inset 0 0 80px rgba(0,0,0,0.6), 0 20px 44px rgba(0,0,0,0.45)',
padding: isWide ? '22px 36px' : '30px 36px 26px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden',
}}
>
<svg
aria-hidden="true"
viewBox="0 0 800 900"
preserveAspectRatio="none"
style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.25 }}
>
<rect x="18" y="18" width="764" height="864" rx="18" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="10 8" />
<path d="M 46 66 L 86 42 M 44 82 L 106 46" stroke={neonCyan} strokeWidth="3.5" strokeLinecap="round" />
<path d="M 754 830 L 710 858 M 756 812 L 692 852" stroke={neonYellow} strokeWidth="3.5" strokeLinecap="round" />
</svg>
<header style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isWide ? '8px' : '14px' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
<HimartOfficialCiSvg white heightPx={22} />
{isMeaningfulPopValue(spec.store.branchName) && (
<span {...makeEdProps('store', 'branchName')} style={{ fontSize: '16px', fontWeight: 900, color: '#E2E8F0' }}>
{spec.store.branchName}
</span>
)}
</div>
{isMeaningfulPopValue(resolvedHandStamp) && (
<span
{...makeEdProps('dockHand', 'handStampBadge')}
style={{
padding: '5px 14px', borderRadius: '99px',
                    border: `2px solid ${neonYellow}`,
color: neonYellow, fontSize: '13.5px', fontWeight: 900, transform: 'rotate(2deg)', boxShadow: '0 0 14px rgba(253,224,71,0.28)',
}}
>
✦ {resolvedHandStamp}
</span>
)}
</div>
{isMeaningfulPopValue(dh.topTargetKicker) && (
<div
{...makeEdProps('dockHand', 'topTargetKicker')}
style={{
fontFamily: markerFontStack,
fontSize: isWide ? '26px' : '32px',
fontWeight: 800, color: neonCyan, marginBottom: '4px',
}}
>
{dh.topTargetKicker}
</div>
)}
{(isMeaningfulPopValue(dh.tileKeyword) || thumbnailMode) && (
<div
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('dockHand', 'tileKeyword')}
style={{
fontFamily: markerFontStack,
                  fontSize: `${titleKwPx}px`,
fontWeight: 900, lineHeight: 1.0, color: neonYellow, textShadow: '0 0 22px rgba(253,224,71,0.45), 0 4px 10px rgba(0,0,0,0.6)', transform: 'rotate(-1.2deg)',
}}
>
{dh.tileKeyword || (thumbnailMode ? (isSubSingle ? '구독특가' : '단독특가') : '')}
</div>
)}
{isMeaningfulPopValue(dh.twoLineSubHeadline) && (
<div
{...makeEdProps('dockHand', 'twoLineSubHeadline')}
style={{
fontSize: isWide ? '18px' : '21px',
fontWeight: 800, color: '#E2E8F0', marginTop: '6px',
}}
>
{dh.twoLineSubHeadline}
</div>
)}
</header>
{dh.handWriteMode === 'blank_sheet' ? (
<div
style={{
position: 'relative', zIndex: 2, flex: 1, margin: '16px 0', border: '2px dashed rgba(255,255,255,0.24)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center',
}}
>
<span
className="no-print"
style={{
padding: '8px 18px', borderRadius: '99px', background: 'rgba(255,255,255,0.1)', color: '#CBD5E1', fontSize: '14px', fontWeight: 800,
}}
>
형광 보드마카 수기 전용 빈칸 모드 (인쇄 시 안내 문구는 출력되지 않습니다)
</span>
</div>
) : (
<div
style={{
position: 'relative', zIndex: 2, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
gap: isWide ? '8px' : '14px',
textAlign: 'center',
}}
>
{isMeaningfulPopValue(dh.brandCat) && (
<div {...makeEdProps('dockHand', 'brandCat')} style={{ fontSize: isWide ? '20px' : '23px', fontWeight: 800, color: '#CBD5E1' }}>
{dh.brandCat}
</div>
)}
{(isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<div
{...makeEdProps('dockHand', 'modelCode')}
style={{ maxWidth: '100%', overflowWrap: 'anywhere',
fontFamily: markerFontStack,
fontSize: isWide ? '46px' : '58px',
fontWeight: 900, color: '#FFFFFF', lineHeight: 1.05,
}}
>
{dh.modelCode || (thumbnailMode ? 'CHALK-NEON' : '')}
</div>
)}
{isMeaningfulPopValue(dh.featureOneLine) && (
<div
{...makeEdProps('dockHand', 'featureOneLine')}
style={{
padding: '6px 20px', borderRadius: '99px', background: 'rgba(56,189,248,0.16)',
                    border: `1.5px solid ${neonCyan}`,
color: '#BAE6FD',
fontSize: isWide ? '17px' : '19px',
fontWeight: 800,
}}
>
★ {dh.featureOneLine}
</div>
)}
{(Boolean(listWonStr) || saveDiffMan > 0) && (
<div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
{saveDiffMan > 0 && (
<span
style={{
padding: '4px 14px', borderRadius: '99px', background: neonPink,
color: ensureReadableTextOnBg('#FFFFFF', neonPink, 4.0),
fontSize: '15.5px', fontWeight: 900, transform: 'rotate(-2deg)',
}}
>
⚡ -{saveDiffMan.toLocaleString('ko-KR')}만원!
</span>
)}
{Boolean(listWonStr) && (
<span
{...makeEdProps('dockHand', 'listPrice')}
style={{
position: 'relative', fontFamily: markerFontStack,
fontSize: isWide ? '38px' : '48px',
fontWeight: 800, color: '#94A3B8',
}}
>
{listWonStr}원
<span
aria-hidden="true"
style={{
position: 'absolute', left: '-4%', right: '-4%', top: '48%', height: '4px', background: '#FB7185', transform: 'rotate(-5deg)', borderRadius: '4px',
}}
/>
</span>
)}
</div>
)}
{Boolean(saleWonStr) && (
<div style={{ transform: 'rotate(-1.5deg)', marginTop: '2px' }}>
<div
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', isSubSingle ? 'subMonthlyText' : 'salePrice')}
style={{
fontFamily: markerFontStack,
                      fontSize: `${markerPx}px`,
fontWeight: 900, lineHeight: 0.96, color: neonPink, textShadow: '0 0 26px rgba(251,113,133,0.42)', fontVariantNumeric: 'tabular-nums',
}}
>
                    {salePrefixStr && <span style={{ fontSize: `${Math.round(markerPx * 0.46)}px` }}>{salePrefixStr}</span>}
{saleWonStr}
{saleUnitStr && (
                      <span style={{ fontSize: `${Math.round(markerPx * 0.44)}px`, marginLeft: '3px', color: neonYellow }}>
{saleUnitStr}
</span>
)}
</div>
<svg aria-hidden="true" viewBox="0 0 420 22" style={{ width: '96%', height: '18px' }}>
<path d="M 10 13 Q 210 4 410 15" fill="none" stroke={neonYellow} strokeWidth="6" strokeLinecap="round" />
<path d="M 22 18 Q 215 11 398 18" fill="none" stroke={neonCyan} strokeWidth="2.5" strokeLinecap="round" />
</svg>
</div>
)}
</div>
)}
{(isMeaningfulPopValue(isSubSingle ? dh.subPeriodNote || dh.cardBenefitNote : dh.cardBenefitNote) ||
isMeaningfulPopValue(resolvedHandSubNotice)) && (
<footer
data-pop-sector="footer"
style={{
position: 'relative', zIndex: 2, borderTop: '1.5px dashed rgba(255,255,255,0.2)', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
flexWrap: 'wrap', fontSize: '14.5px', fontWeight: 800, color: '#CBD5E1',
}}
>
{isMeaningfulPopValue(isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote) ? (
<span {...makeEdProps('dockHand', isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? 'subPeriodNote' : 'cardBenefitNote')}>
• {isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote}
</span>
) : (
<span />
)}
{isMeaningfulPopValue(resolvedHandSubNotice) && (
<span {...makeEdProps('dockHand', 'handSubNotice')} style={{ color: neonYellow }}>
{resolvedHandSubNotice}
</span>
)}
</footer>
)}
</div>
</article>
);
}
if (variant === 'E') {
const markerPx = Math.max(
18,
Math.round((saleWonStr.length >= 10 ? 80 : saleWonStr.length >= 9 ? 92 : 108) * (isWide ? 0.78 : 1) * priceSectorScale)
);
const splashKwPx = Math.max(
18,
Math.round((isWide ? 58 : 74) * headSectorScale)
);
return (
<article
className="store-pop-artboard"
style={{
...baseBoardStyle,
          background: `linear-gradient(145deg, ${theme.accent} 0%, ${headerBg} 100%)`,
padding: isWide ? '18px 30px 20px' : '24px 32px 26px',
justifyContent: 'space-between',
gap: isWide ? '12px' : '16px',
}}
>
<div
aria-hidden="true"
style={{
position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 2.2px, transparent 2.2px)', backgroundSize: '18px 18px', pointerEvents: 'none',
}}
/>
<header style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
<div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(0,0,0,0.28)', padding: '5px 14px', borderRadius: '99px', color: '#FFFFFF' }}>
<HimartOfficialCiSvg white heightPx={20} />
{isMeaningfulPopValue(spec.store.branchName) && (
<span {...makeEdProps('store', 'branchName')} style={{ fontSize: '15px', fontWeight: 900 }}>
{spec.store.branchName}
</span>
)}
</div>
{isMeaningfulPopValue(resolvedHandStamp) && (
<span
{...makeEdProps('dockHand', 'handStampBadge')}
style={{
padding: '5px 15px', background: '#FFE600', color: '#0F172A', border: '2.5px solid #0F172A', borderRadius: '10px', fontSize: '13.5px', fontWeight: 900, transform: 'rotate(3deg)',
boxShadow: '4px 4px 0 #0F172A',
}}
>
{resolvedHandStamp}
</span>
)}
</div>
{isMeaningfulPopValue(dh.topTargetKicker) && (
<div
{...makeEdProps('dockHand', 'topTargetKicker')}
style={{
padding: '4px 18px', background: '#0F172A', color: '#FFE600', borderRadius: '99px',
fontSize: isWide ? '18px' : '22px',
fontWeight: 900,
}}
>
{dh.topTargetKicker}
</div>
)}
{(isMeaningfulPopValue(dh.tileKeyword) || thumbnailMode) && (
<div
style={{
position: 'relative',
padding: isWide ? '10px 38px' : '14px 48px',
background: theme.gold, border: '3.5px solid #0F172A', borderRadius: '20px', transform: 'rotate(-1.8deg)', boxShadow: '7px 7px 0 #0F172A',
}}
>
<div
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('dockHand', 'tileKeyword')}
style={{
fontFamily: headlineFontFamily,
                  fontSize: `${splashKwPx}px`,
fontWeight: 900, lineHeight: 1.0,
color: ensureReadableTextOnBg('#0F172A', theme.gold, 4.5),
letterSpacing: '-0.04em',
}}
>
{dh.tileKeyword || (thumbnailMode ? (isSubSingle ? '구독특가!' : '초특가폭발!') : '')}
</div>
</div>
)}
</header>
<section
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0, background: '#FFFDF7', color: '#0F172A', borderRadius: '22px', border: '3.5px solid #0F172A', boxShadow: '10px 10px 0 rgba(15,23,42,0.42)',
transform: 'rotate(0.6deg)',
padding: isWide ? '26px 38px 18px' : '38px 38px 24px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between', backgroundImage: 'repeating-linear-gradient(180deg, transparent 0px, transparent 37px, rgba(148,163,184,0.22) 38px)',
}}
>
<div
aria-hidden="true"
style={{
position: 'absolute', top: '-13px', left: '36px', right: '36px', display: 'flex', justifyContent: 'space-between', pointerEvents: 'none',
}}
>
{Array.from({ length: 10 }).map((_, idx) => (
<div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
<div style={{ width: '10px', height: '20px', borderRadius: '99px', background: '#CBD5E1', border: '2px solid #0F172A' }} />
<div style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#1E293B', marginTop: '-4px' }} />
</div>
))}
</div>
{dh.handWriteMode === 'blank_sheet' ? (
<div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
<span
className="no-print"
style={{
padding: '8px 18px', borderRadius: '99px', background: '#F1F5F9', color: '#475569', fontSize: '14px', fontWeight: 800,
}}
>
스프링 노트 수기 전용 빈칸 모드 (인쇄 시 안내 문구는 출력되지 않습니다)
</span>
</div>
) : (
<>
<div style={{ textAlign: 'center' }}>
{isMeaningfulPopValue(dh.brandCat) && (
<div {...makeEdProps('dockHand', 'brandCat')} style={{ fontSize: isWide ? '19px' : '22px', fontWeight: 900, color: '#475569' }}>
{dh.brandCat}
</div>
)}
{(isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<div
{...makeEdProps('dockHand', 'modelCode')}
style={{ maxWidth: '100%', overflowWrap: 'anywhere',
fontFamily: markerFontStack,
fontSize: isWide ? '46px' : '58px',
fontWeight: 900, color: '#0F172A', lineHeight: 1.05,
}}
>
{dh.modelCode || (thumbnailMode ? 'NOTE-POP-05' : '')}
</div>
)}
{isMeaningfulPopValue(dh.featureOneLine) && (
<div
{...makeEdProps('dockHand', 'featureOneLine')}
style={{
display: 'inline-block', marginTop: '8px', padding: '4px 16px', background: 'linear-gradient(180deg, transparent 45%, #FEF08A 45%)',
fontSize: isWide ? '18px' : '21px',
fontWeight: 900, color: '#0F172A',
}}
>
{dh.featureOneLine}
</div>
)}
</div>
<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', margin: 'auto 0' }}>
{(Boolean(listWonStr) || saveDiffMan > 0) && (
<div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
{Boolean(listWonStr) && (
<span
{...makeEdProps('dockHand', 'listPrice')}
style={{
fontFamily: markerFontStack,
fontSize: isWide ? '38px' : '48px',
fontWeight: 800, color: '#64748B', textDecoration: 'line-through', textDecorationColor: '#DC2626', textDecorationThickness: '4px',
}}
>
{listWonStr}원
</span>
)}
{saveDiffMan > 0 && (
<span
style={{
padding: '4px 14px', background: '#0F172A', color: '#FFE600', borderRadius: '8px', fontSize: '15.5px', fontWeight: 900,
}}
>
-{saveDiffMan.toLocaleString('ko-KR')}만원 SAVE!
</span>
)}
</div>
)}
{Boolean(saleWonStr) && (
<div
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', isSubSingle ? 'subMonthlyText' : 'salePrice')}
style={{
fontFamily: markerFontStack,
                      fontSize: `${markerPx}px`,
fontWeight: 900, lineHeight: 0.94, color: priceColor, background: 'linear-gradient(180deg, transparent 58%, rgba(253,224,71,0.75) 58%)', padding: '0 14px', transform: 'rotate(-1.4deg)',
fontVariantNumeric: 'tabular-nums',
}}
>
                    {salePrefixStr && <span style={{ fontSize: `${Math.round(markerPx * 0.45)}px` }}>{salePrefixStr}</span>}
{saleWonStr}
                    {saleUnitStr && <span style={{ fontSize: `${Math.round(markerPx * 0.44)}px` }}>{saleUnitStr}</span>}
</div>
)}
</div>
{(isMeaningfulPopValue(isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote) ||
isMeaningfulPopValue(resolvedHandSubNotice)) && (
<div
style={{
borderTop: '2px dashed #CBD5E1', paddingTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', fontSize: '14.5px', fontWeight: 800,
color: '#334155',
}}
>
{isMeaningfulPopValue(isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote) ? (
<span {...makeEdProps('dockHand', isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? 'subPeriodNote' : 'cardBenefitNote')}>
✓ {isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote}
</span>
) : (
<span />
)}
{isMeaningfulPopValue(resolvedHandSubNotice) && (
<span {...makeEdProps('dockHand', 'handSubNotice')} style={{ color: priceColor, fontWeight: 900 }}>
{resolvedHandSubNotice}
</span>
)}
</div>
)}
</>
)}
</section>
</article>
);
}
const rawTileKw = isMeaningfulPopValue(dh.tileKeyword)
? dh.tileKeyword
: thumbnailMode
? isSubSingle
? '구독특가'
: '단독특가'
: '';
const tiles = rawTileKw ? splitIntoDesignTiles(rawTileKw, rawTileKw) : [];
const isTileMode = variant === 'B';
const frameBg = variant === 'C' ? theme.accent : headerBg;
const frameOnText = ensureReadableTextOnBg('#FFFFFF', frameBg, 4.5);
const kickerHighlight = isDarkHexColor(frameBg) ? '#FDE047' : frameOnText;
const markerPricePx = Math.max(
18,
Math.round((saleWonStr.length >= 10 ? 100 : 114) * (isWide ? 0.78 : 1) * priceSectorScale)
);
const tileBoxSize = isWide
? Math.min(82, Math.floor(540 / Math.max(4, tiles.length || 4)))
: Math.min(112, Math.floor(640 / Math.max(4, tiles.length || 4)));
return (
<article
className="store-pop-artboard"
style={{
...baseBoardStyle,
background: frameBg, color: frameOnText,
padding: isWide ? '22px 32px 24px' : '28px 34px 32px',
justifyContent: 'space-between',
gap: isWide ? '16px' : '22px',
}}
>
{!isTileMode && (
<svg
aria-hidden="true"
viewBox="0 0 800 500"
preserveAspectRatio="none"
style={{
position: 'absolute', inset: 0, width: '100%', height: '52%', pointerEvents: 'none', opacity: 0.16,
}}
>
{Array.from({ length: 18 }).map((_, idx) => {
const angle = (idx * 10 - 85) * (Math.PI / 180);
const x2 = 400 + Math.cos(angle) * 900;
const y2 = 420 - Math.sin(angle) * 900;
const angle2 = ((idx * 10 - 80) * Math.PI) / 180;
const x3 = 400 + Math.cos(angle2) * 900;
const y3 = 420 - Math.sin(angle2) * 900;
return (
<polygon
key={idx}
                points={`400,420 ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`}
fill="#FFFFFF"
/>
);
})}
</svg>
)}
<header
style={{
position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
gap: isWide ? '10px' : '14px',
paddingTop: isWide ? '2px' : '6px',
}}
>
<div
style={{
width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px', opacity: 0.96,
}}
>
<div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
<HimartOfficialCiSvg white={isDarkHexColor(frameBg)} heightPx={24} />
{isMeaningfulPopValue(spec.store.branchName) && (
<span
{...makeEdProps('store', 'branchName')}
style={{
fontSize: '18px', fontWeight: 900, paddingLeft: '10px', borderLeft: '1.5px solid rgba(255,255,255,0.4)',
}}
>
{spec.store.branchName}
</span>
)}
</div>
{isMeaningfulPopValue(resolvedHandStamp) && (
<span
{...makeEdProps('dockHand', 'handStampBadge')}
style={{
padding: '4px 14px', borderRadius: '99px', background: 'rgba(0,0,0,0.22)', fontSize: '13px', fontWeight: 900, letterSpacing: '0.04em',
}}
>
{resolvedHandStamp}
</span>
)}
</div>
{isMeaningfulPopValue(dh.topTargetKicker) && (
<div
{...makeEdProps('dockHand', 'topTargetKicker')}
style={{
fontFamily: headlineFontFamily,
              fontSize: `${Math.round((isWide ? 30 : 38) * titleScale)}px`,
fontWeight: 900, color: kickerHighlight, letterSpacing: '-0.03em', lineHeight: 1.15, textShadow: '0 2px 10px rgba(0,0,0,0.18)', wordBreak: 'keep-all',
}}
>
{dh.topTargetKicker}
</div>
)}
{isTileMode ? (
tiles.length > 0 && (
<div
data-pop-sector="headline"
data-pop-sized="1"
style={{
display: 'flex', alignItems: 'center', justifyContent: 'center',
gap: isWide ? '12px' : '16px',
marginTop: '4px',
}}
>
{tiles.map((ch, idx) => {
const tilt = idx % 2 === 0 ? -1.8 : 1.7;
return (
<div
key={idx}
style={{
                      width: `${tileBoxSize}px`,
                      height: `${tileBoxSize}px`,
borderRadius: '18px', background: surfaceBg,
color: isDarkHexColor(frameBg) ? frameBg : '#0F172A',
display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: headlineFontFamily,
                      fontSize: `${Math.max(14, Math.round(tileBoxSize * 0.62 * ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100)))}px`,
fontWeight: 900,
                      transform: `rotate(${tilt}deg)`,
boxShadow: '0 10px 0 rgba(0,0,0,0.24), 0 16px 28px rgba(0,0,0,0.26)',
}}
>
{ch}
</div>
);
})}
</div>
)
) : (
<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
{Boolean(rawTileKw) && (
<div
data-pop-role="headline"
data-pop-sized="1"
{...makeEdProps('dockHand', 'tileKeyword')}
style={{
fontFamily: headlineFontFamily,
                  fontSize: `${Math.max(16, Math.round((isWide ? 68 : 92) * headSectorScale))}px`,
fontWeight: 900, lineHeight: 1.0, letterSpacing: '-0.04em', color: '#FFFFFF', textShadow: '0 6px 18px rgba(0,0,0,0.26)',
}}
>
{rawTileKw}
</div>
)}
{isMeaningfulPopValue(dh.twoLineSubHeadline) && (
<div
{...makeEdProps('dockHand', 'twoLineSubHeadline')}
style={{
                  fontSize: `${Math.round((isWide ? 22 : 27) * titleScale)}px`,
fontWeight: 800, color: kickerHighlight,
}}
>
{dh.twoLineSubHeadline}
</div>
)}
</div>
)}
</header>
<section
style={{
position: 'relative', zIndex: 2, flex: 1, minHeight: 0, background: surfaceBg, color: '#111827', borderRadius: '28px', boxShadow: 'inset 0 2px 8px rgba(15,23,42,0.06), 0 20px 42px rgba(0,0,0,0.26)',
padding: isWide ? '22px 44px' : '34px 42px 30px',
display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
}}
>
{dh.handWriteMode === 'blank_sheet' ? (
<div
style={{
flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '2px dashed rgba(148,163,184,0.28)', borderRadius: '20px', padding: '28px',
}}
>
<div
className="no-print"
style={{
alignSelf: 'center', padding: '8px 18px', borderRadius: '99px', background: '#F1F5F9', color: '#475569', fontSize: '14px', fontWeight: 800,
}}
>
수기 전용 빈칸 대지 모드 (인쇄 시 안내 문구는 출력되지 않고 순백 여백으로 인쇄됩니다)
</div>
<div style={{ flex: 1 }} />
{(isMeaningfulPopValue(spec.store.branchName) || isMeaningfulPopValue(resolvedHandSubNotice)) && (
<div
style={{
display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid #E2E8F0', paddingTop: '14px', fontSize: '15px', fontWeight: 800, color: '#64748B',
}}
>
                <span>{isMeaningfulPopValue(spec.store.branchName) ? `롯데하이마트 ${spec.store.branchName}` : ''}</span>
{isMeaningfulPopValue(resolvedHandSubNotice) && (
<span {...makeEdProps('dockHand', 'handSubNotice')}>{resolvedHandSubNotice}</span>
)}
</div>
)}
</div>
) : (
<>
<div style={{ textAlign: 'center', position: 'relative' }}>
{isMeaningfulPopValue(dh.brandCat) && (
<div
{...makeEdProps('dockHand', 'brandCat')}
style={{
fontSize: isWide ? '20px' : '24px',
fontWeight: 900, color: '#475569', marginBottom: '4px',
}}
>
{dh.brandCat}
</div>
)}
{(isMeaningfulPopValue(dh.modelCode) || thumbnailMode) && (
<div
{...makeEdProps('dockHand', 'modelCode')}
style={{ maxWidth: '100%', overflowWrap: 'anywhere',
fontFamily: markerFontStack,
fontSize: isWide ? '50px' : '64px',
fontWeight: 900, color: '#0F172A', letterSpacing: '0.01em', lineHeight: 1.05, transform: 'rotate(-0.8deg)',
}}
>
{dh.modelCode || (thumbnailMode ? 'MODEL-BEST' : '')}
</div>
)}
{isMeaningfulPopValue(dh.featureOneLine) && (
<div
{...makeEdProps('dockHand', 'featureOneLine')}
style={{
display: 'inline-block', marginTop: '12px', padding: '7px 20px', borderRadius: '99px', background: theme.gold, border: '1.5px solid #FDE68A',
color: ensureReadableTextOnBg('#111827', theme.gold, 4.2),
fontSize: isWide ? '17px' : '19.5px',
fontWeight: 900, wordBreak: 'keep-all',
}}
>
★ {dh.featureOneLine}
</div>
)}
</div>
<div
style={{
display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
gap: isWide ? '6px' : '12px',
margin: 'auto 0',
padding: isWide ? '8px 0' : '16px 12px',
borderRadius: '22px',
background: Boolean(saleWonStr) ? 'linear-gradient(180deg, #FFFBEB 0%, rgba(255,255,255,0) 100%)' : 'transparent',
}}
>
{(saveDiffMan > 0 || Boolean(listWonStr)) && (
<div
style={{
display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center',
}}
>
{saveDiffMan > 0 && (
<span
style={{
padding: '5px 15px', borderRadius: '99px', background: priceColor, color: '#FFFFFF', fontSize: '16px', fontWeight: 900, transform: 'rotate(-2deg)', boxShadow: '0 4px 12px rgba(220,38,38,0.26)',
}}
>
⚡ 특별 할인 -{saveDiffMan.toLocaleString('ko-KR')}만원!
</span>
)}
{Boolean(listWonStr) && (
<div
style={{
position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '12px',
}}
>
<span
{...makeEdProps('dockHand', 'listPrice')}
style={{
position: 'relative', fontFamily: markerFontStack,
fontSize: isWide ? '42px' : '54px',
fontWeight: 800, color: '#334155', fontVariantNumeric: 'tabular-nums',
}}
>
{listWonStr}원
<svg
aria-hidden="true"
viewBox="0 0 240 44"
style={{
position: 'absolute', left: '-6%', top: '18%', width: '112%', height: '66%', pointerEvents: 'none',
}}
>
<path
d="M 6 35 Q 120 20 234 7"
fill="none"
stroke="#DC2626"
strokeWidth="5.5"
strokeLinecap="round"
/>
<path
d="M 14 39 Q 125 25 228 13"
fill="none"
stroke="#DC2626"
strokeWidth="2.5"
strokeLinecap="round"
opacity="0.7"
/>
</svg>
</span>
<svg
aria-hidden="true"
viewBox="0 0 56 56"
style={{ width: isWide ? '40px' : '48px', height: isWide ? '40px' : '48px' }}
>
<path
d="M 10 10 Q 34 14 40 42 M 26 36 L 41 44 L 47 28"
fill="none"
stroke="#111827"
strokeWidth="4.8"
strokeLinecap="round"
strokeLinejoin="round"
/>
</svg>
</div>
)}
</div>
)}
{Boolean(saleWonStr) && (
<div
style={{
position: 'relative', transform: 'rotate(-1.6deg)', textAlign: 'center',
}}
>
<div
data-pop-role="hero-price"
data-pop-sized="1"
{...makeEdProps('dockHand', isSubSingle ? 'subMonthlyText' : 'salePrice')}
style={{
fontFamily: markerFontStack,
                      fontSize: `${markerPricePx}px`,
fontWeight: 900, lineHeight: 0.96, color: priceColor, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums',
                      WebkitTextStroke: customTypoActive ? undefined : `1.5px ${priceColor}`,
}}
>
{salePrefixStr && (
                      <span style={{ fontSize: `${Math.round(markerPricePx * 0.45)}px`, marginRight: '4px' }}>
{salePrefixStr}
</span>
)}
{saleWonStr}
{saleUnitStr && (
                      <span style={{ fontSize: `${Math.round(markerPricePx * 0.44)}px`, marginLeft: '2px' }}>
{saleUnitStr}
</span>
)}
</div>
<svg
aria-hidden="true"
viewBox="0 0 420 24"
style={{
width: '96%', height: '20px', marginTop: '-2px',
}}
>
<path
d="M 8 14 Q 210 5 412 16"
fill="none"
stroke="#FDE047"
strokeWidth="11"
strokeLinecap="round"
opacity="0.82"
/>
<path
d="M 16 15 Q 215 7 404 15"
fill="none"
stroke={priceColor}
strokeWidth="3.8"
strokeLinecap="round"
/>
</svg>
</div>
)}
</div>
{(isMeaningfulPopValue(isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote) ||
isMeaningfulPopValue(resolvedHandSubNotice)) && (
<div
style={{
borderTop: '2px dashed #E2E8F0',
paddingTop: isWide ? '10px' : '16px',
display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
}}
>
{isMeaningfulPopValue(isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote) ? (
<span
{...makeEdProps('dockHand', isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? 'subPeriodNote' : 'cardBenefitNote')}
style={{
fontSize: isWide ? '14.5px' : '16px',
fontWeight: 800, color: '#334155',
}}
>
• {isSubSingle && isMeaningfulPopValue(dh.subPeriodNote) ? dh.subPeriodNote : dh.cardBenefitNote}
</span>
) : (
<span />
)}
{isMeaningfulPopValue(resolvedHandSubNotice) && (
<span
{...makeEdProps('dockHand', 'handSubNotice')}
style={{
padding: '6px 15px', borderRadius: '99px', background: headerBg, color: headerOnText, fontSize: '13.5px', fontWeight: 900, whiteSpace: 'nowrap',
}}
>
{resolvedHandSubNotice}
</span>
)}
</div>
)}
</>
)}
</section>
</article>
);
};
export default StorePopArtboardDockHand;
