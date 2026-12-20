import React, { useRef } from 'react';
import {
  applySectorStyleOverride,
  deriveDesignerMicroTokens,
  ensureReadableTextOnBg,
  FreePopTextBox,
  getPopFontMetaById,
  getTypoFontMeta,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
  PopSectorKey,
} from './storePopPaletteAndTypo';
import {
  CustomExplainCanvasZone,
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopTemplateDef,
  getActiveVariantForSpec,
  isBuiltinVariant,
  isValidHigherBasePrice,
  MONTHLY_THEMES_12,
  MonthlyThemeToken,
  PackageStageItem,
  StorePopMasterKind,
  StorePopSpec,
} from './storePopStudioConfig';
import { StorePopArtboardCompare } from './StorePopArtboardCompare';
import StorePopArtboardCustom from './StorePopArtboardCustom';
import { StorePopArtboardCutting } from './StorePopArtboardCutting';
import type {
  CuttingLayerKey,
  CuttingLayerOffset,
  SelectedCuttingLayerTarget,
} from './storePopIspConfig';
import { StorePopArtboardDisplay } from './StorePopArtboardDisplay';
import { StorePopArtboardDockHand } from './StorePopArtboardDockHand';
import { StorePopArtboardEveryday } from './StorePopArtboardEveryday';
import { StorePopArtboardHybrid } from './StorePopArtboardHybrid';
import { StorePopArtboardMixedSet } from './StorePopArtboardMixedSet';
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
  const wantsLandscape =
    forceWide !== false &&
    (spec.fmt === 'A3_LANDSCAPE' ||
      spec.fmt === 'A4_LANDSCAPE' ||
      spec.fmt === 'A3_SPLIT_A4_2UP' ||
      spec.fmt === 'CUTTING_A4_1UP' ||
      spec.fmt === 'CUTTING_A3_1UP' ||
      spec.fmt === 'CUTTING_A3_SPLIT_A4_2UP');

  if (wantsLandscape) {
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
  selectedFreeTextId?: string | null;
  selectedCuttingTarget?: SelectedCuttingLayerTarget | null;
  customTemplates?: CustomPopTemplateDef[];
  onSelectCuttingTarget?: (target: SelectedCuttingLayerTarget | null) => void;
  onUpdateCuttingLayerOffset?: (
    badgeIndex: number,
    layer: CuttingLayerKey,
    offset: CuttingLayerOffset
  ) => void;
  onUpdateCuttingBadgeScale?: (badgeIndex: number, nextBadgeScale: number) => void;
  onSelectPkgItem?: (id: string | null) => void;
  onUpdatePkgItemTransform?: (id: string, patch: Partial<PackageStageItem>) => void;
  onSelectFreeText?: (id: string | null) => void;
  onUpdateFreeTextBox?: (id: string, patch: Partial<FreePopTextBox>) => void;
  onUpdateCustomZoneRect?: (
    templateId: string,
    role: CustomFieldRole,
    patch: Partial<CustomPopFieldZone>
  ) => void;
  onUpdateCustomExplainZone?: (
    templateId: string,
    slotIndex: number,
    patch: Partial<CustomExplainCanvasZone>
  ) => void;
  onInlineEdit?: (
    section: EditableSpecSection,
    field: string,
    value: string
  ) => void;
}

