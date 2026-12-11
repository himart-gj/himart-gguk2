import React, { useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  Type,
  Undo2,
  Zap,
} from 'lucide-react';
import {
  AFFILIATE_CARDS,
  AffiliateCardId,
  GENERAL_CARD_OPTIONS,
  GENERAL_HIPREED_PLANS,
  GeneralCardType,
} from '../types/proposal';
import {
  STORE_POP_HUB_MENUS,
  StorePopHubMenuId,
} from './storePopIspConfig';
import {
  applyCuratedPaletteToConfig,
  CURATED_POP_PALETTES,
  deleteUserPopPalette,
  loadSavedUserPopPalettes,
  pickAiShuffledPalette,
  POP_INTERIOR_MOOD_OPTIONS,
  POP_TYPO_STYLE_OPTIONS,
  PopColorConfig,
  PopInteriorMood,
  PopTypoStyle,
  SavedUserPopPalette,
  saveUserPopPalette,
} from './storePopPaletteAndTypo';
import {
  adjustGeneralHiPreedCount,
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  formatManwonClean,
  loadLiveQuoteBridgeSnapshot,
  PopSalesCalcMode,
} from './storePopSalesCalcEngine';
import {
  adjustPackageHiPlusCount,
  applySmartThemeVariantTransition,
  computeAutoPackageStageLayout,
  estimateApplianceBaseWidth,
  getActiveVariantForSpec,
  getHubMenuForTpl,
  STORE_POP_HI_PLUS_PLANS,
  StorePopMasterKind,
  StorePopSpec,
  SubVariantKind,
  syncPackageSubAutoFields,
  THEME_VARIANT_OPTIONS,
} from './storePopStudioConfig';

export interface StorePopStyleAndCalcDeckProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  onOpenHubLauncher: () => void;
  notify: (msg: string) => void;
}

const BRAND_QUICK_SWATCHES = [
  { label: '스톤 차콜', hex: '#141720' },
  { label: '오브제 크림', hex: '#FAF8F4' },
  { label: '세이지 그린', hex: '#1E3A31' },
  { label: '삼성 네이비', hex: '#1428A0' },
  { label: '하이마트 레드', hex: '#E60012' },
  { label: '샴페인 골드', hex: '#D4A84B' },
  { label: '네온 옐로우', hex: '#FACC15' },
  { label: '순백 화이트', hex: '#FFFFFF' },
];

