import React, { useRef } from 'react';
import {
  ensureReadableTextOnBg,
  getTypoFontMeta,
  isDarkHexColor,
  mixHexColors,
} from './storePopPaletteAndTypo';
import {
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopTemplateDef,
  getActiveVariantForSpec,
  isBuiltinVariant,
  MONTHLY_THEMES_12,
  MonthlyThemeToken,
  PackageStageItem,
  StorePopMasterKind,
  StorePopSpec,
} from './storePopStudioConfig';
import { StorePopArtboardCompare } from './StorePopArtboardCompare';
import StorePopArtboardCustom from './StorePopArtboardCustom';
import { StorePopArtboardCutting } from './StorePopArtboardCutting';
import { StorePopArtboardDisplay } from './StorePopArtboardDisplay';
import { StorePopArtboardDockHand } from './StorePopArtboardDockHand';
import { StorePopArtboardEveryday } from './StorePopArtboardEveryday';
import { StorePopArtboardLimited } from './StorePopArtboardLimited';
import { StorePopArtboardPackage } from './StorePopArtboardPackage';
import { StorePopArtboardSolution } from './StorePopArtboardSolution';
import { getCachedCustomTemplates } from './storePopCustomTemplateEngine';
import {
  ArtboardSharedCtx,
  EditableSpecSection,
  HimartOfficialCiSvg,
  MonthlyMotifSvg,
} from './StorePopVectorParts';

export function getArtboardNaturalDimensions(
  spec: StorePopSpec,
  forceWide?: boolean
): { boardW: number; boardH: number; isWide: boolean; isA3Landscape: boolean } {
  if (forceWide === true || spec.fmt === 'TV_16_9') {
    return { boardW: 1280, boardH: 720, isWide: true, isA3Landscape: false };
  }
  const wantsLandscapeA3 =
    forceWide !== false &&
    (spec.fmt === 'A3_LANDSCAPE' ||
      spec.fmt === 'A3_SPLIT_A4_2UP' ||
      (spec.tpl === 'compare_best3' && (spec.compareVariant || 'A') === 'A'));

  if (wantsLandscapeA3) {
    return { boardW: 1188, boardH: 840, isWide: true, isA3Landscape: true };
  }
  return { boardW: 840, boardH: 1188, isWide: false, isA3Landscape: false };
}

export interface StorePopArtboardProps {
  spec: StorePopSpec;
  forceWide?: boolean;
  interactive?: boolean;
  thumbnailMode?: boolean;
  selectedPkgItemId?: string | null;
  customTemplates?: CustomPopTemplateDef[];
  onSelectPkgItem?: (id: string | null) => void;
  onUpdatePkgItemTransform?: (id: string, patch: Partial<PackageStageItem>) => void;
  onUpdateCustomZoneRect?: (
    templateId: string,
    role: CustomFieldRole,
    patch: Partial<CustomPopFieldZone>
  ) => void;
  onInlineEdit?: (
    section: EditableSpecSection,
    field: string,
    value: string
  ) => void;
}