function sanitizeSpecBasePricesForRender(raw: StorePopSpec): StorePopSpec {
  const dispHero =
    raw.display?.showExtraCard && raw.display?.extraCardPrice
      ? raw.display.extraCardPrice
      : raw.display?.displayPrice;
  return {
    ...raw,
    single: raw.single
      ? {
          ...raw.single,
          basePrice: isValidHigherBasePrice(raw.single.basePrice, raw.single.finalPrice)
            ? raw.single.basePrice
            : '',
        }
      : raw.single,
    display: raw.display
      ? {
          ...raw.display,
          listPrice: isValidHigherBasePrice(raw.display.listPrice, dispHero)
            ? raw.display.listPrice
            : '',
        }
      : raw.display,
    dockHand: raw.dockHand
      ? {
          ...raw.dockHand,
          listPrice: isValidHigherBasePrice(raw.dockHand.listPrice, raw.dockHand.salePrice)
            ? raw.dockHand.listPrice
            : '',
        }
      : raw.dockHand,
    pkg: raw.pkg
      ? {
          ...raw.pkg,
          baseTotal: isValidHigherBasePrice(raw.pkg.baseTotal, raw.pkg.finalTotal)
            ? raw.pkg.baseTotal
            : '',
        }
      : raw.pkg,
    hybrid: raw.hybrid
      ? {
          ...raw.hybrid,
          generalBaseTotalMan: isValidHigherBasePrice(
            raw.hybrid.generalBaseTotalMan,
            raw.hybrid.generalFinalTotalMan
          )
            ? raw.hybrid.generalBaseTotalMan
            : '',
          items: Array.isArray(raw.hybrid.items)
            ? raw.hybrid.items.map((it) => ({
                ...it,
                basePriceMan: isValidHigherBasePrice(it.basePriceMan, it.finalPriceMan)
                  ? it.basePriceMan
                  : '',
              }))
            : raw.hybrid.items,
        }
      : raw.hybrid,
    mixedSet: raw.mixedSet
      ? {
          ...raw.mixedSet,
          generalBaseTotalMan: isValidHigherBasePrice(
            raw.mixedSet.generalBaseTotalMan,
            raw.mixedSet.generalFinalTotalMan
          )
            ? raw.mixedSet.generalBaseTotalMan
            : '',
          items: Array.isArray(raw.mixedSet.items)
            ? raw.mixedSet.items.map((it) => ({
                ...it,
                basePriceMan: isValidHigherBasePrice(it.basePriceMan, it.finalPriceMan)
                  ? it.basePriceMan
                  : '',
              }))
            : raw.mixedSet.items,
        }
      : raw.mixedSet,
    compare: raw.compare
      ? {
          ...raw.compare,
          models: Array.isArray(raw.compare.models)
            ? raw.compare.models.map((m) => ({
                ...m,
                basePriceText: isValidHigherBasePrice(m.basePriceText, m.salePriceText)
                  ? m.basePriceText
                  : '',
              }))
            : raw.compare.models,
        }
      : raw.compare,
  };
}

