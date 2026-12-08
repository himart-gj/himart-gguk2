import React, { useRef } from 'react';
import {
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopTemplateDef,
  getActiveVariantForSpec,
  isBuiltinVariant,
  MONTHLY_THEMES_12,
  PackageStageItem,
  StorePopMasterKind,
  StorePopSpec,
} from './storePopStudioConfig';
import StorePopArtboardCustom from './StorePopArtboardCustom';
import { StorePopArtboardDisplay } from './StorePopArtboardDisplay';
import { StorePopArtboardEveryday } from './StorePopArtboardEveryday';
import { StorePopArtboardLimited } from './StorePopArtboardLimited';
import { StorePopArtboardPackage } from './StorePopArtboardPackage';
import { getCachedCustomTemplates } from './storePopCustomTemplateEngine';
import {
  ArtboardSharedCtx,
  HimartOfficialCiSvg,
  MonthlyMotifSvg,
} from './StorePopVectorParts';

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
    section: 'store' | 'single' | 'display' | 'pkg',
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

  const theme =
    MONTHLY_THEMES_12.find((m) => m.m === Number(spec.month)) || MONTHLY_THEMES_12[0];
  const isWide = forceWide != null ? forceWide : spec.fmt === 'TV_16_9';
  const isDark = Boolean(theme.dark);

  const boardW = isWide ? 1280 : 840;
  const boardH = isWide ? 720 : 1188;

  const surfaceBg = isDark ? '#1A1D27' : '#FFFFFF';
  const inkColor = isDark ? '#F8FAFC' : '#16181D';
  const subColor = isDark ? '#94A3B8' : '#525866';
  const lineColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,29,0.12)';
  const notchBg = theme.bg;

  const makeEdProps = (
    section: 'store' | 'single' | 'display' | 'pkg',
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
          padding: isWide ? '22px 48px 14px' : '28px 48px 18px',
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
            fontFamily: 'Inter, Pretendard, sans-serif',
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
    const fInk = useDark ? '#F8FAFC' : inkColor;
    const fSub = useDark ? 'rgba(255,255,255,0.72)' : subColor;
    const fLine = useDark ? 'rgba(255,255,255,0.14)' : lineColor;

    if (!spec.store.showFooter) {
      return (
        <footer
          style={{
            position: 'relative',
            zIndex: 3,
            padding: '13px 48px 18px',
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
          padding: isWide ? '12px 48px 16px' : '16px 48px 22px',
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
    fontFamily: "'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif",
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
    lineColor,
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

export default StorePopArtboard;