export const StorePopArtboard: React.FC<StorePopArtboardProps> = ({
  spec,
  forceWide,
  interactive = false,
  thumbnailMode = false,
  selectedPkgItemId = null,
  customTemplates,
  onSelectPkgItem,
  onUpdatePkgItemTransform,
  onUpdateCustomZoneRect,
  onInlineEdit,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origCx: number;
    origBy: number;
    origScale: number;
  } | null>(null);

  const effectiveInteractive = interactive && !thumbnailMode;

  const baseMonthTheme =
    MONTHLY_THEMES_12.find((m) => m.m === Number(spec.month)) || MONTHLY_THEMES_12[0];

  const cc = spec.colorConfig;
  const hasColorOverride = Boolean(cc?.overrideEnabled);
  const resolvedDark = hasColorOverride
    ? isDarkHexColor(cc.bgColor)
    : Boolean(baseMonthTheme.dark);

  const resolvedBg = hasColorOverride ? cc.bgColor : baseMonthTheme.bg;
  const resolvedPrimary = hasColorOverride ? cc.headerColor : baseMonthTheme.primary;
  const resolvedPriceCol = hasColorOverride ? cc.priceColor : baseMonthTheme.accent;
  const resolvedGold = hasColorOverride ? cc.accentColor : baseMonthTheme.gold;
  const resolvedSurfaceTint = hasColorOverride
    ? resolvedDark
      ? mixHexColors(resolvedBg, '#FFFFFF', 0.08)
      : mixHexColors(resolvedBg, resolvedPrimary, 0.08)
    : baseMonthTheme.surfaceTint;

  const theme: MonthlyThemeToken = hasColorOverride
    ? {
        ...baseMonthTheme,
        bg: resolvedBg,
        surfaceTint: resolvedSurfaceTint,
        primary: resolvedPrimary,
        accent: resolvedPriceCol,
        gold: resolvedGold,
        dark: resolvedDark,
      }
    : baseMonthTheme;

  const { boardW, boardH, isWide } = getArtboardNaturalDimensions(spec, forceWide);
  const isDark = resolvedDark;

  const surfaceBg = isDark ? mixHexColors(theme.bg, '#FFFFFF', 0.06) : '#FFFFFF';
  const inkColor = isDark ? '#F8FAFC' : '#16181D';
  const subColor = isDark ? '#94A3B8' : '#525866';
  const lineColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,29,0.12)';
  const notchBg = theme.bg;

  const rawTitleCol = hasColorOverride ? cc.titleColor : inkColor;
  const titleColor =
    !hasColorOverride || cc.autoContrast
      ? ensureReadableTextOnBg(rawTitleCol, theme.bg, 4.2)
      : rawTitleCol;

  const rawPriceCol = hasColorOverride ? cc.priceColor : theme.accent;
  const priceColor =
    !hasColorOverride || cc.autoContrast
      ? ensureReadableTextOnBg(rawPriceCol, surfaceBg, 3.4)
      : rawPriceCol;

  const typoMeta = getTypoFontMeta(spec.typoConfig);

  const makeEdProps = (
    section: EditableSpecSection,
    field: string
  ): React.HTMLAttributes<HTMLElement> => {
    if (!effectiveInteractive || !onInlineEdit) return {};
    return {
      contentEditable: true,
      suppressContentEditableWarning: true,
      spellCheck: false,
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        onInlineEdit(section, field, (e.currentTarget.innerText || '').trim());
      },
    };
  };

  const handleItemPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    item: PackageStageItem,
    mode: 'move' | 'resize'
  ) => {
    if (!effectiveInteractive || !onUpdatePkgItemTransform) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture error
    }
    onSelectPkgItem?.(item.id);
    dragStateRef.current = {
      id: item.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origCx: item.cx,
      origBy: item.by,
      origScale: item.scale || 1,
    };
  };

  const handleItemPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const ds = dragStateRef.current;
    if (!ds || !stageRef.current || !onUpdatePkgItemTransform) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = (e.clientX - ds.startX) / rect.width;
    const dy = (e.clientY - ds.startY) / rect.height;

    if (ds.mode === 'move') {
      const nextCx = Math.max(0.08, Math.min(0.92, ds.origCx + dx));
      const nextBy = Math.max(0.32, Math.min(0.98, ds.origBy + dy));
      onUpdatePkgItemTransform(ds.id, {
        cx: Number(nextCx.toFixed(4)),
        by: Number(nextBy.toFixed(4)),
      });
    } else {
      const delta = (dx + dy) * 1.45;
      const nextScale = Math.max(0.42, Math.min(2.35, ds.origScale + delta));
      onUpdatePkgItemTransform(ds.id, {
        scale: Number(nextScale.toFixed(3)),
      });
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

  const renderMasthead = (
    rightEditionLabel: string,
    opts?: { darkBg?: boolean; rightColor?: string; noBorder?: boolean }
  ) => {
    const useDark = opts?.darkBg != null ? opts.darkBg : isDark;
    const rightCol = opts?.rightColor || (useDark ? theme.gold : theme.primary);
    const borderCol = useDark ? 'rgba(255,255,255,0.16)' : lineColor;

    return (
      <header
        style={{
          position: 'relative',
          zIndex: 3,
          padding: isWide ? '20px 46px 14px' : '26px 46px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: opts?.noBorder ? 'none' : `1.5px solid ${borderCol}`,
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <HimartOfficialCiSvg white={useDark} heightPx={26} />
          <span
            {...makeEdProps('store', 'branchName')}
            style={{
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: useDark ? '#FFFFFF' : inkColor,
              paddingLeft: '12px',
              borderLeft: `1.5px solid ${borderCol}`,
              whiteSpace: 'nowrap',
            }}
          >
            {spec.store.branchName}
          </span>
        </div>
        <span
          style={{
            fontFamily: typoMeta.numberFamily,
            fontSize: '12.5px',
            fontWeight: 900,
            letterSpacing: '0.16em',
            color: rightCol,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {rightEditionLabel}
        </span>
      </header>
    );
  };

  const renderFooter = (rightPrefix = '상담 문의', darkOverride?: boolean) => {
    const useDark = darkOverride != null ? darkOverride : isDark;
    const fInk = useDark ? '#F8FAFC' : '#0F172A';
    const fSub = useDark ? 'rgba(255,255,255,0.74)' : '#525866';
    const fLine = useDark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,29,0.12)';

    if (!spec.store.showFooter) {
      return (
        <footer
          style={{
            position: 'relative',
            zIndex: 3,
            padding: '13px 46px 18px',
            borderTop: `1px solid ${fLine}`,
            fontSize: '13px',
            color: fSub,
            fontWeight: 600,
          }}
        >
          ※ 표시된 최대혜택가는 제휴카드 전월 실적 충족 기준이며, 행사 조건은 재고 소진 시 조기 종료될 수 있습니다.
        </footer>
      );
    }

    return (
      <footer
        style={{
          position: 'relative',
          zIndex: 3,
          padding: isWide ? '12px 46px 16px' : '16px 46px 22px',
          borderTop: `1.5px solid ${fLine}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          fontSize: '14px',
          fontWeight: 600,
          color: fSub,
          background: useDark ? 'rgba(0,0,0,0.32)' : 'rgba(255,255,255,0.52)',
        }}
      >
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <b style={{ color: fInk, fontWeight: 800 }}>
            롯데하이마트 <span {...makeEdProps('store', 'branchName')}>{spec.store.branchName}</span>
          </b>{' '}
          · <span {...makeEdProps('store', 'addr')}>{spec.store.addr}</span>
        </span>
        <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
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
            top: '50%',
            marginTop: '-12px',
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
            top: '50%',
            marginTop: '-12px',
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
    fontFamily: "'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif",
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    boxSizing: 'border-box',
    userSelect: effectiveInteractive ? 'text' : 'none',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
    textRendering: 'geometricPrecision',
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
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
      <MonthlyMotifSvg
        month={theme.m}
        primary={theme.primary}
        accent={theme.accent}
        gold={theme.gold}
      />
    </div>
  );

  const normalizedTpl: StorePopMasterKind =
    (spec.tpl as string) === 'monthly' ? 'everyday' : spec.tpl;
  const normalizedSpec: StorePopSpec = { ...spec, tpl: normalizedTpl };

  const sharedCtx: ArtboardSharedCtx = {
    spec: normalizedSpec,
    theme,
    isWide,
    isDark,
    boardW,
    boardH,
    surfaceBg,
    inkColor,
    subColor,
    titleColor,
    priceColor,
    lineColor,
    headlineFontFamily: typoMeta.headlineFamily,
    numberFontFamily: typoMeta.numberFamily,
    titleScale: typoMeta.titleScale,
    priceScale: typoMeta.priceScale,
    baseBoardStyle,
    ornamentLayer,
    interactive: effectiveInteractive,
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
  };

  const renderInnerArtboard = () => {
    const activeVariant = getActiveVariantForSpec(normalizedSpec);
    if (!isBuiltinVariant(activeVariant)) {
      const pool = customTemplates || getCachedCustomTemplates();
      const matchedCustom = pool.find((c) => c.id === activeVariant);
      if (matchedCustom) {
        return (
          <StorePopArtboardCustom
            ctx={sharedCtx}
            template={matchedCustom}
            onUpdateZoneRect={onUpdateCustomZoneRect}
          />
        );
      }
    }

    if (normalizedTpl === 'dock_hand') {
      return <StorePopArtboardDockHand ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'compare_best3') {
      return <StorePopArtboardCompare ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'edge_cutting') {
      return <StorePopArtboardCutting ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'solution_exp') {
      return <StorePopArtboardSolution ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'everyday') {
      return <StorePopArtboardEveryday ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'limited') {
      return <StorePopArtboardLimited ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'package') {
      return <StorePopArtboardPackage ctx={sharedCtx} />;
    }
    return <StorePopArtboardDisplay ctx={sharedCtx} />;
  };

  const needsHeadlineTypoSync =
    typoMeta.style !== 'modern' || Math.abs(typoMeta.titleScale - 1) > 0.02;

  return (
    <div
      data-pop-typo-scope={typoMeta.style}
      style={{ display: 'contents' }}
    >
      {needsHeadlineTypoSync && (
        <style>{`
          [data-pop-typo-scope="${typoMeta.style}"] [data-pop-role="headline"] {
            font-family: ${typoMeta.headlineFamily} !important;
          }
        `}</style>
      )}
      {renderInnerArtboard()}
    </div>
  );
};

export default StorePopArtboard;