export const StorePopArtboard: React.FC<StorePopArtboardProps> = ({
  spec: rawSpec,
  forceWide,
  interactive = false,
  thumbnailMode = false,
  selectedPkgItemId = null,
  selectedFreeTextId = null,
  selectedCuttingTarget = null,
  customTemplates,
  onSelectCuttingTarget,
  onUpdateCuttingLayerOffset,
  onUpdateCuttingBadgeScale,
  onSelectPkgItem,
  onUpdatePkgItemTransform,
  onSelectFreeText,
  onUpdateFreeTextBox,
  onUpdateCustomZoneRect,
  onUpdateCustomExplainZone,
  onInlineEdit,
}) => {
  const spec = sanitizeSpecBasePricesForRender(rawSpec);
  const rootBoardRef = useRef<HTMLDivElement | null>(null);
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

  const freeTextDragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origFontSizePx: number;
  } | null>(null);

  const effectiveInteractive = interactive && !thumbnailMode;

  const baseMonthTheme =
    MONTHLY_THEMES_12.find((m) => m.m === Number(spec.month)) || MONTHLY_THEMES_12[11];

  const cc = spec.colorConfig;
  const hasColorOverride = cc ? cc.overrideEnabled !== false : false;
  const microTokens = hasColorOverride && cc ? deriveDesignerMicroTokens(cc) : null;
  const resolvedBg = microTokens ? microTokens.bg : baseMonthTheme.bg;
  const resolvedDark = microTokens ? microTokens.isDarkBg : isDarkHexColor(resolvedBg);
  const resolvedCard = microTokens
    ? microTokens.cardBg
    : resolvedDark
    ? mixHexColors(baseMonthTheme.bg, '#FFFFFF', 0.06)
    : '#FFFFFF';

  const resolvedPrimary = microTokens ? microTokens.primary : baseMonthTheme.primary;
  const resolvedPriceCol = microTokens ? microTokens.priceFocal : baseMonthTheme.accent;
  const resolvedGold = microTokens ? microTokens.goldAccent : baseMonthTheme.gold;
  const resolvedSurfaceTint = microTokens ? microTokens.surfaceTint : baseMonthTheme.surfaceTint;

  const theme: MonthlyThemeToken = microTokens
    ? {
        ...baseMonthTheme,
        bg: resolvedBg,
        surfaceTint: resolvedSurfaceTint,
        primary: resolvedPrimary,
        accent: resolvedPriceCol,
        gold: resolvedGold,
        aura: microTokens.auraCss,
        dark: resolvedDark,
      }
    : baseMonthTheme;

  const { boardW, boardH, isWide } = getArtboardNaturalDimensions(spec, forceWide);
  const isDark = resolvedDark;

  const surfaceBg = resolvedCard;
  const cardDark = isDarkHexColor(surfaceBg);
  const inkColor = microTokens ? microTokens.inkColor : cardDark ? '#F8FAFC' : '#16181D';
  const subColor = microTokens ? microTokens.subColor : cardDark ? '#CBD5E1' : '#525866';
  const lineColor = microTokens
    ? microTokens.lineColor
    : cardDark
    ? 'rgba(255,255,255,0.16)'
    : 'rgba(22,24,29,0.12)';
  const notchBg = theme.bg;

  const manualSlots = cc?.manualSlots || {};
  const lockedSlots = cc?.lockedSlots || {};
  const rawTitleCol = hasColorOverride && cc ? cc.titleColor : isDark ? '#F8FAFC' : '#16181D';
  const titleColor =
    manualSlots.titleColor || lockedSlots.titleColor || (hasColorOverride && cc && !cc.autoContrast)
      ? rawTitleCol
      : ensureReadableTextOnBg(rawTitleCol, theme.bg, 4.2);

  const rawPriceCol = hasColorOverride && cc ? cc.priceColor : theme.accent;
  const priceColor =
    manualSlots.priceColor || lockedSlots.priceColor || (hasColorOverride && cc && !cc.autoContrast)
      ? rawPriceCol
      : ensureReadableTextOnBg(rawPriceCol, surfaceBg, 3.6);

  const typoMeta = getTypoFontMeta(spec.typoConfig);

  const secStyle = (
    sector: PopSectorKey,
    base: React.CSSProperties = {}
  ): React.CSSProperties => {
    const ov = spec.sectorStyles?.[sector];
    return applySectorStyleOverride(base, ov);
  };

  const resolveSectorForField = (_section: EditableSpecSection, field: string): PopSectorKey => {
    if (
      field === 'kicker' ||
      field === 'stockBadge' ||
      field === 'badgeText' ||
      field === 'conditionGrade' ||
      field === 'subKicker' ||
      field === 'topTargetKicker' ||
      field === 'topKicker' ||
      field === 'period' ||
      field === 'categoryTag' ||
      field === 'vsHighlightLabel' ||
      field === 'priceTopBadge' ||
      field === 'subTopBadge' ||
      field === 'liveStatusBadge' ||
      field === 'zone1Badge' ||
      field === 'zone2Badge' ||
      field === 'zeroAddonCat' ||
      field === 'generalZoneTitle' ||
      field === 'subZoneTitle'
    ) {
      return 'kicker';
    }
    if (
      field === 'headline' ||
      field === 'title' ||
      field === 'tileKeyword' ||
      field === 'featureOneLine' ||
      field === 'mainHeadline' ||
      field === 'boardTitle'
    ) {
      return 'headline';
    }
    if (
      field === 'lead' ||
      field === 'twoLineSubHeadline' ||
      field === 'painQuestion' ||
      field === 'boardSubtitle' ||
      field === 'faq1Q' ||
      field === 'faq2Q' ||
      field === 'faq3Q'
    ) {
      return 'subhead';
    }
    if (field === 'brandCat' || field === 'modelCode' || field === 'zeroAddonModel') {
      return 'model';
    }
    if (
      field === 'specs' ||
      field === 'trustPills' ||
      field === 'specPills' ||
      field === 'subLead' ||
      field === 'beforeTitle' ||
      field === 'beforeDesc' ||
      field === 'afterTitle' ||
      field === 'afterDesc' ||
      field === 'trustChecklist' ||
      field === 'zone1Title' ||
      field === 'zone1Desc' ||
      field === 'zone2Title' ||
      field === 'zone2Desc' ||
      field === 'faq1A' ||
      field === 'faq2A' ||
      field === 'faq3A'
    ) {
      return 'body';
    }
    if (
      field === 'basePrice' ||
      field === 'listPrice' ||
      field === 'baseTotal' ||
      field === 'priceLabel' ||
      field === 'subPriceLabel' ||
      field === 'priceLabel1' ||
      field === 'priceLabel2' ||
      field === 'generalPriceLabel' ||
      field === 'subPriceLabel' ||
      field === 'generalBaseTotalMan'
    ) {
      return 'priceLabel';
    }
    if (
      field === 'finalPrice' ||
      field === 'displayPrice' ||
      field === 'extraCardPrice' ||
      field === 'finalTotal' ||
      field === 'salePrice' ||
      field === 'subMonthlyText' ||
      field === 'priceValue1' ||
      field === 'priceValue2' ||
      field === 'generalFinalTotalMan'
    ) {
      return 'finalPrice';
    }
    if (
      field === 'benefit' ||
      field === 'saveOverride' ||
      field === 'cardBenefitTitle' ||
      field === 'cardBenefitDesc' ||
      field === 'preedBenefitTitle' ||
      field === 'preedBenefitDesc' ||
      field === 'cardBenefitNote' ||
      field === 'subPeriodNote' ||
      field === 'zeroAddonOrigFee' ||
      field === 'generalSaveOverride' ||
      field === 'generalBenefitLine' ||
      field === 'subBenefitLine' ||
      field === 'combinedSummaryNote' ||
      field === 'generalSaveBadge' ||
      field === 'generalBenefitDesc' ||
      field === 'subBenefitDesc' ||
      field === 'synergyBannerText'
    ) {
      return 'benefit';
    }
    return 'footer';
  };

  const makeEdProps = (
    section: EditableSpecSection,
    field: string
  ): React.HTMLAttributes<HTMLElement> => {
    const sector = resolveSectorForField(section, field);
    const baseAttrs: Record<string, any> = {
      'data-pop-sector': sector,
    };
    if (!effectiveInteractive || !onInlineEdit) return baseAttrs;
    return {
      ...baseAttrs,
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
      // ignore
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
      const nextScale = Math.max(0.3, Math.min(3.2, ds.origScale + delta));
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

  const handleFreeTextPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    box: FreePopTextBox,
    mode: 'move' | 'resize'
  ) => {
    if (!effectiveInteractive || !onUpdateFreeTextBox) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onSelectFreeText?.(box.id);
    freeTextDragRef.current = {
      id: box.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: box.x,
      origY: box.y,
      origW: box.w,
      origFontSizePx: box.fontSizePx,
    };
  };

  const handleFreeTextPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const fds = freeTextDragRef.current;
    if (!fds || !rootBoardRef.current || !onUpdateFreeTextBox) return;
    const rect = rootBoardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = (e.clientX - fds.startX) / rect.width;
    const dy = (e.clientY - fds.startY) / rect.height;

    if (fds.mode === 'move') {
      const nx = Math.max(0.04, Math.min(0.96, fds.origX + dx));
      const ny = Math.max(0.03, Math.min(0.97, fds.origY + dy));
      onUpdateFreeTextBox(fds.id, {
        x: Number(nx.toFixed(4)),
        y: Number(ny.toFixed(4)),
      });
    } else {
      const nw = Math.max(0.12, Math.min(0.96, fds.origW + dx * 1.4));
      const scaleFactor = Math.max(0.3, Math.min(4.0, 1 + (dx + dy) * 1.3));
      const nfs = Math.max(10, Math.min(260, Math.round(fds.origFontSizePx * scaleFactor)));
      onUpdateFreeTextBox(fds.id, {
        w: Number(nw.toFixed(3)),
        fontSizePx: nfs,
      });
    }
  };

  const handleFreeTextPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!freeTextDragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    freeTextDragRef.current = null;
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
          {isMeaningfulPopValue(spec.store.branchName) && (
            <span
              {...makeEdProps('store', 'branchName')}
              style={{
                fontSize: '18px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: useDark ? '#FFFFFF' : titleColor,
                paddingLeft: '12px',
                borderLeft: `1.5px solid ${borderCol}`,
                whiteSpace: 'nowrap',
              }}
            >
              {spec.store.branchName}
            </span>
          )}
        </div>
        {isMeaningfulPopValue(rightEditionLabel) && (
          <span
            data-pop-sector="kicker"
            data-pop-sized="1"
            style={secStyle('kicker', {
              fontFamily: typoMeta.numberFamily,
              fontSize: '12.5px',
              fontWeight: 900,
              letterSpacing: '0.16em',
              color: rightCol,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            })}
          >
            {rightEditionLabel}
          </span>
        )}
      </header>
    );
  };

  const renderFooter = (rightPrefix = '상담 문의', darkOverride?: boolean) => {
    const useDark = darkOverride != null ? darkOverride : isDark;
    const fInk = useDark ? '#F8FAFC' : '#0F172A';
    const fSub = useDark ? 'rgba(255,255,255,0.74)' : '#525866';
    const fLine = useDark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,29,0.12)';

    if (!spec.store.showFooter) {
      return null;
    }

    const hasBranch = isMeaningfulPopValue(spec.store.branchName);
    const hasAddr = isMeaningfulPopValue(spec.store.addr);
    const hasTel = isMeaningfulPopValue(spec.store.tel);
    if (!hasBranch && !hasAddr && !hasTel) {
      return null;
    }

    const effPrefix =
      spec.store.footerPrefix !== undefined ? spec.store.footerPrefix : rightPrefix;

    return (
      <footer
        data-pop-sector="footer"
        data-pop-sized="1"
        style={secStyle('footer', {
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
        })}
      >
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {hasBranch && (
            <b style={{ color: fInk, fontWeight: 800 }}>
              롯데하이마트 <span {...makeEdProps('store', 'branchName')}>{spec.store.branchName}</span>
            </b>
          )}
          {hasBranch && hasAddr ? ' · ' : ''}
          {hasAddr && <span {...makeEdProps('store', 'addr')}>{spec.store.addr}</span>}
        </span>
        {hasTel && (
          <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
            {effPrefix ? `${effPrefix} ` : ''}
            <b {...makeEdProps('store', 'tel')} style={{ color: fInk, fontWeight: 900 }}>
              {spec.store.tel}
            </b>
          </span>
        )}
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
    fontFamily: typoMeta.headlineFamily,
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
    secStyle,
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
    const pool = customTemplates || getCachedCustomTemplates();
    const activeVariant = getActiveVariantForSpec(normalizedSpec);
    if (!isBuiltinVariant(activeVariant)) {
      const matchedCustom = pool.find((c) => c.id === activeVariant);
      if (matchedCustom) {
        if (
          normalizedTpl === 'edge_cutting' ||
          matchedCustom.renderKind === 'cutting_diecut'
        ) {
          return <StorePopArtboardCutting
            ctx={sharedCtx}
            customTemplates={pool}
            selectedCuttingTarget={selectedCuttingTarget}
            onSelectCuttingTarget={onSelectCuttingTarget}
            onUpdateCuttingLayerOffset={onUpdateCuttingLayerOffset}
            onUpdateCuttingBadgeScale={onUpdateCuttingBadgeScale}
          />;
        }
        if (
          normalizedTpl === 'solution_exp' ||
          matchedCustom.renderKind === 'explain_canvas'
        ) {
          return (
            <StorePopArtboardSolution
              ctx={sharedCtx}
              customTemplate={matchedCustom}
              onUpdateCustomExplainZone={onUpdateCustomExplainZone}
            />
          );
        }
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
      return <StorePopArtboardCutting
            ctx={sharedCtx}
            customTemplates={pool}
            selectedCuttingTarget={selectedCuttingTarget}
            onSelectCuttingTarget={onSelectCuttingTarget}
            onUpdateCuttingLayerOffset={onUpdateCuttingLayerOffset}
            onUpdateCuttingBadgeScale={onUpdateCuttingBadgeScale}
          />;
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
    if (normalizedTpl === 'hybrid_combo') {
      return <StorePopArtboardHybrid ctx={sharedCtx} />;
    }
    if (normalizedTpl === 'mixed_set') {
      return <StorePopArtboardMixedSet ctx={sharedCtx} />;
    }
    return <StorePopArtboardDisplay ctx={sharedCtx} />;
  };

  const freeBoxes = Array.isArray(spec.freeTextBoxes) ? spec.freeTextBoxes : [];

  return (
    <div
      ref={rootBoardRef}
      className="store-pop-artboard"
      data-pop-typo-scope={typoMeta.fontId}
      onClick={() => {
        if (effectiveInteractive && selectedFreeTextId) {
          onSelectFreeText?.(null);
        }
      }}
      style={{
        position: 'relative',
        width: `${boardW}px`,
        height: `${boardH}px`,
        overflow: 'hidden',
      }}
    >
      <style>{`
        [data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-role="headline"] {
          font-family: ${typoMeta.headlineFamily};
          font-weight: ${typoMeta.headlineWeight};
        }
        [data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="priceLabel"],
        [data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="benefit"],
        [data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="kicker"],
        [data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="subhead"] {
          word-break: keep-all;
          overflow-wrap: break-word;
        }
        ${(normalizedTpl === 'edge_cutting' ? [] : ['kicker','headline','subhead','model','body','priceLabel','finalPrice','benefit','footer'] as PopSectorKey[])
          .map((sk) => {
            const ov = spec.sectorStyles?.[sk];
            if (!ov) return '';
            const rules: string[] = [];
            if (ov.fontId) {
              const fm = getPopFontMetaById(ov.fontId);
              rules.push(`font-family: ${fm.cssFamily} !important;`);
              if (fm.singleWeight && ov.weight && ov.weight >= 850) {
                rules.push(`-webkit-text-stroke: 0.6px currentColor !important;`);
              }
            }
            if (ov.weight) {
              rules.push(`font-weight: ${Math.max(100, Math.min(900, Math.round(ov.weight)))} !important;`);
            }
            if (ov.color) {
              rules.push(`color: ${ov.color} !important;`);
            }
            const zoomRule =
              ov.sizePct && ov.sizePct !== 100
                ? `[data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="${sk}"]:not([data-pop-sized="1"]) { zoom: ${Math.max(0.15, Math.min(6.0, ov.sizePct / 100)).toFixed(3)}; }`
                : '';
            const baseRule =
              rules.length > 0
                ? `[data-pop-typo-scope="${typoMeta.fontId}"] [data-pop-sector="${sk}"] { ${rules.join(' ')} }`
                : '';
            return [baseRule, zoomRule].filter(Boolean).join('\n');
          })
          .filter(Boolean)
          .join('\n')}
      `}</style>
      {renderInnerArtboard()}

      {freeBoxes.map((box) => {
        if (!box.text && !effectiveInteractive) return null;
        const fm = getPopFontMetaById(box.fontId);
        const isSel = effectiveInteractive && selectedFreeTextId === box.id;
        return (
          <div
            key={box.id}
            onPointerDown={(e) => handleFreeTextPointerDown(e, box, 'move')}
            onPointerMove={handleFreeTextPointerMove}
            onPointerUp={handleFreeTextPointerUp}
            onPointerCancel={handleFreeTextPointerUp}
            onClick={(e) => {
              e.stopPropagation();
              if (effectiveInteractive) onSelectFreeText?.(box.id);
            }}
            style={{
              position: 'absolute',
              left: `${(box.x * 100).toFixed(2)}%`,
              top: `${(box.y * 100).toFixed(2)}%`,
              transform: `translate(-50%, -50%) rotate(${box.rotateDeg || 0}deg)`,
              maxWidth: `${Math.round(box.w * 100)}%`,
              minWidth: '64px',
              padding: box.bgColor || box.borderColor ? '10px 20px' : '4px 8px',
              borderRadius: `${box.borderRadiusPx ?? 14}px`,
              background: box.bgColor || 'transparent',
              border: box.borderColor
                ? `2.5px solid ${box.borderColor}`
                : isSel
                ? '2.5px dashed #2563EB'
                : 'none',
              boxShadow: isSel
                ? '0 0 0 4px rgba(37,99,255,0.22), 0 10px 25px rgba(0,0,0,0.18)'
                : box.bgColor
                ? '0 8px 20px rgba(0,0,0,0.14)'
                : 'none',
              fontFamily: fm.cssFamily,
              fontSize: `${box.fontSizePx}px`,
              fontWeight: box.fontWeight || 700,
              WebkitTextStroke:
                fm.singleWeight && (box.fontWeight || 700) >= 850
                  ? '0.6px currentColor'
                  : undefined,
              color: box.color || '#111827',
              textAlign: box.align || 'center',
              lineHeight: 1.18,
              wordBreak: 'keep-all',
              whiteSpace: 'pre-wrap',
              cursor: effectiveInteractive ? 'grab' : 'default',
              touchAction: effectiveInteractive ? 'none' : 'auto',
              zIndex: 45,
            }}
          >
            {box.text}
            {isSel && onUpdateFreeTextBox && (
              <span
                className="no-print"
                title="드래그하여 크기 조절"
                onPointerDown={(e) => handleFreeTextPointerDown(e, box, 'resize')}
                style={{
                  position: 'absolute',
                  right: '-11px',
                  bottom: '-11px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '99px',
                  background: '#2563EB',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'nwse-resize',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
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
};

export default StorePopArtboard;