export const StorePopStyleAndCalcDeck: React.FC<StorePopStyleAndCalcDeckProps> = ({
  spec,
  setSpec,
  onOpenHubLauncher,
  notify,
}) => {
  const [colorHistory, setColorHistory] = useState<PopColorConfig[]>([]);
  const [showManualColors, setShowManualColors] = useState<boolean>(false);
  const [showTypoPanel, setShowTypoPanel] = useState<boolean>(false);
  const [showCalcPanel, setShowCalcPanel] = useState<boolean>(false);
  const [savedPalettes, setSavedPalettes] = useState<SavedUserPopPalette[]>(() =>
    loadSavedUserPopPalettes()
  );

  const activeHubMenu: StorePopHubMenuId = spec.hubMenu || getHubMenuForTpl(spec.tpl);
  const activeVar = getActiveVariantForSpec(spec);
  const variantList = THEME_VARIANT_OPTIONS[spec.tpl] || THEME_VARIANT_OPTIONS.everyday;
  const cc = spec.colorConfig;
  const tc = spec.typoConfig;
  const sc = spec.salesCalc;

  const selectHubMenuInline = (menuId: StorePopHubMenuId) => {
    setSpec((prev) => {
      if (menuId === 'showcase') {
        const keepTpl =
          prev.tpl === 'everyday' ||
          prev.tpl === 'limited' ||
          prev.tpl === 'display' ||
          prev.tpl === 'package'
            ? prev.tpl
            : 'everyday';
        return {
          ...applySmartThemeVariantTransition(
            prev,
            keepTpl,
            getActiveVariantForSpec({ ...prev, tpl: keepTpl }),
            prev.month
          ),
          hubMenu: 'showcase',
        };
      }
      const nextTpl: StorePopMasterKind = menuId;
      return {
        ...applySmartThemeVariantTransition(
          prev,
          nextTpl,
          getActiveVariantForSpec({ ...prev, tpl: nextTpl }),
          prev.month
        ),
        hubMenu: menuId,
      };
    });
  };

  const selectTplAndVariant = (nextTpl: StorePopMasterKind, nextVar?: SubVariantKind) => {
    setSpec((prev) => {
      const targetVar =
        nextVar || getActiveVariantForSpec({ ...prev, tpl: nextTpl }) || 'A';
      return applySmartThemeVariantTransition(prev, nextTpl, targetVar, prev.month);
    });
  };

  const pushColorHistory = (cur: PopColorConfig) => {
    setColorHistory((prev) => [cur, ...prev].slice(0, 12));
  };

  const handleAiColorShuffle = (targetMood?: PopInteriorMood) => {
    pushColorHistory(cc);
    const nextColor = pickAiShuffledPalette(cc, targetMood || cc.mood);
    setSpec((prev) => ({
      ...prev,
      colorConfig: nextColor,
    }));
    notify(`AI 배색 적용: ${nextColor.paletteName}`);
  };

  const handleUndoColor = () => {
    if (colorHistory.length === 0) return;
    const [last, ...rest] = colorHistory;
    setColorHistory(rest);
    setSpec((prev) => ({ ...prev, colorConfig: last }));
    notify('이전 색감 조합으로 되돌렸습니다.');
  };

  const handleSaveCurrentPalette = () => {
    const nextList = saveUserPopPalette({ ...cc, overrideEnabled: true });
    setSavedPalettes(nextList);
    notify('현재 색감 조합을 내 매장 컬러셋에 저장했습니다.');
  };

  const updateManualSlot = (
    slot: 'bgColor' | 'headerColor' | 'titleColor' | 'priceColor' | 'accentColor',
    hex: string
  ) => {
    setSpec((prev) => ({
      ...prev,
      colorConfig: {
        ...prev.colorConfig,
        overrideEnabled: true,
        paletteName: '수동 커스텀 조색',
        [slot]: hex,
      },
    }));
  };

  const updateTypo = (patch: Partial<{ style: PopTypoStyle; titleScale: number; priceScale: number }>) => {
    setSpec((prev) => ({
      ...prev,
      typoConfig: {
        ...prev.typoConfig,
        ...patch,
      },
    }));
  };

  // 메인 계산기에서 작성 중인 실시간 견적을 1초 만에 POP로 이식
  const handleImportFromMainCalculator = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('먼저 통합앱 견적 계산기에서 품목·금액을 입력하면 1초 만에 불러올 수 있습니다.');
      return;
    }

    const genItems = (snap.general?.generalItems || []).filter(
      (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
    );
    const subItems = (snap.subscription?.items || []).filter(
      (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
    );

    const preferSub =
      (snap.activeMode === 'subscription' && subItems.length > 0) ||
      (genItems.length === 0 && subItems.length > 0);

    if (preferSub && subItems.length >= 2) {
      // 다품목 구독 패키지 POP로 즉시 반영
      const mappedItems = subItems.slice(0, 6).map((it, idx) => ({
        id: 'pk_imp_' + idx + '_' + Date.now().toString(36),
        cat: it.category || '구독 품목',
        model: it.modelName || it.modelCode || '',
        customImg: '',
        cx: 0.5,
        by: 0.9,
        scale: 1,
        baseW: estimateApplianceBaseWidth(`${it.category} ${it.modelName}`),
        flip: false,
        z: idx + 1,
        subPeriod: (it.period === 36 ? 36 : 60) as 36 | 60,
        monthlyFee: Number(it.monthlyFee) || 0,
      }));
      const cardObj = AFFILIATE_CARDS.find((c) => c.id === snap.subscription.selectedCardId);
      const tierObj = cardObj?.tiers.find((t) => t.id === snap.subscription.selectedCardTierId);

      setSpec((prev) => ({
        ...prev,
        hubMenu: 'showcase',
        tpl: 'package',
        pkg: syncPackageSubAutoFields({
          ...prev.pkg,
          saleMode: 'sub',
          subMonths: `${snap.subscription.subscriptionPeriod === 36 ? 36 : 60}개월`,
          subHiPlusCounts: {
            hi72: snap.subscription.hiPlusCounts?.hi72 || 0,
            hi90: snap.subscription.hiPlusCounts?.hi90 || 0,
            hi108: snap.subscription.hiPlusCounts?.hi108 || 0,
          },
          subCardMonthlyDiscount: tierObj ? tierObj.monthlyDiscount : 0,
          subCardMinSpendWon: tierObj ? tierObj.minSpendAmount : 300000,
          items: computeAutoPackageStageLayout(mappedItems),
        }),
      }));
      notify(`계산기의 다품목 구독(${mappedItems.length}품목) 견적을 세트 POP에 반영했습니다!`);
      return;
    }

    if (preferSub && subItems.length === 1) {
      const first = subItems[0];
      const subRes = computeSingleSubscriptionResult({
        monthlyFeeRaw: first.monthlyFee,
        period: first.period === 36 ? 36 : first.period === 48 ? 48 : 60,
        careLabel: first.careService || '전문 케어 포함',
        cardId: snap.subscription.selectedCardId || 'none',
        cardTierId: snap.subscription.selectedCardTierId || '',
        hiPlusCounts: snap.subscription.hiPlusCounts,
      });
      const manFinal = Math.round((subRes.finalMonthlyWon / 10000) * 10) / 10;
      const manBase = Math.round((subRes.baseMonthlyWon / 10000) * 10) / 10;

      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          brandCat: `${first.category || '가전 구독'} · ${subRes.period}개월 구독`,
          modelCode: first.modelName || prev.single.modelCode,
          basePrice: formatManwonClean(manBase),
          finalPrice: subRes.isZeroMonthly ? '0' : formatManwonClean(manFinal),
          saveOverride: subRes.finalMonthlyDisplayStr,
          benefit: subRes.autoSubBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          brandCat: first.category || prev.dockHand.brandCat,
          modelCode: first.modelName || prev.dockHand.modelCode,
          subMonthlyText: subRes.finalMonthlyDisplayStr || prev.dockHand.subMonthlyText,
          subPeriodNote: subRes.autoSubBenefitLine,
        },
      }));
      notify(`계산기의 단품 구독(${first.modelName || first.category}) 체감가를 반영했습니다!`);
      return;
    }

    if (genItems.length >= 2) {
      const sumBaseMan =
        Math.round(
          (genItems.reduce(
            (acc, it) => acc + (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1),
            0
          ) /
            10000) *
            10
        ) / 10;
      const genRes = computeGeneralSingleOrSetResult({
        baseManRaw: sumBaseMan,
        instantDiscManRaw: (snap.general.instantDiscount || 0) / 10000,
        extraPointManRaw:
          ((snap.general.earnedPoints || 0) + (snap.general.extraCashback || 0)) / 10000,
        cardType: snap.general.generalCardType || '롯데 제휴카드',
        autoTierCashback: snap.general.autoTierCashback ?? true,
        manualCardCashbackManRaw: (snap.general.manualTierCashback || 0) / 10000,
        hiPreedCounts: snap.general.generalHiPreedCounts,
        isSetMode: true,
      });

      const mapped = genItems.slice(0, 6).map((it, idx) => ({
        id: 'pk_gen_' + idx + '_' + Date.now().toString(36),
        cat: it.category || '세트 품목',
        model: it.modelName || '',
        customImg: '',
        cx: 0.5,
        by: 0.9,
        scale: 1,
        baseW: estimateApplianceBaseWidth(`${it.category} ${it.modelName}`),
        flip: false,
        z: idx + 1,
      }));

      setSpec((prev) => ({
        ...prev,
        hubMenu: 'showcase',
        tpl: 'package',
        pkg: {
          ...prev.pkg,
          saleMode: 'sale',
          baseTotal: genRes.baseManStr,
          finalTotal: genRes.finalManStr,
          saveOverride: genRes.saveBadgeStr,
          condNote: genRes.autoBenefitLine,
          items: computeAutoPackageStageLayout(mapped),
        },
      }));
      notify(`계산기의 일반 다품목(${mapped.length}품목) 세트 견적을 POP에 반영했습니다!`);
      return;
    }

    if (genItems.length === 1) {
      const it = genItems[0];
      const baseMan = Math.round(((Number(it.unitPrice) || 0) / 10000) * 10) / 10;
      const genRes = computeGeneralSingleOrSetResult({
        baseManRaw: baseMan,
        instantDiscManRaw: ((snap.general.instantDiscount || 0) + (it.discount1 || 0)) / 10000,
        extraPointManRaw:
          ((snap.general.earnedPoints || 0) + (it.discount2 || 0) + (it.cashback || 0)) / 10000,
        cardType: snap.general.generalCardType || '롯데 제휴카드',
        autoTierCashback: snap.general.autoTierCashback ?? true,
        manualCardCashbackManRaw: (snap.general.manualTierCashback || 0) / 10000,
        hiPreedCounts: snap.general.generalHiPreedCounts,
      });

      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          brandCat: it.category || prev.single.brandCat,
          modelCode: it.modelName || prev.single.modelCode,
          basePrice: genRes.baseManStr,
          finalPrice: genRes.finalManStr,
          saveOverride: genRes.saveBadgeStr,
          benefit: genRes.autoBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          brandCat: it.category || prev.dockHand.brandCat,
          modelCode: it.modelName || prev.dockHand.modelCode,
          listPrice: genRes.baseManStr,
          salePrice: genRes.finalManStr,
          cardBenefitNote: genRes.autoBenefitLine,
        },
      }));
      notify(`계산기의 단품(${it.modelName || it.category}) 혜택가를 POP에 반영했습니다!`);
      return;
    }

    notify('계산기에 입력된 품목이 아직 없습니다. 아래 간편 계산기에서 바로 계산할 수 있습니다.');
  };

  // 인라인 4모드 계산기 결과를 현재 POP 입력칸에 즉시 반영
  const applyInlineCalcToPop = () => {
    const mode = sc.calcMode;

    if (mode === 'general_single') {
      const baseSource =
        spec.tpl === 'dock_hand'
          ? spec.dockHand.listPrice || spec.single.basePrice
          : spec.tpl === 'display'
          ? spec.display.listPrice
          : spec.single.basePrice;

      const res = computeGeneralSingleOrSetResult({
        baseManRaw: baseSource,
        instantDiscManRaw: sc.instantDiscMan,
        extraPointManRaw: sc.extraPointMan,
        cardType: sc.generalCardType,
        autoTierCashback: sc.autoTierCashback,
        manualCardCashbackManRaw: sc.manualCardCashbackMan,
        hiPreedCounts: sc.hiPreedCounts,
        includeAllCare50k: sc.includeAllCare50k,
      });

      if (res.baseMan <= 0) {
        notify('기준가(정상가/출고가)를 먼저 입력해 주세요. (예: 429 또는 4,290,000)');
        return;
      }

      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          basePrice: res.baseManStr,
          finalPrice: res.finalManStr,
          saveOverride: res.saveBadgeStr,
          benefit: res.autoBenefitLine,
        },
        display: {
          ...prev.display,
          listPrice: res.baseManStr,
          displayPrice: res.finalManStr,
          benefit: res.autoBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          listPrice: res.baseManStr,
          salePrice: res.finalManStr,
          cardBenefitNote: res.autoBenefitLine,
          showAllCareBar: sc.includeAllCare50k,
        },
      }));
      notify(`일반 단품 체감가 ${res.finalManStr}만원(총 -${res.totalDiscountMan}만)이 자동 반영되었습니다!`);
      return;
    }

    if (mode === 'general_set') {
      const res = computeGeneralSingleOrSetResult({
        baseManRaw: spec.pkg.baseTotal || spec.single.basePrice,
        instantDiscManRaw: sc.instantDiscMan,
        multiSetDiscManRaw: sc.multiSetDiscMan,
        extraPointManRaw: sc.extraPointMan,
        cardType: sc.generalCardType,
        autoTierCashback: sc.autoTierCashback,
        manualCardCashbackManRaw: sc.manualCardCashbackMan,
        hiPreedCounts: sc.hiPreedCounts,
        includeAllCare50k: sc.includeAllCare50k,
        isSetMode: true,
      });

      if (res.baseMan <= 0) {
        notify('세트 합산 기준가를 먼저 입력해 주세요.');
        return;
      }

      setSpec((prev) => ({
        ...prev,
        hubMenu: 'showcase',
        tpl: 'package',
        pkg: {
          ...prev.pkg,
          saleMode: 'sale',
          baseTotal: res.baseManStr,
          finalTotal: res.finalManStr,
          saveOverride: res.saveBadgeStr,
          showCardBenefit: res.cardMan > 0,
          cardBenefitTitle: `${sc.generalCardType} 캐시백`,
          cardBenefitDesc:
            res.cardMan > 0
              ? `금액대별 캐시백 -${formatManwonClean(res.cardMan)}만원 반영 (전월 실적 충족 시)`
              : prev.pkg.cardBenefitDesc,
          showPreedBenefit: res.preedAccounts > 0,
          preedBenefitTitle:
            res.preedAccounts > 0
              ? `Hi프리드 결합 (${res.preedAccounts}구좌 · 100% 환급)`
              : prev.pkg.preedBenefitTitle,
          preedBenefitDesc:
            res.preedAccounts > 0
              ? `${res.preedComboText} 지원금 -${formatManwonClean(res.preedMan)}만원 · 150회 만기 ${res.preedMaturityMan.toLocaleString('ko-KR')}만원 전액 환급`
              : prev.pkg.preedBenefitDesc,
          condNote: res.autoBenefitLine,
        },
      }));
      notify(`일반 다품목 세트 최종가 ${res.finalManStr}만원이 반영되었습니다!`);
      return;
    }

    if (mode === 'sub_single') {
      const res = computeSingleSubscriptionResult({
        monthlyFeeRaw: sc.subMonthlyFeeWon,
        principalManRaw: sc.subPrincipalMan,
        period: sc.subPeriod,
        careLabel: sc.subCareLabel,
        cardId: sc.subCardId,
        cardTierId: sc.subCardTierId,
        hiPlusCounts: sc.subHiPlusCounts,
      });

      if (res.baseMonthlyWon <= 0) {
        notify('월 기본 구독료(원) 또는 약정 원금(만원)을 입력해 주세요.');
        return;
      }

      const baseMan = Math.round((res.baseMonthlyWon / 10000) * 10) / 10;
      const finMan = Math.round((res.finalMonthlyWon / 10000) * 10) / 10;

      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          kicker: `${res.period}개월 가전 구독 특별혜택`,
          basePrice: formatManwonClean(baseMan),
          finalPrice: res.isZeroMonthly ? '0' : formatManwonClean(finMan),
          saveOverride: res.finalMonthlyDisplayStr,
          benefit: res.autoSubBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          subMonthlyText: res.finalMonthlyDisplayStr,
          subPeriodNote: res.autoSubBenefitLine,
        },
      }));
      notify(`구독 단품 체감가 (${res.finalMonthlyDisplayStr})가 반영되었습니다!`);
      return;
    }

    // sub_multi -> 세트판매형의 구독 모드로 전환 및 Hi구독플러스·제휴카드 동기화
    const cardObj = AFFILIATE_CARDS.find((c) => c.id === sc.subCardId);
    const tierObj =
      cardObj?.tiers.find((t) => t.id === sc.subCardTierId) || cardObj?.tiers[0];

    setSpec((prev) => ({
      ...prev,
      hubMenu: 'showcase',
      tpl: 'package',
      pkg: syncPackageSubAutoFields({
        ...prev.pkg,
        saleMode: 'sub',
        subMonths: `${sc.subPeriod === 36 ? 36 : 60}개월`,
        subHiPlusCounts: { ...sc.subHiPlusCounts },
        subCardMonthlyDiscount: cardObj && tierObj ? tierObj.monthlyDiscount : 0,
        subCardMinSpendWon: cardObj && tierObj ? tierObj.minSpendAmount : 300000,
      }),
    }));
    notify('다품목 구독 세트 모드로 전환하고 카드·Hi구독플러스 조건을 동기화했습니다!');
  };

  const smallInputCls =
    'w-full h-8 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#E60012]';

  return (
    <div className="space-y-2.5">
      {/* 1. 5대 대표 메뉴 빠른 전환 + 현재 메뉴 시안 칩 */}
      <div className="rounded-2xl border-2 border-[#191F28]/15 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/80 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-black text-[#191F28] dark:text-white">
            5대 대표 메뉴 · 시안 선택
          </span>
          <button
            type="button"
            onClick={onOpenHubLauncher}
            className="px-2 py-0.5 rounded-lg bg-[#E60012] text-white text-[10.5px] font-black cursor-pointer hover:bg-[#C8000F]"
          >
            5대 메뉴 전체보기
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {STORE_POP_HUB_MENUS.map((hm) => {
            const active = activeHubMenu === hm.id;
            const shortNames: Record<StorePopHubMenuId, string> = {
              showcase: '1.쇼카드',
              dock_hand: '2.도크·손글',
              compare_best3: '3.비교표',
              edge_cutting: '4.컷팅',
              solution_exp: '5.설치·체험',
            };
            return (
              <button
                key={hm.id}
                type="button"
                onClick={() => selectHubMenuInline(hm.id)}
                className={`py-1.5 px-1 rounded-xl text-[10.5px] font-black transition cursor-pointer truncate ${
                  active
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border border-[#E5E8EB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
                title={hm.title}
              >
                {shortNames[hm.id]}
              </button>
            );
          })}
        </div>

        {/* 대표메뉴 1(쇼카드) 내부 세부 유형 탭: 주력단품 / 한정특가 / 진열보증 / 다품목세트 */}
        {activeHubMenu === 'showcase' && (
          <div className="grid grid-cols-4 gap-1 pt-0.5">
            {(
              [
                { id: 'everyday', label: '주력단품' },
                { id: 'limited', label: '한정특가' },
                { id: 'display', label: '진열보증' },
                { id: 'package', label: '세트·패키지' },
              ] as const
            ).map((sub) => {
              const isSubAct = spec.tpl === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => selectTplAndVariant(sub.id)}
                  className={`py-1 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                    isSubAct
                      ? 'bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 border-[#E60012]'
                      : 'bg-white dark:bg-slate-800 text-[#6B7684] dark:text-slate-400 border-[#E5E8EB] dark:border-slate-700'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 현재 선택된 메뉴의 시안(A·B·C·D) 원클릭 전환 칩 */}
        <div className="grid grid-cols-2 gap-1 pt-0.5">
          {variantList.map((vo) => {
            const isSel = activeVar === vo.v;
            return (
              <button
                key={vo.v}
                type="button"
                onClick={() => selectTplAndVariant(spec.tpl, vo.v)}
                className={`px-2 py-1.5 rounded-xl text-left border transition cursor-pointer ${
                  isSel
                    ? 'border-[#E60012] bg-[#FFF1F2]/80 dark:bg-rose-500/20'
                    : 'border-[#E5E8EB] dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-[#191F28]'
                }`}
              >
                <div className="text-[10px] font-black text-[#E60012] dark:text-rose-300 truncate">
                  시안 {vo.v}
                </div>
                <div className="text-[11px] font-extrabold text-[#191F28] dark:text-white truncate">
                  {vo.title.replace(/^시안\s*[A-D]\s*·\s*/, '')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. AI 최적 색감 랜덤 셔플 + 수동 5슬롯 컬러 피커 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-xs font-black">
            <Palette className="w-3.5 h-3.5 text-[#E60012]" />
            <span>AI 배색 · 수동 컬러</span>
          </span>
          <div className="flex items-center gap-1">
            {colorHistory.length > 0 && (
              <button
                type="button"
                onClick={handleUndoColor}
                title="방금 전 색감으로 되돌리기"
                className="p-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] hover:text-[#191F28] cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
            )}
            {cc.overrideEnabled && (
              <button
                type="button"
                onClick={() => {
                  setSpec((prev) => ({
                    ...prev,
                    colorConfig: { ...prev.colorConfig, overrideEnabled: false },
                  }));
                  notify(`${spec.month}월 시즌 기본 컬러로 복원했습니다.`);
                }}
                title="월별 시즌 기본 컬러 복원"
                className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10px] font-extrabold text-[#6B7684] cursor-pointer"
              >
                시즌색
              </button>
            )}
          </div>
        </div>

        {/* 3대 인테리어 공간 무드 필터 */}
        <div className="grid grid-cols-3 gap-1">
          {POP_INTERIOR_MOOD_OPTIONS.map((m) => {
            const isMood = cc.mood === m.id && cc.overrideEnabled;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleAiColorShuffle(m.id)}
                className={`py-1.5 px-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer transition truncate ${
                  isMood
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28]'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                {m.shortLabel}
              </button>
            );
          })}
        </div>

        {/* 원클릭 AI 랜덤 최적 배색 버튼 + 저장 */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleAiColorShuffle()}
            className="flex-1 h-9 px-3 rounded-xl bg-gradient-to-r from-[#E60012] to-[#B91C1C] hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>AI 최적 색감 랜덤 바꾸기</span>
          </button>
          <button
            type="button"
            onClick={handleSaveCurrentPalette}
            title="현재 색감 저장"
            className="h-9 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold text-[#B45309] dark:text-amber-300 flex items-center gap-1 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[10.5px] font-bold text-[#6B7684] dark:text-slate-400 px-0.5">
          <span className="truncate">
            {cc.overrideEnabled ? cc.paletteName : `${spec.month}월 기본 시즌 테마`}
          </span>
          <button
            type="button"
            onClick={() => setShowManualColors((v) => !v)}
            className="inline-flex items-center gap-0.5 text-[#1B64DA] dark:text-blue-400 font-black cursor-pointer shrink-0"
          >
            <span>수동 색상 조절</span>
            {showManualColors ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {showManualColors && (
          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
            {/* 큐레이션 프리셋 빠른 선택 */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {CURATED_POP_PALETTES.filter((p) => p.mood === cc.mood).map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      colorConfig: applyCuratedPaletteToConfig(
                        pal,
                        prev.colorConfig.autoContrast
                      ),
                    }))
                  }
                  title={pal.name}
                  className="w-6 h-6 rounded-full border-2 border-white shadow-xs shrink-0 cursor-pointer"
                  style={{
                    background: `linear-gradient(135deg, ${pal.bgColor} 50%, ${pal.priceColor} 50%)`,
                  }}
                />
              ))}
            </div>

            {/* 5슬롯 수동 컬러 피커 */}
            <div className="grid grid-cols-5 gap-1 text-center">
              {(
                [
                  { key: 'bgColor', label: '배경' },
                  { key: 'headerColor', label: '헤더' },
                  { key: 'titleColor', label: '제목글씨' },
                  { key: 'priceColor', label: '가격강조' },
                  { key: 'accentColor', label: '포인트' },
                ] as const
              ).map((sl) => (
                <label
                  key={sl.key}
                  className="rounded-xl bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 p-1.5 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <input
                    type="color"
                    value={cc[sl.key]}
                    onChange={(e) => updateManualSlot(sl.key, e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0 p-0 bg-transparent"
                  />
                  <span className="text-[10px] font-extrabold text-[#4E5968] dark:text-slate-300 truncate w-full">
                    {sl.label}
                  </span>
                </label>
              ))}
            </div>

            {/* 브랜드 스와치 원클릭 (배경 or 헤더 빠른 적용) */}
            <div className="flex flex-wrap gap-1">
              {BRAND_QUICK_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => updateManualSlot('headerColor', sw.hex)}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[10px] font-bold cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ background: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={cc.autoContrast}
                onChange={(e) =>
                  setSpec((prev) => ({
                    ...prev,
                    colorConfig: {
                      ...prev.colorConfig,
                      autoContrast: e.target.checked,
                    },
                  }))
                }
              />
              <span>배경 대비 글자 가독성 자동 보호 (묻힘 방지)</span>
            </label>

            {savedPalettes.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
                <div className="text-[10px] font-black text-[#6B7684]">저장한 내 컬러셋</div>
                <div className="flex flex-wrap gap-1">
                  {savedPalettes.map((sp) => (
                    <div
                      key={sp.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-bold"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSpec((prev) => ({
                            ...prev,
                            colorConfig: {
                              ...prev.colorConfig,
                              overrideEnabled: true,
                              mood: sp.mood,
                              paletteName: sp.name,
                              bgColor: sp.bgColor,
                              headerColor: sp.headerColor,
                              titleColor: sp.titleColor,
                              priceColor: sp.priceColor,
                              accentColor: sp.accentColor,
                            },
                          }))
                        }
                        className="cursor-pointer truncate max-w-[110px]"
                      >
                        {sp.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavedPalettes(deleteUserPopPalette(sp.id))}
                        className="text-[#8B95A1] hover:text-[#E60012] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. 실시간 디자인 서체 · 글자 크기 조절 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTypoPanel((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-xs font-black cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Type className="w-3.5 h-3.5 text-[#1B64DA]" />
            <span>디자인 글자체 · 크기 미세조절</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#6B7684]">
            <span>
              {POP_TYPO_STYLE_OPTIONS.find((o) => o.id === tc.style)?.shortLabel || '모던 고딕'}
            </span>
            {showTypoPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {showTypoPanel && (
          <div className="px-3 pb-3 pt-1.5 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
            <div className="grid grid-cols-2 gap-1">
              {POP_TYPO_STYLE_OPTIONS.map((opt) => {
                const active = tc.style === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateTypo({ style: opt.id })}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                      active
                        ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28]'
                        : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
              <div className="rounded-xl bg-white dark:bg-slate-800 p-2 border border-[#E5E8EB] dark:border-slate-700">
                <div className="flex justify-between mb-1">
                  <span>제목 크기</span>
                  <span className="font-mono font-black text-[#1B64DA]">
                    {Math.round(tc.titleScale * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateTypo({
                        titleScale: Math.max(0.75, Number((tc.titleScale - 0.05).toFixed(2))),
                      })
                    }
                    className="flex-1 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 font-black cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTypo({ titleScale: 1 })}
                    className="px-2 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 text-[10px] font-extrabold cursor-pointer"
                  >
                    기본
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTypo({
                        titleScale: Math.min(1.3, Number((tc.titleScale + 0.05).toFixed(2))),
                      })
                    }
                    className="flex-1 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-800 p-2 border border-[#E5E8EB] dark:border-slate-700">
                <div className="flex justify-between mb-1">
                  <span>가격 크기</span>
                  <span className="font-mono font-black text-[#E60012]">
                    {Math.round(tc.priceScale * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateTypo({
                        priceScale: Math.max(0.75, Number((tc.priceScale - 0.05).toFixed(2))),
                      })
                    }
                    className="flex-1 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 font-black cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTypo({ priceScale: 1 })}
                    className="px-2 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 text-[10px] font-extrabold cursor-pointer"
                  >
                    기본
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTypo({
                        priceScale: Math.min(1.3, Number((tc.priceScale + 0.05).toFixed(2))),
                      })
                    }
                    className="flex-1 py-1 rounded bg-[#F2F4F6] dark:bg-slate-700 font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. 4대 판매 계산기 연동 (쇼카드 및 도크·손글씨 메뉴에서 표시) */}
      {(activeHubMenu === 'showcase' || activeHubMenu === 'dock_hand') && (
        <div className="rounded-2xl border-2 border-[#BFDBFE] dark:border-blue-500/35 bg-[#EFF6FF]/65 dark:bg-blue-950/25 overflow-hidden">
          <div className="p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => setShowCalcPanel((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-black text-[#1E3A8A] dark:text-blue-200 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>일반·세트·구독 자동 계산기</span>
                {showCalcPanel ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleImportFromMainCalculator}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1B64DA] hover:bg-[#1552B5] text-white text-[10.5px] font-black cursor-pointer shrink-0"
              >
                <Zap className="w-3 h-3" />
                <span>계산기 견적 불러오기</span>
              </button>
            </div>

            {showCalcPanel && (
              <div className="pt-2 border-t border-[#BFDBFE]/70 dark:border-blue-800/50 space-y-2">
                {/* 4대 판매 모드 탭 */}
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'general_single', label: '일반단품' },
                      { id: 'general_set', label: '일반세트' },
                      { id: 'sub_single', label: '구독단품' },
                      { id: 'sub_multi', label: '구독다품목' },
                    ] as Array<{ id: PopSalesCalcMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setSpec((p) => ({
                          ...p,
                          salesCalc: { ...p.salesCalc, calcMode: m.id },
                        }))
                      }
                      className={`py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer ${
                        sc.calcMode === m.id
                          ? 'bg-[#1B64DA] text-white'
                          : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {sc.calcMode === 'general_single' || sc.calcMode === 'general_set' ? (
                  <div className="space-y-2 text-[11px]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                          즉시할인 (만원)
                        </span>
                        <input
                          type="text"
                          value={sc.instantDiscMan}
                          onChange={(e) =>
                            setSpec((p) => ({
                              ...p,
                              salesCalc: { ...p.salesCalc, instantDiscMan: e.target.value },
                            }))
                          }
                          placeholder="예: 45"
                          className={smallInputCls}
                        />
                      </div>
                      {sc.calcMode === 'general_set' ? (
                        <div>
                          <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                            다품목 할인 (만원)
                          </span>
                          <input
                            type="text"
                            value={sc.multiSetDiscMan}
                            onChange={(e) =>
                              setSpec((p) => ({
                                ...p,
                                salesCalc: { ...p.salesCalc, multiSetDiscMan: e.target.value },
                              }))
                            }
                            placeholder="예: 30"
                            className={smallInputCls}
                          />
                        </div>
                      ) : (
                        <div>
                          <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                            포인트·추가 (만원)
                          </span>
                          <input
                            type="text"
                            value={sc.extraPointMan}
                            onChange={(e) =>
                              setSpec((p) => ({
                                ...p,
                                salesCalc: { ...p.salesCalc, extraPointMan: e.target.value },
                              }))
                            }
                            placeholder="예: 15"
                            className={smallInputCls}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                        결제 제휴카드 (300만↑ 금액대 캐시백 자동)
                      </span>
                      <select
                        value={sc.generalCardType}
                        onChange={(e) =>
                          setSpec((p) => ({
                            ...p,
                            salesCalc: {
                              ...p.salesCalc,
                              generalCardType: e.target.value as GeneralCardType,
                            },
                          }))
                        }
                        className={smallInputCls}
                      >
                        {GENERAL_CARD_OPTIONS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Hi프리드 구좌 간편 스테퍼 */}
                    <div className="rounded-xl bg-white dark:bg-slate-900 p-2 border border-[#DBEAFE] dark:border-slate-700 space-y-1">
                      <div className="font-black text-[10.5px] text-[#B45309]">
                        Hi프리드 지원금 결합 (선택 · 만기 100% 환급)
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {GENERAL_HIPREED_PLANS.map((pl) => {
                          const cnt = sc.hiPreedCounts?.[pl.id] || 0;
                          return (
                            <div
                              key={pl.id}
                              className="flex items-center justify-between px-1.5 py-1 rounded bg-[#F8FAFC] dark:bg-slate-800"
                            >
                              <span className="text-[10px] font-extrabold">{pl.buttonLabel}</span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSpec((p) => ({
                                      ...p,
                                      salesCalc: {
                                        ...p.salesCalc,
                                        hiPreedCounts: adjustGeneralHiPreedCount(
                                          p.salesCalc.hiPreedCounts,
                                          pl.id,
                                          -1
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border font-black cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="w-3 text-center font-mono font-black">{cnt}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSpec((p) => ({
                                      ...p,
                                      salesCalc: {
                                        ...p.salesCalc,
                                        hiPreedCounts: adjustGeneralHiPreedCount(
                                          p.salesCalc.hiPreedCounts,
                                          pl.id,
                                          1
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border font-black cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* 구독 단품 · 구독 다품목 간편 계산기 */
                  <div className="space-y-2 text-[11px]">
                    {sc.calcMode === 'sub_single' && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                            월 기본 구독료 (원)
                          </span>
                          <input
                            type="text"
                            value={sc.subMonthlyFeeWon}
                            onChange={(e) =>
                              setSpec((p) => ({
                                ...p,
                                salesCalc: { ...p.salesCalc, subMonthlyFeeWon: e.target.value },
                              }))
                            }
                            placeholder="예: 64900"
                            className={smallInputCls}
                          />
                        </div>
                        <div>
                          <span className="block font-extrabold text-[#475569] dark:text-slate-300 mb-0.5">
                            또는 약정원금 (만원)
                          </span>
                          <input
                            type="text"
                            value={sc.subPrincipalMan}
                            onChange={(e) =>
                              setSpec((p) => ({
                                ...p,
                                salesCalc: { ...p.salesCalc, subPrincipalMan: e.target.value },
                              }))
                            }
                            placeholder="예: 389"
                            className={smallInputCls}
                          />
                        </div>
                      </div>
                    )}

                    {/* 구독 약정 기간 */}
                    <div className="grid grid-cols-3 gap-1">
                      {([36, 48, 60] as const).map((per) => (
                        <button
                          key={per}
                          type="button"
                          onClick={() =>
                            setSpec((p) => ({
                              ...p,
                              salesCalc: { ...p.salesCalc, subPeriod: per },
                            }))
                          }
                          className={`py-1 rounded-lg font-black cursor-pointer ${
                            sc.subPeriod === per
                              ? 'bg-[#191F28] text-white'
                              : 'bg-white dark:bg-slate-800 border border-[#D1D6DB]'
                          }`}
                        >
                          {per}개월
                        </button>
                      ))}
                    </div>

                    {/* 구독 제휴카드 & 실적 구간 */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={sc.subCardId}
                        onChange={(e) => {
                          const nextId = e.target.value as AffiliateCardId;
                          const firstTier =
                            AFFILIATE_CARDS.find((c) => c.id === nextId)?.tiers[0]?.id || '';
                          setSpec((p) => ({
                            ...p,
                            salesCalc: {
                              ...p.salesCalc,
                              subCardId: nextId,
                              subCardTierId: firstTier,
                            },
                          }));
                        }}
                        className={smallInputCls}
                      >
                        <option value="none">제휴카드 미적용</option>
                        {AFFILIATE_CARDS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortName}
                          </option>
                        ))}
                      </select>

                      <select
                        value={sc.subCardTierId}
                        onChange={(e) =>
                          setSpec((p) => ({
                            ...p,
                            salesCalc: { ...p.salesCalc, subCardTierId: e.target.value },
                          }))
                        }
                        disabled={sc.subCardId === 'none'}
                        className={smallInputCls}
                      >
                        {(
                          AFFILIATE_CARDS.find((c) => c.id === sc.subCardId)?.tiers || []
                        ).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.minSpendShort} (-{(t.monthlyDiscount / 10000).toFixed(1)}만)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Hi구독플러스 결합 */}
                    <div className="rounded-xl bg-white dark:bg-slate-900 p-2 border border-[#DBEAFE] dark:border-slate-700 space-y-1">
                      <div className="font-black text-[10.5px] text-[#1B64DA]">
                        Hi구독플러스 결합 (카드 전월실적 자동인정)
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {STORE_POP_HI_PLUS_PLANS.map((pl) => {
                          const cnt = sc.subHiPlusCounts?.[pl.id] || 0;
                          return (
                            <div
                              key={pl.id}
                              className="rounded bg-[#F8FAFC] dark:bg-slate-800 p-1 text-center"
                            >
                              <div className="text-[10px] font-black">{pl.shortLabel}</div>
                              <div className="flex items-center justify-center gap-1 mt-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSpec((p) => ({
                                      ...p,
                                      salesCalc: {
                                        ...p.salesCalc,
                                        subHiPlusCounts: adjustPackageHiPlusCount(
                                          p.salesCalc.subHiPlusCounts,
                                          pl.id,
                                          -1
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-4 h-4 rounded bg-white dark:bg-slate-700 border font-black cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="font-mono font-black">{cnt}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSpec((p) => ({
                                      ...p,
                                      salesCalc: {
                                        ...p.salesCalc,
                                        subHiPlusCounts: adjustPackageHiPlusCount(
                                          p.salesCalc.subHiPlusCounts,
                                          pl.id,
                                          1
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-4 h-4 rounded bg-white dark:bg-slate-700 border font-black cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={applyInlineCalcToPop}
                  className="w-full h-8 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>계산된 체감가 · 조건 문구 POP에 반영</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StorePopStyleAndCalcDeck;
