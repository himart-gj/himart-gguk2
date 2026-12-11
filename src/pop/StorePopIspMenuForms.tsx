import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Crown,
  Loader2,
  PenTool,
  Scissors,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import {
  buildCompanionCuttingFromCompare,
  COMPARE_CATEGORY_PRESETS,
  CompareModelColumn,
  CuttingBadgeItem,
  SOLUTION_EXP_PRESETS,
  WayfindingArrowDir,
} from './storePopIspConfig';
import { pickAiShuffledPalette } from './storePopPaletteAndTypo';
import { cutoutUploadedFile, StorePopSpec } from './storePopStudioConfig';

export interface StorePopIspMenuFormsProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  onAddSpecToQueue?: (customSpec: StorePopSpec, msg?: string) => void;
  notify: (msg: string) => void;
}

export const StorePopIspMenuForms: React.FC<StorePopIspMenuFormsProps> = ({
  spec,
  setSpec,
  onAddSpecToQueue,
  notify,
}) => {
  const [activeCmpCol, setActiveCmpCol] = useState<'common' | 0 | 1 | 2>('common');
  const [activeCutIdx, setActiveCutIdx] = useState<number>(0);
  const [busyAiKey, setBusyAiKey] = useState<string | null>(null);

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] dark:focus:border-blue-400 min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1 truncate';

  /* ═══════════════════════════════════════════════════════════════════
     메뉴 2: 가격표 도크 & 손글씨 특가 입력폼 (dock_hand)
     ═══════════════════════════════════════════════════════════════════ */
  if (spec.tpl === 'dock_hand') {
    const dh = spec.dockHand;
    const isDockA = (spec.dockHandVariant || 'A') === 'A';

    const handleFetchDockAi = async () => {
      const code = dh.modelCode.trim();
      if (code.length < 3) {
        notify('모델코드를 3자리 이상 입력해 주세요.');
        return;
      }
      setBusyAiKey('dock_ai');
      notify(`「${code}」 실사 누끼 검색 중...`);
      try {
        const res = await fetchModelCutoutWithAi(code);
        setSpec((prev) => ({
          ...prev,
          dockHand: {
            ...prev.dockHand,
            modelCode: res.modelCode || prev.dockHand.modelCode,
            brandCat: res.brandCat || prev.dockHand.brandCat,
            featureOneLine: prev.dockHand.featureOneLine || res.specs,
            customImg: res.cutoutDataUrl || prev.dockHand.customImg,
          },
        }));
        notify(
          res.ok && res.cutoutDataUrl
            ? '모델 실사 누끼와 스펙을 적용했습니다!'
            : '모델 정보를 업데이트했습니다.'
        );
      } finally {
        setBusyAiKey(null);
      }
    };

    const handleUploadDockPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const cut = await cutoutUploadedFile(file);
        setSpec((prev) => ({
          ...prev,
          dockHand: { ...prev.dockHand, customImg: cut.dataUrl },
        }));
        notify('업로드한 제품 사진을 자동 누끼 적용했습니다.');
      } catch {
        notify('사진 처리에 실패했습니다.');
      } finally {
        e.target.value = '';
      }
    };

    return (
      <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
        <div className="text-xs font-black text-[#191F28] dark:text-white">
          {isDockA ? 'ESL 가격표 옆 올인원 도크 입력' : '입체 타일 · 손글씨 특가 입력'}
        </div>

        {/* 시안 B·C 전용: 리얼 유성매직 마카 인쇄 vs 수기 빈칸 대지 전환 */}
        {!isDockA && (
          <div className="rounded-2xl border-2 border-[#FECDD3] dark:border-rose-500/30 bg-[#FFF1F2]/70 dark:bg-rose-950/20 p-2.5 space-y-2">
            <label className={labelCls}>하단 화이트 보드 출력 방식</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, handWriteMode: 'marker_print' },
                  }))
                }
                className={`py-2 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                  dh.handWriteMode === 'marker_print'
                    ? 'bg-[#E60012] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] border border-[#E5E8EB]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>리얼 마카 손글씨 인쇄</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, handWriteMode: 'blank_sheet' },
                  }))
                }
                className={`py-2 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                  dh.handWriteMode === 'blank_sheet'
                    ? 'bg-[#191F28] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] border border-[#E5E8EB]'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>코팅 수기용 빈칸</span>
              </button>
            </div>

            <div>
              <label className={labelCls}>상단 지역·타깃 명분 문구</label>
              <input
                type="text"
                value={dh.topTargetKicker}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, topTargetKicker: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>
                입체 타일 키워드 (입력 즉시 낱글자 타일 자동 생성)
              </label>
              <input
                type="text"
                value={dh.tileKeyword}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, tileKeyword: e.target.value },
                  }))
                }
                placeholder="예: 단독특가"
                className={inputCls}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {['단독특가', '입주특가', '진열특가', '오늘만특가', '혼수특가'].map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() =>
                      setSpec((p) => ({
                        ...p,
                        dockHand: { ...p.dockHand, tileKeyword: kw },
                      }))
                    }
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-extrabold cursor-pointer hover:border-[#E60012]"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 모델코드 & 실사 이미지 */}
        <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/50 dark:bg-blue-950/20 p-2.5 space-y-2">
          <label className={labelCls}>모델코드 / 품목명</label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={dh.modelCode}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  dockHand: { ...p.dockHand, modelCode: e.target.value.toUpperCase() },
                }))
              }
              placeholder="예: KQ85F8500AFXKR"
              className={inputCls}
            />
            {isDockA && (
              <button
                type="button"
                disabled={busyAiKey === 'dock_ai'}
                onClick={() => void handleFetchDockAi()}
                className="px-2.5 rounded-xl bg-[#1B64DA] text-white text-[11px] font-black shrink-0 cursor-pointer"
              >
                {busyAiKey === 'dock_ai' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  'AI 누끼'
                )}
              </button>
            )}
          </div>

          <input
            type="text"
            value={dh.brandCat}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                dockHand: { ...p.dockHand, brandCat: e.target.value },
              }))
            }
            placeholder="브랜드 · 품목명 (예: SAMSUNG · 85형 Micro RGB TV)"
            className={inputCls}
          />

          {isDockA && (
            <div className="flex items-center gap-1.5">
              <label className="flex-1 h-8 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>제품 사진 업로드(자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUploadDockPhoto(e)}
                  className="hidden"
                />
              </label>
              {dh.customImg && (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((p) => ({
                      ...p,
                      dockHand: { ...p.dockHand, customImg: '' },
                    }))
                  }
                  className="px-2 h-8 rounded-xl bg-white border border-[#FECDD3] text-[#E60012] text-[11px] font-bold cursor-pointer"
                >
                  사진제거
                </button>
              )}
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>고객 설득 핵심 장점 1줄</label>
          <input
            type="text"
            value={dh.featureOneLine}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                dockHand: { ...p.dockHand, featureOneLine: e.target.value },
              }))
            }
            className={inputCls}
          />
        </div>

        {isDockA && (
          <div>
            <label className={labelCls}>보조 체크 배지 (쉼표 구분, 최대 3개)</label>
            <input
              type="text"
              value={dh.specPills}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  dockHand: { ...p.dockHand, specPills: e.target.value },
                }))
              }
              className={inputCls}
            />
          </div>
        )}

        {/* 가격 입력칸 */}
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className={labelCls}>기준가 (만원 또는 원)</label>
            <input
              type="text"
              value={dh.listPrice}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  dockHand: { ...p.dockHand, listPrice: e.target.value },
                }))
              }
              placeholder="540"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>최종 혜택가 (만원 또는 원)</label>
            <input
              type="text"
              value={dh.salePrice}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  dockHand: { ...p.dockHand, salePrice: e.target.value },
                }))
              }
              placeholder="429"
              className={inputCls}
            />
          </div>
        </div>

        {isDockA && (
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className={labelCls}>구독 전환 월 체감가</label>
              <input
                type="text"
                value={dh.subMonthlyText}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, subMonthlyText: e.target.value },
                  }))
                }
                placeholder="월 49,900원"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>구독 약정·결합 기준</label>
              <input
                type="text"
                value={dh.subPeriodNote}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, subPeriodNote: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
          </div>
        )}

        <div>
          <label className={labelCls}>하단 카드·실적 조건 안내</label>
          <input
            type="text"
            value={dh.cardBenefitNote}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                dockHand: { ...p.dockHand, cardBenefitNote: e.target.value },
              }))
            }
            className={inputCls}
          />
        </div>

        {isDockA && (
          <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-800 p-2.5 bg-[#F8FAFC] dark:bg-slate-900/60 space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-black cursor-pointer">
              <input
                type="checkbox"
                checked={dh.showAllCareBar}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    dockHand: { ...p.dockHand, showAllCareBar: e.target.checked },
                  }))
                }
              />
              <span>하단 가전수리 올케어(50,000원) 통합 바 표시</span>
            </label>
            {dh.showAllCareBar && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={dh.allCareTitle}
                    onChange={(e) =>
                      setSpec((p) => ({
                        ...p,
                        dockHand: { ...p.dockHand, allCareTitle: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={dh.allCarePrice}
                    onChange={(e) =>
                      setSpec((p) => ({
                        ...p,
                        dockHand: { ...p.dockHand, allCarePrice: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <input
                  type="text"
                  value={dh.allCareDesc}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      dockHand: { ...p.dockHand, allCareDesc: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     메뉴 3: BEST 3 · VS 스펙 비교 보드 입력폼 (compare_best3)
     ═══════════════════════════════════════════════════════════════════ */
  if (spec.tpl === 'compare_best3') {
    const cmp = spec.compare;

    const updateCmpModel = (idx: 0 | 1 | 2, patch: Partial<CompareModelColumn>) => {
      setSpec((prev) => {
        const nextModels = [...prev.compare.models] as [
          CompareModelColumn,
          CompareModelColumn,
          CompareModelColumn,
        ];
        nextModels[idx] = { ...nextModels[idx], ...patch };
        return {
          ...prev,
          compare: { ...prev.compare, models: nextModels },
        };
      });
    };

    const handleFetchCompareModelAi = async (idx: 0 | 1 | 2) => {
      const m = cmp.models[idx];
      const code = (m.modelCode || m.modelName).trim();
      if (code.length < 3) {
        notify('모델코드 또는 모델명을 3글자 이상 입력해 주세요.');
        return;
      }
      setBusyAiKey(`cmp_${idx}`);
      notify(`「${code}」 실사 누끼 추출 중...`);
      try {
        const res = await fetchModelCutoutWithAi(code);
        updateCmpModel(idx, {
          modelCode: res.modelCode || m.modelCode,
          customImg: res.cutoutDataUrl || m.customImg,
        });
        notify(
          res.ok && res.cutoutDataUrl
            ? `${idx + 1}위 모델 실사 누끼를 배치했습니다!`
            : '모델 코드를 업데이트했습니다.'
        );
      } finally {
        setBusyAiKey(null);
      }
    };

    const handleGenerateCompanionCutting = () => {
      const syncedCutting = buildCompanionCuttingFromCompare(
        cmp,
        spec.store.branchName,
        spec.cutting
      );
      const companionSpec: StorePopSpec = {
        ...spec,
        id: 'spec_cut_' + Date.now().toString(36),
        hubMenu: 'edge_cutting',
        tpl: 'edge_cutting',
        cuttingVariant: 'A',
        fmt: 'CUTTING_A3_6UP',
        cutting: syncedCutting,
      };
      setSpec((prev) => ({
        ...prev,
        cutting: syncedCutting,
      }));
      if (onAddSpecToQueue) {
        onAddSpecToQueue(
          companionSpec,
          '현재 BEST 3 비교표와 100% 순위가 일치하는 1·2·3위 짝꿍 컷팅 POP 시트를 인쇄 보관함에 함께 담았습니다!'
        );
      } else {
        setSpec(companionSpec);
        notify('비교표 1·2·3위 모델과 동일한 짝꿍 컷팅 POP 시트를 생성했습니다!');
      }
    };

    return (
      <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
        <div className="text-xs font-black">BEST 3 · VS 스펙 비교 보드 설정</div>

        {/* 품목별 빠른 표준 프리셋 */}
        <div className="flex flex-wrap gap-1">
          {COMPARE_CATEGORY_PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => {
                setSpec((prev) => ({
                  ...prev,
                  compare: JSON.parse(JSON.stringify(pr.fields)),
                  colorConfig: pickAiShuffledPalette(prev.colorConfig, pr.mood),
                }));
                notify(`「${pr.label}」 표준 비교 데이터가 세팅되었습니다.`);
              }}
              className="px-2 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10.5px] font-extrabold cursor-pointer hover:border-[#E60012]"
            >
              {pr.label}
            </button>
          ))}
        </div>

        {/* 원클릭 짝꿍 1·2·3위 컷팅 POP 동기화 생성 버튼 */}
        <button
          type="button"
          onClick={handleGenerateCompanionCutting}
          className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Crown className="w-3.5 h-3.5 text-[#FDE047]" />
          <span>1·2·3위 짝꿍 컷팅 POP 시트 보관함 동시 생성</span>
        </button>

        {/* 편집 탭: 공통항목 / 1위 / 2위 / 3위 */}
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'common', label: '제목·항목' },
              { id: 0, label: '1위 모델' },
              { id: 1, label: '2위 모델' },
              { id: 2, label: '3위 모델' },
            ] as const
          ).map((tb) => (
            <button
              key={String(tb.id)}
              type="button"
              onClick={() => setActiveCmpCol(tb.id)}
              className={`py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${
                activeCmpCol === tb.id
                  ? 'bg-[#191F28] dark:bg-blue-600 text-white'
                  : 'bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {activeCmpCol === 'common' ? (
          <div className="space-y-2">
            <div>
              <label className={labelCls}>비교 보드 메인 제목</label>
              <input
                type="text"
                value={cmp.boardTitle}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    compare: { ...p.compare, boardTitle: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>상단 부제 설명</label>
              <input
                type="text"
                value={cmp.boardSubtitle}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    compare: { ...p.compare, boardSubtitle: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div className="space-y-1.5">
              <label className={labelCls}>비교 기준 5개 항목명</label>
              {cmp.specRowLabels.map((lbl, rIdx) => (
                <input
                  key={rIdx}
                  type="text"
                  value={lbl}
                  onChange={(e) =>
                    setSpec((p) => {
                      const nextRows = [...p.compare.specRowLabels] as [
                        string,
                        string,
                        string,
                        string,
                        string,
                      ];
                      nextRows[rIdx] = e.target.value;
                      return {
                        ...p,
                        compare: { ...p.compare, specRowLabels: nextRows },
                      };
                    })
                  }
                  placeholder={`비교 항목 ${rIdx + 1}`}
                  className={inputCls}
                />
              ))}
            </div>
          </div>
        ) : (
          /* 선택된 1위 / 2위 / 3위 모델 편집 */
          (() => {
            const mIdx = activeCmpCol;
            const curM = cmp.models[mIdx];
            return (
              <div className="space-y-2 rounded-2xl border border-[#E5E8EB] dark:border-slate-800 p-2.5 bg-[#F8FAFC] dark:bg-slate-900/50">
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className={labelCls}>브랜드</label>
                    <input
                      type="text"
                      value={curM.brand}
                      onChange={(e) => updateCmpModel(mIdx, { brand: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>순위 배지명</label>
                    <input
                      type="text"
                      value={curM.rankBadge}
                      onChange={(e) => updateCmpModel(mIdx, { rankBadge: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>모델 애칭 / 상품명</label>
                  <input
                    type="text"
                    value={curM.modelName}
                    onChange={(e) => updateCmpModel(mIdx, { modelName: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={curM.modelCode}
                    onChange={(e) =>
                      updateCmpModel(mIdx, { modelCode: e.target.value.toUpperCase() })
                    }
                    placeholder="모델코드"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    disabled={busyAiKey === `cmp_${mIdx}`}
                    onClick={() => void handleFetchCompareModelAi(mIdx)}
                    className="px-2.5 rounded-xl bg-[#1B64DA] text-white text-[11px] font-black shrink-0 cursor-pointer"
                  >
                    {busyAiKey === `cmp_${mIdx}` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      'AI 누끼'
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className={labelCls}>혜택 행사가 표기</label>
                    <input
                      type="text"
                      value={curM.salePriceText}
                      onChange={(e) => updateCmpModel(mIdx, { salePriceText: e.target.value })}
                      placeholder="374만원"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>월 구독료 / 보조혜택</label>
                    <input
                      type="text"
                      value={curM.subMonthlyText}
                      onChange={(e) => updateCmpModel(mIdx, { subMonthlyText: e.target.value })}
                      placeholder="구독 월 42,900원"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className={labelCls}>5대 스펙 값 (★ 클릭 시 우위 포인트 강조)</label>
                  {cmp.specRowLabels.map((rowLabel, rIdx) => {
                    const isWin = curM.winnerRows.includes(rIdx);
                    return (
                      <div key={rIdx} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const nextWins = isWin
                              ? curM.winnerRows.filter((x) => x !== rIdx)
                              : [...curM.winnerRows, rIdx];
                            updateCmpModel(mIdx, { winnerRows: nextWins });
                          }}
                          title={`${rowLabel} 우위 강조 토글`}
                          className={`w-8 h-9 rounded-xl text-xs font-black shrink-0 cursor-pointer ${
                            isWin
                              ? 'bg-[#E60012] text-white'
                              : 'bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[#8B95A1]'
                          }`}
                        >
                          ★
                        </button>
                        <input
                          type="text"
                          value={curM.specValues[rIdx]}
                          onChange={(e) => {
                            const nextSpecs = [...curM.specValues] as [
                              string,
                              string,
                              string,
                              string,
                              string,
                            ];
                            nextSpecs[rIdx] = e.target.value;
                            updateCmpModel(mIdx, { specValues: nextSpecs });
                          }}
                          placeholder={rowLabel}
                          className={inputCls}
                        />
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className={labelCls}>하단 “이런 고객님께 추천” 한 줄 결론</label>
                  <input
                    type="text"
                    value={curM.recommendTarget}
                    onChange={(e) => updateCmpModel(mIdx, { recommendTarget: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            );
          })()
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     메뉴 4: 엣지 컷팅 POP 멀티시트 입력폼 (edge_cutting)
     ═══════════════════════════════════════════════════════════════════ */
  if (spec.tpl === 'edge_cutting') {
    const ct = spec.cutting;
    const count = ct.sheetGrid === '4up' ? 4 : 6;
    const safeIdx = Math.min(activeCutIdx, count - 1);
    const curBadge = ct.badges[safeIdx];

    const updateBadge = (idx: number, patch: Partial<CuttingBadgeItem>) => {
      setSpec((prev) => {
        const nextBadges = [...prev.cutting.badges] as typeof prev.cutting.badges;
        nextBadges[idx] = { ...nextBadges[idx], ...patch };
        return {
          ...prev,
          cutting: { ...prev.cutting, badges: nextBadges },
        };
      });
    };

    const applyBatchCategoryRank = (catName: string) => {
      setSpec((prev) => {
        const br = prev.store.branchName || '경기광주점';
        const nextBadges = [...prev.cutting.badges] as typeof prev.cutting.badges;
        nextBadges[0] = {
          ...nextBadges[0],
          rankNum: 1,
          topKicker: `롯데하이마트 ${br}`,
          categoryLabel: catName,
          mainTitle: '판매 1위',
          subCopy: `${catName} 최다 판매 베스트`,
          metricBig: '1위',
        };
        nextBadges[1] = {
          ...nextBadges[1],
          rankNum: 2,
          topKicker: `롯데하이마트 ${br}`,
          categoryLabel: catName,
          mainTitle: '판매 2위',
          subCopy: `${catName} 만족도 우수 인기템`,
          metricBig: '2위',
        };
        nextBadges[2] = {
          ...nextBadges[2],
          rankNum: 3,
          topKicker: `롯데하이마트 ${br}`,
          categoryLabel: catName,
          mainTitle: '판매 3위',
          subCopy: `${catName} 매니저 추천 실속형`,
          metricBig: '3위',
        };
        return {
          ...prev,
          cutting: { ...prev.cutting, badges: nextBadges },
        };
      });
      notify(`「${catName}」 판매 1·2·3위 배지가 일괄 세팅되었습니다.`);
    };

    return (
      <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black inline-flex items-center gap-1">
            <Scissors className="w-3.5 h-3.5 text-[#E60012]" />
            <span>엣지 컷팅 멀티시트 설정</span>
          </span>
        </div>

        {/* 시트 분할 개수 & 재단/접이선 옵션 */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() =>
              setSpec((p) => ({
                ...p,
                fmt: 'CUTTING_A3_6UP',
                cutting: { ...p.cutting, sheetGrid: '6up' },
              }))
            }
            className={`py-2 rounded-xl text-[11px] font-black border cursor-pointer ${
              ct.sheetGrid === '6up'
                ? 'bg-[#191F28] text-white border-[#191F28]'
                : 'bg-white dark:bg-slate-800 border-[#D1D6DB]'
            }`}
          >
            6개 배치 (A3 130mm 표준)
          </button>
          <button
            type="button"
            onClick={() =>
              setSpec((p) => ({
                ...p,
                fmt: 'CUTTING_A4_4UP',
                cutting: { ...p.cutting, sheetGrid: '4up' },
              }))
            }
            className={`py-2 rounded-xl text-[11px] font-black border cursor-pointer ${
              ct.sheetGrid === '4up'
                ? 'bg-[#191F28] text-white border-[#191F28]'
                : 'bg-white dark:bg-slate-800 border-[#D1D6DB]'
            }`}
          >
            4개 배치 (A4 프린터용)
          </button>
        </div>

        <div className="flex flex-col gap-1 text-[11px] font-bold px-0.5">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={ct.showCutLine}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  cutting: { ...p.cutting, showCutLine: e.target.checked },
                }))
              }
            />
            <span>외곽 가위 오릴 점선 표시</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={ct.showFoldGuide}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  cutting: { ...p.cutting, showFoldGuide: e.target.checked },
                }))
              }
            />
            <span>하단 1/3 모서리 입체 부착 가이드 표시 (본사 17p 기준)</span>
          </label>
        </div>

        {/* 품목별 1·2·3위 일괄 세팅 */}
        <div>
          <label className={labelCls}>품목별 판매 1·2·3위 원클릭 세팅</label>
          <div className="flex flex-wrap gap-1">
            {['프리미엄 TV', '세탁건조기', '전기압력밥솥', '음식물처리기', '양문형 냉장고'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => applyBatchCategoryRank(cat)}
                  className="px-2 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-extrabold cursor-pointer hover:border-[#E60012]"
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        {/* 개별 배지 번호 탭 */}
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: count }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveCutIdx(idx)}
              className={`py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                safeIdx === idx
                  ? 'bg-[#E60012] text-white'
                  : 'bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968]'
              }`}
            >
              #{idx + 1}
            </button>
          ))}
        </div>

        {/* 선택 배지 상세 입력 */}
        <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 p-2.5 bg-[#F8FAFC] dark:bg-slate-900/50 space-y-2">
          <div>
            <label className={labelCls}>배지 등급 테두리</label>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { r: 1, label: '1위 골드' },
                  { r: 2, label: '2위 실버' },
                  { r: 3, label: '3위 브론즈' },
                  { r: 0, label: '추천 강조' },
                ] as const
              ).map((rk) => (
                <button
                  key={rk.r}
                  type="button"
                  onClick={() => updateBadge(safeIdx, { rankNum: rk.r })}
                  className={`py-1 rounded-lg text-[10.5px] font-black cursor-pointer ${
                    curBadge.rankNum === rk.r
                      ? 'bg-[#191F28] text-white'
                      : 'bg-white dark:bg-slate-800 border border-[#D1D6DB]'
                  }`}
                >
                  {rk.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>상단 지점명 · 리본 문구</label>
            <input
              type="text"
              value={curBadge.topKicker}
              onChange={(e) => updateBadge(safeIdx, { topKicker: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className={labelCls}>품목 · 카테고리</label>
              <input
                type="text"
                value={curBadge.categoryLabel}
                onChange={(e) => updateBadge(safeIdx, { categoryLabel: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>치수·등급 빅넘버 (시안 D)</label>
              <input
                type="text"
                value={curBadge.metricBig}
                onChange={(e) => updateBadge(safeIdx, { metricBig: e.target.value })}
                placeholder="58cm / 1등급"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>핵심 메인 문구 (가장 크게 표시)</label>
            <input
              type="text"
              value={curBadge.mainTitle}
              onChange={(e) => updateBadge(safeIdx, { mainTitle: e.target.value })}
              placeholder="판매 1위 / 강력 추천"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>하단 보조 설명 한 줄</label>
            <input
              type="text"
              value={curBadge.subCopy}
              onChange={(e) => updateBadge(safeIdx, { subCopy: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     메뉴 5: 설치솔루션 · 체험 · 동선 안내 입력폼 (solution_exp)
     ═══════════════════════════════════════════════════════════════════ */
  if (spec.tpl === 'solution_exp') {
    const sl = spec.solution;
    const v = spec.solutionVariant || 'A';

    return (
      <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
        <div className="text-xs font-black inline-flex items-center gap-1">
          <Award className="w-3.5 h-3.5 text-[#E60012]" />
          <span>설치솔루션 · LIVE 체험 · 동선 안내</span>
        </div>

        {/* 6종 실전 프리셋 원클릭 세팅 */}
        <div>
          <label className={labelCls}>매장 실전 프리셋 원클릭 불러오기</label>
          <div className="grid grid-cols-2 gap-1">
            {SOLUTION_EXP_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => {
                  setSpec((prev) => ({
                    ...prev,
                    solutionVariant: pr.recommendedVariant,
                    colorConfig: pickAiShuffledPalette(prev.colorConfig, pr.mood),
                    solution: {
                      ...prev.solution,
                      ...pr.patch,
                    },
                  }));
                  notify(`「${pr.label}」 시안이 세팅되었습니다.`);
                }}
                className={`px-2 py-1.5 rounded-xl text-[10.5px] font-extrabold border text-left cursor-pointer truncate ${
                  sl.diagramKind === pr.id
                    ? 'border-[#E60012] bg-[#FFF1F2] text-[#E60012]'
                    : 'border-[#D1D6DB] bg-white dark:bg-slate-800'
                }`}
              >
                {pr.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>상단 공감 질문 · 리드 문구</label>
          <input
            type="text"
            value={sl.painQuestion}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                solution: { ...p.solution, painQuestion: e.target.value },
              }))
            }
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>메인 핵심 헤드라인</label>
          <input
            type="text"
            value={sl.mainHeadline}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                solution: { ...p.solution, mainHeadline: e.target.value },
              }))
            }
            className={inputCls}
          />
        </div>

        {v !== 'C' && (
          <div>
            <label className={labelCls}>보조 상세 설명</label>
            <input
              type="text"
              value={sl.subLead}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  solution: { ...p.solution, subLead: e.target.value },
                }))
              }
              className={inputCls}
            />
          </div>
        )}

        {v === 'A' && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>도해 종류 선택</label>
                <select
                  value={sl.diagramKind === 'no_drill_tv' ? 'no_drill_tv' : 'slim_faucet'}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: {
                        ...p.solution,
                        diagramKind: e.target.value as 'slim_faucet' | 'no_drill_tv',
                      },
                    }))
                  }
                  className={inputCls}
                >
                  <option value="slim_faucet">슬림수전 공간확보 도해</option>
                  <option value="no_drill_tv">무타공 벽걸이TV 도해</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>메인 시공 금액</label>
                <input
                  type="text"
                  value={sl.priceValue1}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: { ...p.solution, priceValue1: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>시공 전(BEFORE) 설명</label>
                <input
                  type="text"
                  value={sl.beforeDesc}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: { ...p.solution, beforeDesc: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>시공 후(SOLUTION) 설명</label>
                <input
                  type="text"
                  value={sl.afterDesc}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: { ...p.solution, afterDesc: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </>
        )}

        {(v === 'A' || v === 'B') && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>가격·혜택 항목명</label>
                <input
                  type="text"
                  value={sl.priceLabel1}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: { ...p.solution, priceLabel1: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>강조 금액 / 상태</label>
                <input
                  type="text"
                  value={sl.priceValue1}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: { ...p.solution, priceValue1: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>핵심 포인트 3가지 (쉼표 구분)</label>
              <input
                type="text"
                value={sl.trustChecklist}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, trustChecklist: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
          </>
        )}

        {v === 'C' && (
          <>
            <div>
              <label className={labelCls}>안내 화살표 방향</label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { dir: 'up', icon: ArrowUp, label: '위층 ↑' },
                    { dir: 'down', icon: ArrowDown, label: '아래 ↓' },
                    { dir: 'right', icon: ArrowRight, label: '우측 →' },
                    { dir: 'left', icon: ArrowLeft, label: '좌측 ←' },
                  ] as Array<{ dir: WayfindingArrowDir; icon: any; label: string }>
                ).map((ar) => {
                  const Icon = ar.icon;
                  return (
                    <button
                      key={ar.dir}
                      type="button"
                      onClick={() =>
                        setSpec((p) => ({
                          ...p,
                          solution: { ...p.solution, arrowDir: ar.dir },
                        }))
                      }
                      className={`py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                        sl.arrowDir === ar.dir
                          ? 'bg-[#191F28] text-white'
                          : 'bg-white dark:bg-slate-800 border border-[#D1D6DB]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{ar.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-800 p-2 space-y-1.5">
              <label className={labelCls}>구역 1 (예: 2F 대형가전관 / 혜택 1)</label>
              <input
                type="text"
                value={sl.zone1Badge}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone1Badge: e.target.value },
                  }))
                }
                className={inputCls}
              />
              <input
                type="text"
                value={sl.zone1Title}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone1Title: e.target.value },
                  }))
                }
                className={inputCls}
              />
              <input
                type="text"
                value={sl.zone1Desc}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone1Desc: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-800 p-2 space-y-1.5">
              <label className={labelCls}>구역 2 (예: 1F 모토피아·모바일 / 혜택 2)</label>
              <input
                type="text"
                value={sl.zone2Badge}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone2Badge: e.target.value },
                  }))
                }
                className={inputCls}
              />
              <input
                type="text"
                value={sl.zone2Title}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone2Title: e.target.value },
                  }))
                }
                className={inputCls}
              />
              <input
                type="text"
                value={sl.zone2Desc}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    solution: { ...p.solution, zone2Desc: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
          </>
        )}

        <div>
          <label className={labelCls}>하단 고객 행동 유도 문구</label>
          <input
            type="text"
            value={sl.actionCallout}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                solution: { ...p.solution, actionCallout: e.target.value },
              }))
            }
            className={inputCls}
          />
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     세트판매형 시안 D 전용 보조: "+ 결합 시 소형가전 체감 월 0원 스포트라이트" 옵션
     ═══════════════════════════════════════════════════════════════════ */
  if (spec.tpl === 'package' && (spec.packageVariant || 'A') === 'D') {
    const pk = spec.pkg;
    const handleZeroAddonPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const cut = await cutoutUploadedFile(file);
        setSpec((p) => ({
          ...p,
          pkg: { ...p.pkg, zeroAddonImg: cut.dataUrl },
        }));
        notify('0원 결합 소형가전 사진을 적용했습니다.');
      } finally {
        e.target.value = '';
      }
    };

    return (
      <div className="rounded-2xl border-2 border-[#FDE047] bg-[#FEFCE8] dark:bg-amber-950/20 p-2.5 space-y-2 mt-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-black text-[#854D0E] dark:text-amber-300 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(pk.zeroAddonEnabled)}
            onChange={(e) =>
              setSpec((p) => ({
                ...p,
                pkg: { ...p.pkg, zeroAddonEnabled: e.target.checked },
              }))
            }
          />
          <Sparkles className="w-3.5 h-3.5" />
          <span>+ 결합 소형가전 체감 월 0원 스포트라이트 표시</span>
        </label>

        {pk.zeroAddonEnabled && (
          <div className="space-y-1.5">
            <input
              type="text"
              value={pk.zeroAddonCat || ''}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  pkg: { ...p.pkg, zeroAddonCat: e.target.value },
                }))
              }
              placeholder="결합 문구 (예: 동시 구독 혜택)"
              className={inputCls}
            />
            <input
              type="text"
              value={pk.zeroAddonModel || ''}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  pkg: { ...p.pkg, zeroAddonModel: e.target.value },
                }))
              }
              placeholder="소형 품목명 (예: 필립스 전기면도기 / 플럭스 밥솥)"
              className={inputCls}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={pk.zeroAddonOrigFee || ''}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    pkg: { ...p.pkg, zeroAddonOrigFee: e.target.value },
                  }))
                }
                placeholder="원래 월 1.8만원"
                className={inputCls}
              />
              <label className="h-9 rounded-xl bg-white border border-[#D1D6DB] text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>소형 사진</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleZeroAddonPhoto(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default StorePopIspMenuForms;
