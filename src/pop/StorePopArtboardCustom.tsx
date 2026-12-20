import React, { useRef } from 'react';
import { isMeaningfulPopValue } from './storePopPaletteAndTypo';
import {
  calcHeadlineFontPx,
  calcHeroPriceFontPx,
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopTemplateDef,
  formatManwonDisplay,
  parseManwonNumber,
} from './storePopStudioConfig';
import { ArtboardSharedCtx, EmptyProductStagePrompt } from './StorePopVectorParts';

export interface StorePopArtboardCustomProps {
  ctx: ArtboardSharedCtx;
  template: CustomPopTemplateDef;
  onUpdateZoneRect?: (
    templateId: string,
    role: CustomFieldRole,
    patch: Partial<CustomPopFieldZone>
  ) => void;
}

export const StorePopArtboardCustom: React.FC<StorePopArtboardCustomProps> = ({
  ctx,
  template,
  onUpdateZoneRect,
}) => {
  const {
    spec,
    theme,
    isWide,
    boardH,
    baseBoardStyle,
    interactive,
    thumbnailMode,
    selectedPkgItemId,
    stageRef,
    secStyle,
    titleScale,
    priceScale,
    onSelectPkgItem,
    makeEdProps,
    handleItemPointerDown,
    handleItemPointerMove,
    handleItemPointerUp,
  } = ctx;

  const boardDomRef = useRef<HTMLElement | null>(null);
  const zoneDragRef = useRef<{
    role: CustomFieldRole;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const getZone = (role: CustomFieldRole): CustomPopFieldZone => {
    const found = template.zones.find((z) => z.role === role);
    if (found) return found;
    return {
      role,
      x: 0.08,
      y: 0.1,
      w: 0.84,
      h: 0.1,
      align: 'center',
      textColor: '#111827',
      maskBgColor: '#FFFFFF',
    };
  };

  // 와이드(TV 16:9 / 가로형) 출력 시 세로형 배경 시안을 좌우 황금 분할로 자동 매핑
  const resolveRect = (z: CustomPopFieldZone) => {
    const tplIsPortrait = (template.aspect || 0.75) < 1.05;
    if (isWide && tplIsPortrait) {
      if (z.role === 'productStage') {
        return { x: 0.54, y: 0.09, w: 0.42, h: 0.82, align: 'center' as const };
      }
      if (z.role === 'branchName') return { x: 0.05, y: 0.04, w: 0.42, h: 0.05, align: 'left' as const };
      if (z.role === 'kicker') return { x: 0.05, y: 0.11, w: 0.45, h: 0.06, align: 'left' as const };
      if (z.role === 'headline') return { x: 0.05, y: 0.19, w: 0.47, h: 0.23, align: 'left' as const };
      if (z.role === 'modelInfo') return { x: 0.05, y: 0.44, w: 0.46, h: 0.08, align: 'left' as const };
      if (z.role === 'basePrice') return { x: 0.05, y: 0.58, w: 0.44, h: 0.07, align: 'left' as const };
      if (z.role === 'finalPrice') return { x: 0.05, y: 0.67, w: 0.47, h: 0.2, align: 'left' as const };
      return { x: 0.05, y: 0.89, w: 0.47, h: 0.06, align: 'left' as const };
    }
    return { x: z.x, y: z.y, w: z.w, h: z.h, align: z.align };
  };

  const handleZoneGripDown = (
    e: React.PointerEvent<HTMLSpanElement>,
    z: CustomPopFieldZone
  ) => {
    if (!interactive || !onUpdateZoneRect) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    zoneDragRef.current = {
      role: z.role,
      startX: e.clientX,
      startY: e.clientY,
      origX: z.x,
      origY: z.y,
    };
  };

  const handleZoneGripMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const ds = zoneDragRef.current;
    if (!ds || !boardDomRef.current || !onUpdateZoneRect) return;
    const rect = boardDomRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = (e.clientX - ds.startX) / rect.width;
    const dy = (e.clientY - ds.startY) / rect.height;
    const z = getZone(ds.role);
    const nx = Math.max(0.01, Math.min(0.98 - z.w, ds.origX + dx));
    const ny = Math.max(0.01, Math.min(0.98 - z.h, ds.origY + dy));
    onUpdateZoneRect(template.id, ds.role, {
      x: Number(nx.toFixed(4)),
      y: Number(ny.toFixed(4)),
    });
  };

  const handleZoneGripUp = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!zoneDragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    zoneDragRef.current = null;
  };

  const renderMoveHandle = (z: CustomPopFieldZone) => {
    if (!interactive || !onUpdateZoneRect) return null;
    return (
      <span
        className="no-print"
        title="드래그하여 입력칸 위치 미세 이동"
        onPointerDown={(e) => handleZoneGripDown(e, z)}
        onPointerMove={handleZoneGripMove}
        onPointerUp={handleZoneGripUp}
        style={{
          position: 'absolute',
          top: '-11px',
          right: '0px',
          padding: '1px 6px',
          borderRadius: '6px',
          background: 'rgba(15,23,42,0.78)',
          color: '#FFFFFF',
          fontSize: '10px',
          fontWeight: 800,
          cursor: 'grab',
          userSelect: 'none',
          touchAction: 'none',
          zIndex: 9,
          opacity: 0.72,
        }}
      >
        ✥ 이동
      </span>
    );
  };

  const tpl = spec.tpl;
  const isPkg = tpl === 'package';
  const isHyb = tpl === 'hybrid_combo';
  const isMixed = tpl === 'mixed_set';
  const isDisp = tpl === 'display';
  const isDock = tpl === 'dock_hand';
  const isSubSingle = !isPkg && !isDisp && spec.singleSaleKind === 'sub';
  const isSubPkg = isPkg && spec.pkg.saleMode === 'sub';
  const isSub = isSubSingle || isSubPkg;

  const kickerVal = isMixed
    ? spec.mixedSet.kicker
    : isHyb
    ? spec.hybrid.kicker
    : isPkg
    ? spec.pkg.subKicker
    : isDisp
    ? spec.display.badgeText
    : isDock
    ? spec.dockHand.topTargetKicker || spec.single.kicker
    : spec.single.kicker;
  const kickerSection = isPkg ? 'pkg' : isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const kickerField = isPkg ? 'subKicker' : isDisp ? 'badgeText' : isDock ? 'topTargetKicker' : 'kicker';

  const dockHasFeature = isMeaningfulPopValue(spec.dockHand.featureOneLine);
  const headlineVal = isMixed
    ? spec.mixedSet.title
    : isHyb
    ? spec.hybrid.headline
    : isPkg
    ? spec.pkg.title
    : isDisp
    ? spec.display.headline
    : isDock
    ? (dockHasFeature ? spec.dockHand.featureOneLine : spec.dockHand.tileKeyword) || spec.single.headline
    : spec.single.headline;
  const headlineSection = isPkg ? 'pkg' : isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const headlineField = isPkg
    ? 'title'
    : isDock
    ? dockHasFeature
      ? 'featureOneLine'
      : 'tileKeyword'
    : 'headline';

  const rawBase = isMixed
    ? spec.mixedSet.generalBaseTotalMan
    : isPkg
    ? spec.pkg.baseTotal
    : isDisp
    ? spec.display.listPrice
    : isDock
    ? spec.dockHand.listPrice || spec.single.basePrice
    : spec.single.basePrice;
  const baseSection = isPkg ? 'pkg' : isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const baseField = isPkg ? 'baseTotal' : isDisp || isDock ? 'listPrice' : 'basePrice';

  const dockUseSubField = isDock && isSubSingle && isMeaningfulPopValue(spec.dockHand.subMonthlyText);
  const rawFinal = isMixed
    ? spec.mixedSet.generalFinalTotalMan
    : isHyb
    ? spec.hybrid.generalFinalTotalMan
    : isPkg
    ? spec.pkg.finalTotal
    : isDisp
    ? spec.display.showExtraCard && spec.display.extraCardPrice
      ? spec.display.extraCardPrice
      : spec.display.displayPrice
    : isDock
    ? (dockUseSubField ? spec.dockHand.subMonthlyText : spec.dockHand.salePrice) || spec.single.finalPrice
    : spec.single.finalPrice;
  const finalSection = isPkg ? 'pkg' : isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const finalField = isPkg
    ? 'finalTotal'
    : isDisp
    ? spec.display.showExtraCard
      ? 'extraCardPrice'
      : 'displayPrice'
    : isDock
    ? dockUseSubField
      ? 'subMonthlyText'
      : 'salePrice'
    : 'finalPrice';

  const benefitVal = isMixed
    ? [
        spec.mixedSet.subFinalMonthlyWon > 0
          ? `구독 월 ${spec.mixedSet.subFinalMonthlyWon.toLocaleString('ko-KR')}원`
          : '',
        spec.mixedSet.synergyBannerText || spec.mixedSet.generalBenefitDesc || spec.mixedSet.subBenefitDesc,
      ]
        .filter(Boolean)
        .join(' · ')
    : isHyb
    ? [
        spec.hybrid.subFinalMonthlyWon > 0
          ? `구독 월 ${spec.hybrid.subFinalMonthlyWon.toLocaleString('ko-KR')}원`
          : '',
        spec.hybrid.combinedSummaryNote || spec.hybrid.generalBenefitLine || spec.hybrid.subBenefitLine,
      ]
        .filter(Boolean)
        .join(' · ')
    : isPkg
    ? [
        spec.pkg.showCardBenefit && isMeaningfulPopValue(spec.pkg.cardBenefitDesc)
          ? `${spec.pkg.cardBenefitTitle}: ${spec.pkg.cardBenefitDesc}`
          : '',
        spec.pkg.showPreedBenefit && isMeaningfulPopValue(spec.pkg.preedBenefitDesc)
          ? `${spec.pkg.preedBenefitTitle}: ${spec.pkg.preedBenefitDesc}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ') || spec.pkg.condNote
    : isDisp
    ? spec.display.benefit
    : isDock
    ? spec.dockHand.cardBenefitNote || spec.single.benefit
    : spec.single.benefit;
  const benefitSection = isPkg ? 'pkg' : isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const benefitField = isPkg ? 'condNote' : isDock ? 'cardBenefitNote' : 'benefit';

  // 일반(만원) vs 구독 단품·세트(원 또는 만원) 가격 포맷 완벽 호환
  const formatCustomHeroPrice = (
    raw: string
  ): { prefix: string; num: string; unit: string } => {
    const clean = String(raw || '').trim();
    if (!clean || !isMeaningfulPopValue(clean)) {
      return thumbnailMode
        ? isSub
          ? { prefix: '월 ', num: isSubSingle ? '42,900' : '14.9', unit: isSubSingle ? '원' : '만원' }
          : { prefix: '', num: '249', unit: '만원' }
        : { prefix: '', num: '', unit: '' };
    }
    if (isSub) {
      const stripped = clean.replace(/월|\s|원|만/g, '').replace(/,/g, '');
      const n = parseFloat(stripped);
      if (Number.isFinite(n) && n >= 500) {
        return { prefix: '월 ', num: Math.round(n).toLocaleString('ko-KR'), unit: '원' };
      }
      if (Number.isFinite(n) && n > 0) {
        return { prefix: '월 ', num: formatManwonDisplay(String(n)), unit: '만원' };
      }
      return {
        prefix: clean.startsWith('월') ? '' : '월 ',
        num: clean.replace(/^월\s*/, ''),
        unit: '',
      };
    }
    return { prefix: '', num: formatManwonDisplay(clean), unit: '만원' };
  };

  const heroParts = formatCustomHeroPrice(rawFinal);
  const baseParts = isMeaningfulPopValue(rawBase)
    ? formatCustomHeroPrice(rawBase)
    : { prefix: '', num: '', unit: '' };

  const hasFinal = Boolean(heroParts.num);
  const hasBase = Boolean(baseParts.num);

  const nBase = parseManwonNumber(rawBase);
  const nFin = parseManwonNumber(rawFinal);
  const manualSaveOverride = !isDisp
    ? isPkg
      ? spec.pkg.saveOverride
      : spec.single.saveOverride
    : '';
  const autoSaveBadge = isMeaningfulPopValue(manualSaveOverride)
    ? manualSaveOverride
    : !isSubSingle && Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin && nFin > 0
    ? isSubPkg
      ? `월 -${Math.round((nBase - nFin) * 10) / 10}만 혜택`
      : `-${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
    : isSubSingle && hasFinal && manualSaveOverride === undefined
    ? `${spec.salesCalc.subPeriod}개월 가전구독`
    : '';

  const zBranch = getZone('branchName');
  const zKicker = getZone('kicker');
  const zHeadline = getZone('headline');
  const zModel = getZone('modelInfo');
  const zStage = getZone('productStage');
  const zBase = getZone('basePrice');
  const zFinal = getZone('finalPrice');
  const zBenefit = getZone('benefit');

  const rBranch = resolveRect(zBranch);
  const rKicker = resolveRect(zKicker);
  const rHeadline = resolveRect(zHeadline);
  const rModel = resolveRect(zModel);
  const rStage = resolveRect(zStage);
  const rBase = resolveRect(zBase);
  const rFinal = resolveRect(zFinal);
  const rBenefit = resolveRect(zBenefit);

  const zoneBoxCss = (
    r: { x: number; y: number; w: number; h: number; align: 'left' | 'center' | 'right' },
    maskBg: string,
    useMask: boolean,
    zIndex = 4
  ): React.CSSProperties => ({
    position: 'absolute',
    left: `${(r.x * 100).toFixed(2)}%`,
    top: `${(r.y * 100).toFixed(2)}%`,
    width: `${(r.w * 100).toFixed(2)}%`,
    minHeight: `${(r.h * 100).toFixed(2)}%`,
    textAlign: r.align,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems:
      r.align === 'center' ? 'center' : r.align === 'right' ? 'flex-end' : 'flex-start',
    background: useMask && maskBg ? maskBg : 'transparent',
    borderRadius: useMask ? '8px' : undefined,
    padding: useMask ? '4px 10px' : '2px 4px',
    boxSizing: 'border-box',
    border: interactive ? '1px dashed rgba(37,99,235,0.28)' : 'none',
    zIndex,
  });

  const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * titleScale;
  const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * priceScale;

  const baseHeroPx = Math.min(132, Math.max(66, Math.round(rFinal.h * boardH * 0.84)));
  const heroPricePx = Math.max(
    18,
    Math.round(calcHeroPriceFontPx(`${heroParts.prefix}${heroParts.num || '249'}`, baseHeroPx, 36) * priceSectorScale)
  );
  const baseHeadPx = Math.min(82, Math.max(40, Math.round(rHeadline.h * boardH * 0.56)));
  const headlinePx = Math.max(
    18,
    Math.round(calcHeadlineFontPx(headlineVal || 'TITLE', baseHeadPx, 28) * headSectorScale)
  );

  const brandCatVal = isDisp
    ? spec.display.brandCat
    : isDock
    ? spec.dockHand.brandCat || spec.single.brandCat
    : spec.single.brandCat;
  const modelCodeVal = isDisp
    ? spec.display.modelCode
    : isDock
    ? spec.dockHand.modelCode || spec.single.modelCode
    : spec.single.modelCode;
  const modelEditSection = isDisp ? 'display' : isDock ? 'dockHand' : 'single';
  const hasModelZoneContent = isPkg
    ? spec.pkg.items.length > 0 || thumbnailMode
    : isMeaningfulPopValue(brandCatVal) || isMeaningfulPopValue(modelCodeVal) || thumbnailMode;

  const manualSlots = spec.colorConfig?.manualSlots || {};
  const resolvedHeadCol = manualSlots.titleColor ? spec.colorConfig.titleColor : zHeadline.textColor;
  const resolvedPriceCol = manualSlots.priceColor ? spec.colorConfig.priceColor : zFinal.textColor;

  return (
    <article
      ref={(el) => {
        boardDomRef.current = el;
      }}
      className="store-pop-artboard"
      style={{
        ...baseBoardStyle,
        background: '#FFFFFF',
      }}
    >
      <img
        src={template.bgImageDataUrl}
        alt={template.title}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {isMeaningfulPopValue(spec.store.branchName) && (
        <div style={zoneBoxCss(rBranch, zBranch.maskBgColor, template.maskSampleText, 5)}>
          {renderMoveHandle(zBranch)}
          <span
            data-pop-sector="footer"
            {...makeEdProps('store', 'branchName')}
            style={{
              fontSize: '17px',
              fontWeight: 900,
              color: zBranch.textColor,
              letterSpacing: '-0.02em',
            }}
          >
            롯데하이마트 {spec.store.branchName}
          </span>
        </div>
      )}

      {isMeaningfulPopValue(kickerVal) && (
        <div
          data-pop-role="kicker"
          style={zoneBoxCss(rKicker, zKicker.maskBgColor, template.maskSampleText, 5)}
        >
          {renderMoveHandle(zKicker)}
          <span
            data-pop-sector="kicker"
            {...makeEdProps(kickerSection, kickerField)}
            style={secStyle('kicker', {
              display: 'inline-block',
              background: theme.accent,
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 900,
              padding: '5px 15px',
              borderRadius: '99px',
              letterSpacing: '-0.01em',
            })}
          >
            {kickerVal}
          </span>
        </div>
      )}

      {isMeaningfulPopValue(headlineVal) && (
        <div style={zoneBoxCss(rHeadline, zHeadline.maskBgColor, template.maskSampleText, 5)}>
          {renderMoveHandle(zHeadline)}
          <h1
            data-pop-role="headline"
            data-pop-sector="headline"
            data-pop-sized="1"
            {...makeEdProps(headlineSection, headlineField)}
            style={{
              fontSize: `${headlinePx}px`,
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: '-0.045em',
              color: resolvedHeadCol,
              wordBreak: 'keep-all',
              margin: 0,
              textShadow:
                resolvedHeadCol === '#FFFFFF'
                  ? '0 4px 18px rgba(0,0,0,0.38)'
                  : '0 2px 10px rgba(255,255,255,0.45)',
            }}
          >
            {headlineVal}
          </h1>
        </div>
      )}

      {hasModelZoneContent && (
        <div style={zoneBoxCss(rModel, zModel.maskBgColor, template.maskSampleText, 5)}>
          {renderMoveHandle(zModel)}
          {isPkg ? (
            <div
              data-pop-sector="model"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                justifyContent:
                  rModel.align === 'center'
                    ? 'center'
                    : rModel.align === 'right'
                    ? 'flex-end'
                    : 'flex-start',
              }}
            >
              {spec.pkg.items.length > 0 ? (
                spec.pkg.items.map((it, idx) => (
                  <span
                    key={it.id}
                    style={{
                      background: 'rgba(15,23,42,0.84)',
                      color: '#FFFFFF',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: '99px',
                    }}
                  >
                    {idx + 1}. {it.cat} {it.model ? `(${it.model})` : ''}
                  </span>
                ))
              ) : (
                <span
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 800,
                    color: zModel.textColor,
                    opacity: 0.72,
                  }}
                >
                  TV + 냉장고 + 세탁건조기 세트
                </span>
              )}
            </div>
          ) : (
            <div
              data-pop-sector="model"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '9px',
                flexWrap: 'wrap',
              }}
            >
              {isMeaningfulPopValue(brandCatVal) && (
                <span
                  {...makeEdProps(modelEditSection, 'brandCat')}
                  style={{
                    fontSize: '16px',
                    fontWeight: 800,
                    color: zModel.textColor,
                  }}
                >
                  {brandCatVal}
                </span>
              )}
              {isMeaningfulPopValue(modelCodeVal) && (
                <code
                  {...makeEdProps(modelEditSection, 'modelCode')}
                  style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '17.5px',
                    fontWeight: 900,
                    color: theme.accent,
                  }}
                >
                  {modelCodeVal}
                </code>
              )}
            </div>
          )}
        </div>
      )}

      <div
        ref={stageRef}
        onClick={() => onSelectPkgItem?.(null)}
        style={{
          position: 'absolute',
          left: `${(rStage.x * 100).toFixed(2)}%`,
          top: `${(rStage.y * 100).toFixed(2)}%`,
          width: `${(rStage.w * 100).toFixed(2)}%`,
          height: `${(rStage.h * 100).toFixed(2)}%`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: interactive ? '1.5px dashed rgba(16,185,129,0.4)' : 'none',
          borderRadius: '16px',
          zIndex: 3,
        }}
      >
        {renderMoveHandle(zStage)}
        {isPkg ? (
          spec.pkg.items.length > 0 ? (
            spec.pkg.items.map((item, idx) => {
              const isSel = interactive && selectedPkgItemId === item.id;
              const widthPct = Math.max(
                12,
                Math.min(78, (item.baseW || 0.24) * 150 * (item.scale || 1))
              );
              return (
                <div
                  key={item.id}
                  onPointerDown={(e) => handleItemPointerDown(e, item, 'move')}
                  onPointerMove={handleItemPointerMove}
                  onPointerUp={handleItemPointerUp}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPkgItem?.(item.id);
                  }}
                  style={{
                    position: 'absolute',
                    left: `${(item.cx * 100).toFixed(2)}%`,
                    top: `${(item.by * 100).toFixed(2)}%`,
                    width: `${widthPct.toFixed(2)}%`,
                    transform: 'translate(-50%, -100%)',
                    zIndex: 10 + (item.z || idx + 1),
                    cursor: interactive ? 'grab' : 'default',
                    touchAction: 'none',
                    outline: isSel ? '2.5px dashed #2563EB' : 'none',
                    outlineOffset: '5px',
                    borderRadius: '10px',
                  }}
                >
                  {item.customImg ? (
                    <img
                      data-pop-role="product-img"
                      src={item.customImg}
                      alt={item.model || item.cat}
                      draggable={false}
                      style={{
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        transform: item.flip ? 'scaleX(-1)' : undefined,
                        filter: 'drop-shadow(0 20px 26px rgba(15,23,42,0.28))',
                        pointerEvents: 'none',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        padding: '18px 10px',
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.9)',
                        border: '2px dashed #94A3B8',
                        textAlign: 'center',
                        fontSize: '13px',
                        fontWeight: 800,
                      }}
                    >
                      {item.model || item.cat}
                    </div>
                  )}
                  {isSel && (
                    <span
                      className="no-print"
                      onPointerDown={(e) => handleItemPointerDown(e, item, 'resize')}
                      onPointerMove={handleItemPointerMove}
                      onPointerUp={handleItemPointerUp}
                      style={{
                        position: 'absolute',
                        right: '-12px',
                        bottom: '-12px',
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        background: '#2563EB',
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: 900,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'nwse-resize',
                      }}
                    >
                      ↘
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <EmptyProductStagePrompt
              interactive={interactive}
              thumbnailMode={thumbnailMode}
              accentColor={theme.accent}
            />
          )
        ) : (
            isDisp
              ? spec.display.customImg
              : isDock
              ? spec.dockHand.customImg || spec.single.customImg
              : spec.single.customImg
          ) ? (
          <img
            data-pop-role="product-img"
            src={
              isDisp
                ? spec.display.customImg
                : isDock
                ? spec.dockHand.customImg || spec.single.customImg
                : spec.single.customImg
            }
            alt="제품 실사"
            style={{
              maxWidth: '94%',
              maxHeight: '94%',
              objectFit: 'contain',
              filter: 'drop-shadow(0 22px 30px rgba(15,23,42,0.26))',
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

      {(hasBase || isMeaningfulPopValue(autoSaveBadge)) && (
        <div style={zoneBoxCss(rBase, zBase.maskBgColor, template.maskSampleText, 6)}>
          {renderMoveHandle(zBase)}
          <div
            data-pop-sector="priceLabel"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            {hasBase && (
              <span
                style={{
                  fontSize: '18.5px',
                  fontWeight: 800,
                  color: zBase.textColor,
                  opacity: 0.84,
                  textDecoration: 'line-through',
                  whiteSpace: 'nowrap',
                }}
              >
                {isDisp ? '출고가 ' : isSub ? '기본 ' : '기준가 '}
                <span {...makeEdProps(baseSection, baseField)}>
                  {baseParts.prefix}
                  {baseParts.num}
                </span>
                {baseParts.unit}
              </span>
            )}
            {isMeaningfulPopValue(autoSaveBadge) && (
              <span
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '16.5px',
                  fontWeight: 900,
                  padding: '4px 13px',
                  borderRadius: '7px',
                  whiteSpace: 'nowrap',
                }}
              >
                {autoSaveBadge}
              </span>
            )}
          </div>
        </div>
      )}

      {hasFinal && (
        <div
          data-pop-role="hero-price"
          style={zoneBoxCss(rFinal, zFinal.maskBgColor, template.maskSampleText, 6)}
        >
          {renderMoveHandle(zFinal)}
          <div
            data-pop-sector="finalPrice"
            data-pop-sized="1"
            style={{
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: '6px',
              whiteSpace: 'nowrap',
              maxWidth: '100%',
            }}
          >
            {heroParts.prefix && (
              <span
                style={{
                  fontSize: `${Math.max(24, Math.round(heroPricePx * 0.36))}px`,
                  fontWeight: 900,
                  color: resolvedPriceCol,
                }}
              >
                {heroParts.prefix.trim()}
              </span>
            )}
            <span
              {...makeEdProps(finalSection, finalField)}
              style={{
                fontFamily: 'Inter, Pretendard, sans-serif',
                fontSize: `${heroPricePx}px`,
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.05em',
                color: resolvedPriceCol,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {heroParts.num}
            </span>
            {heroParts.unit && (
              <span
                style={{
                  fontSize: `${Math.max(24, Math.round(heroPricePx * 0.32))}px`,
                  fontWeight: 900,
                  color: resolvedPriceCol,
                }}
              >
                {heroParts.unit}
              </span>
            )}
          </div>
        </div>
      )}

      {isMeaningfulPopValue(benefitVal) && (
        <div style={zoneBoxCss(rBenefit, zBenefit.maskBgColor, template.maskSampleText, 5)}>
          {renderMoveHandle(zBenefit)}
          <div
            data-pop-sector="benefit"
            {...makeEdProps(benefitSection, benefitField)}
            style={secStyle('benefit', {
              fontSize: '13.5px',
              fontWeight: 800,
              color: zBenefit.textColor,
              lineHeight: 1.32,
              wordBreak: 'keep-all',
            })}
          >
            {benefitVal}
          </div>
        </div>
      )}
    </article>
  );
};

export default StorePopArtboardCustom;
