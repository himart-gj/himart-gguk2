import React, { useRef } from 'react';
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
    boardW,
    boardH,
    baseBoardStyle,
    interactive,
    thumbnailMode,
    selectedPkgItemId,
    stageRef,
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

  // 와이드(TV 16:9) 출력 시 세로형 커스텀 시안의 좌표를 16:9 2단 구도로 자동 적응 매핑
  const resolveRect = (z: CustomPopFieldZone) => {
    const tplIsPortrait = (template.aspect || 0.7) < 1.05;
    if (isWide && tplIsPortrait) {
      if (z.role === 'productStage') {
        return { x: 0.53, y: 0.1, w: 0.42, h: 0.8, align: 'center' as const };
      }
      if (z.role === 'branchName') return { x: 0.05, y: 0.05, w: 0.42, h: 0.06, align: 'left' as const };
      if (z.role === 'kicker') return { x: 0.05, y: 0.14, w: 0.44, h: 0.06, align: 'left' as const };
      if (z.role === 'headline') return { x: 0.05, y: 0.22, w: 0.45, h: 0.2, align: 'left' as const };
      if (z.role === 'modelInfo') return { x: 0.05, y: 0.45, w: 0.45, h: 0.1, align: 'left' as const };
      if (z.role === 'basePrice') return { x: 0.05, y: 0.62, w: 0.3, h: 0.07, align: 'left' as const };
      if (z.role === 'finalPrice') return { x: 0.05, y: 0.7, w: 0.45, h: 0.16, align: 'left' as const };
      return { x: 0.05, y: 0.88, w: 0.46, h: 0.07, align: 'left' as const };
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
          opacity: 0.65,
        }}
      >
        ✥ 이동
      </span>
    );
  };

  // 현재 테마 데이터 매핑
  const tpl = spec.tpl;
  const isPkg = tpl === 'package';
  const isDisp = tpl === 'display';
  const isSub = isPkg && spec.pkg.saleMode === 'sub';

  const kickerVal = isPkg
    ? spec.pkg.subKicker
    : isDisp
    ? spec.display.badgeText
    : spec.single.kicker;
  const kickerSection = isPkg ? 'pkg' : isDisp ? 'display' : 'single';
  const kickerField = isPkg ? 'subKicker' : isDisp ? 'badgeText' : 'kicker';

  const headlineVal = isPkg
    ? spec.pkg.title
    : isDisp
    ? spec.display.headline
    : spec.single.headline;
  const headlineSection = isPkg ? 'pkg' : isDisp ? 'display' : 'single';
  const headlineField = isPkg ? 'title' : 'headline';

  const rawBase = isPkg
    ? spec.pkg.baseTotal
    : isDisp
    ? spec.display.listPrice
    : spec.single.basePrice;
  const baseSection = isPkg ? 'pkg' : isDisp ? 'display' : 'single';
  const baseField = isPkg ? 'baseTotal' : isDisp ? 'listPrice' : 'basePrice';

  const rawFinal = isPkg
    ? spec.pkg.finalTotal
    : isDisp
    ? spec.display.showExtraCard && spec.display.extraCardPrice
      ? spec.display.extraCardPrice
      : spec.display.displayPrice
    : spec.single.finalPrice;
  const finalSection = isPkg ? 'pkg' : isDisp ? 'display' : 'single';
  const finalField = isPkg
    ? 'finalTotal'
    : isDisp
    ? spec.display.showExtraCard
      ? 'extraCardPrice'
      : 'displayPrice'
    : 'finalPrice';

  const benefitVal = isPkg
    ? [
        spec.pkg.showCardBenefit ? `${spec.pkg.cardBenefitTitle}: ${spec.pkg.cardBenefitDesc}` : '',
        spec.pkg.showPreedBenefit ? `${spec.pkg.preedBenefitTitle}: ${spec.pkg.preedBenefitDesc}` : '',
      ]
        .filter(Boolean)
        .join(' · ') || spec.pkg.condNote
    : isDisp
    ? spec.display.benefit
    : spec.single.benefit;
  const benefitSection = isPkg ? 'pkg' : isDisp ? 'display' : 'single';
  const benefitField = isPkg ? 'condNote' : 'benefit';

  const hasFinal = Boolean(rawFinal);
  const dispFinalNum = hasFinal
    ? formatManwonDisplay(rawFinal)
    : thumbnailMode
    ? isSub
      ? '14.9'
      : '249'
    : interactive
    ? '000'
    : '';
  const dispBaseNum = rawBase
    ? formatManwonDisplay(rawBase)
    : thumbnailMode
    ? isSub
      ? '23.8'
      : '289'
    : '';

  const nBase = parseManwonNumber(rawBase);
  const nFin = parseManwonNumber(rawFinal);
  const autoSaveBadge =
    (!isDisp &&
      (isPkg ? spec.pkg.saveOverride : spec.single.saveOverride)) ||
    (Number.isFinite(nBase) && Number.isFinite(nFin) && nBase > nFin
      ? isSub
        ? `월 -${Math.round((nBase - nFin) * 10) / 10}만 절감`
        : `-${Math.round((nBase - nFin) * 10) / 10}만원 혜택`
      : '');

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

  const baseHeroPx = Math.min(98, Math.max(54, Math.round(rFinal.h * boardH * 0.74)));
  const heroPricePx = calcHeroPriceFontPx(dispFinalNum, baseHeroPx, 36);
  const baseHeadPx = Math.min(62, Math.max(32, Math.round(rHeadline.h * boardH * 0.44)));
  const headlinePx = calcHeadlineFontPx(headlineVal, baseHeadPx, 26);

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
      {/* 1. 업로드한 커스텀 디자인 원본 배경 이미지 */}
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

      {/* 2. 지점명 영역 */}
      <div style={zoneBoxCss(rBranch, zBranch.maskBgColor, template.maskSampleText, 5)}>
        {renderMoveHandle(zBranch)}
        <span
          {...makeEdProps('store', 'branchName')}
          style={{
            fontSize: '18px',
            fontWeight: 900,
            color: zBranch.textColor,
            letterSpacing: '-0.02em',
          }}
        >
          롯데하이마트 {spec.store.branchName}
        </span>
      </div>

      {/* 3. 상단 포인트 배지 / 키커 */}
      <div
        data-pop-role="kicker"
        style={zoneBoxCss(rKicker, zKicker.maskBgColor, template.maskSampleText, 5)}
      >
        {renderMoveHandle(zKicker)}
        <span
          {...makeEdProps(kickerSection, kickerField)}
          style={{
            display: 'inline-block',
            background: theme.accent,
            color: '#FFFFFF',
            fontSize: '15.5px',
            fontWeight: 900,
            padding: '5px 15px',
            borderRadius: '99px',
            letterSpacing: '-0.01em',
          }}
        >
          {kickerVal}
        </span>
      </div>

      {/* 4. 메인 헤드라인 */}
      <div style={zoneBoxCss(rHeadline, zHeadline.maskBgColor, template.maskSampleText, 5)}>
        {renderMoveHandle(zHeadline)}
        <h1
          data-pop-role="headline"
          {...makeEdProps(headlineSection, headlineField)}
          style={{
            fontSize: `${headlinePx}px`,
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '-0.04em',
            color: zHeadline.textColor,
            wordBreak: 'keep-all',
            margin: 0,
          }}
        >
          {headlineVal}
        </h1>
      </div>

      {/* 5. 브랜드 · 품목명 · 모델코드 */}
      <div style={zoneBoxCss(rModel, zModel.maskBgColor, template.maskSampleText, 5)}>
        {renderMoveHandle(zModel)}
        {isPkg ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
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
                    background: 'rgba(15,23,42,0.82)',
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: 800,
                    padding: '4px 11px',
                    borderRadius: '99px',
                  }}
                >
                  {idx + 1}. {it.cat} {it.model ? `(${it.model})` : ''}
                </span>
              ))
            ) : (
              <span style={{ fontSize: '16px', fontWeight: 800, color: zModel.textColor, opacity: 0.7 }}>
                {thumbnailMode ? 'TV + 냉장고 + 세탁건조기 세트' : '좌측에서 세트 품목을 추가해 주세요'}
              </span>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span
              {...makeEdProps(isDisp ? 'display' : 'single', 'brandCat')}
              style={{
                fontSize: '18.5px',
                fontWeight: 800,
                color: zModel.textColor,
              }}
            >
              {(isDisp ? spec.display.brandCat : spec.single.brandCat) ||
                (thumbnailMode ? '프리미엄 가전' : interactive ? '브랜드 · 품목명' : '')}
            </span>
            <code
              {...makeEdProps(isDisp ? 'display' : 'single', 'modelCode')}
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: '20px',
                fontWeight: 900,
                color: theme.accent,
              }}
            >
              {(isDisp ? spec.display.modelCode : spec.single.modelCode) ||
                (thumbnailMode ? 'CUSTOM-01' : interactive ? '모델코드' : '')}
            </code>
          </div>
        )}
      </div>

      {/* 6. 제품 실사 누끼 스테이지 (단품 또는 세트 다품목 드래그·리사이즈 무대) */}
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
              const widthPct = Math.max(12, Math.min(78, (item.baseW || 0.24) * 150 * (item.scale || 1)));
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
        ) : (isDisp ? spec.display.customImg : spec.single.customImg) ? (
          <img
            data-pop-role="product-img"
            src={isDisp ? spec.display.customImg : spec.single.customImg}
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

      {/* 7. 기준가 / 정상가 */}
      {(dispBaseNum || interactive) && (
        <div style={zoneBoxCss(rBase, zBase.maskBgColor, template.maskSampleText, 6)}>
          {renderMoveHandle(zBase)}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontSize: '18.5px',
                fontWeight: 800,
                color: zBase.textColor,
                opacity: 0.78,
                textDecoration: dispBaseNum ? 'line-through' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              {isDisp ? '출고가 ' : isSub ? '월 기본료 ' : '기준가 '}
              <span {...makeEdProps(baseSection, baseField)}>
                {dispBaseNum || (interactive ? '000' : '')}
              </span>
              만원
            </span>
            {autoSaveBadge && (
              <span
                style={{
                  background: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                {autoSaveBadge}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 8. 최종 최대혜택가 (자릿수 자동 스케일 & 줄바꿈 원천 차단) */}
      <div
        data-pop-role="hero-price"
        style={zoneBoxCss(rFinal, zFinal.maskBgColor, template.maskSampleText, 6)}
      >
        {renderMoveHandle(zFinal)}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: '6px',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
          }}
        >
          {isSub && (
            <span
              style={{
                fontSize: `${Math.max(22, Math.round(heroPricePx * 0.36))}px`,
                fontWeight: 900,
                color: zFinal.textColor,
              }}
            >
              월
            </span>
          )}
          <span
            {...makeEdProps(finalSection, finalField)}
            style={{
              fontFamily: 'Inter, Pretendard, sans-serif',
              fontSize: hasFinal || thumbnailMode ? `${heroPricePx}px` : '44px',
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: '-0.05em',
              color: zFinal.textColor,
              fontVariantNumeric: 'tabular-nums',
              opacity: hasFinal || thumbnailMode ? 1 : interactive ? 0.3 : 0,
            }}
          >
            {dispFinalNum}
          </span>
          {(hasFinal || interactive || thumbnailMode) && (
            <span
              style={{
                fontSize: `${Math.max(22, Math.round(heroPricePx * 0.34))}px`,
                fontWeight: 900,
                color: zFinal.textColor,
              }}
            >
              만원
            </span>
          )}
        </div>
      </div>

      {/* 9. 하단 혜택 조건 / 유의 문구 */}
      <div style={zoneBoxCss(rBenefit, zBenefit.maskBgColor, template.maskSampleText, 5)}>
        {renderMoveHandle(zBenefit)}
        <div
          {...makeEdProps(benefitSection, benefitField)}
          style={{
            fontSize: '14.5px',
            fontWeight: 700,
            color: zBenefit.textColor,
            lineHeight: 1.35,
            wordBreak: 'keep-all',
          }}
        >
          {benefitVal}
        </div>
      </div>
    </article>
  );
};

export default StorePopArtboardCustom;
