import React, { useEffect, useMemo, useState } from 'react';
import { Coins, PhoneCall, UserPlus } from 'lucide-react';
import { FlagshipModalShell } from '../../components/ui/FlagshipModalShell';
import { FormattedMoneyInput } from '../../components/FormattedMoneyInput';
import {
  CustomerFreedCounts,
  CustomerItem,
  CustomerSaleType,
  CustomerStatus,
} from '../types/crm';
import {
  formatCurrency,
  formatPhoneNumber,
  getFridayDateStr,
  getNowDateTimeStr,
  getOffsetDateStr,
  getTodayStr,
} from '../utils/date';
import {
  calculateFreedIncentiveDetail,
  createEmptyFreedCounts,
  parsePurchasedModelsFromItemsText,
} from '../utils/settlementEngine';
import {
  adjustCustomerFreedCountSmart,
  CustomerFreedAdjustKey,
} from '../services/gasApi';

interface NewCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newCustomer: CustomerItem) => void;
  prefillData?: Partial<CustomerItem> | null;
}

export const NewCustomerModal: React.FC<NewCustomerModalProps> = ({
  isOpen,
  onClose,
  onSave,
  prefillData,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saleType, setSaleType] = useState<CustomerSaleType>('general');
  const [items, setItems] = useState('');
  const [performanceAmount, setPerformanceAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [netAmount, setNetAmount] = useState('');
  const [expectedBenefit, setExpectedBenefit] = useState('');
  const [contractDate, setContractDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('계약완료');
  const [memo, setMemo] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [giftItems, setGiftItems] = useState('');
  const [logisticsConfirmed, setLogisticsConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [freedCounts, setFreedCounts] = useState<CustomerFreedCounts>(() =>
    createEmptyFreedCounts()
  );

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
      setName(prefillData?.name || '');
      setPhone(prefillData?.phone || '');
      setSaleType(prefillData?.saleType || 'general');
      setItems(prefillData?.items || '');
      setPerformanceAmount(
        prefillData?.performanceAmount
          ? String(prefillData.performanceAmount)
          : prefillData?.paidAmount
          ? String(prefillData.paidAmount)
          : ''
      );
      setPaidAmount(
        prefillData?.paidAmount ? String(prefillData.paidAmount) : ''
      );
      setNetAmount(prefillData?.netAmount ? String(prefillData.netAmount) : '');
      setExpectedBenefit(prefillData?.expectedBenefit || '');
      setContractDate(prefillData?.contractDate || getTodayStr());
      setDeliveryDate(prefillData?.deliveryDate || '');
      setFollowUpDate(prefillData?.followUpDate || '');
      setStatus(prefillData?.status || '신규/미발송');
      setMemo(prefillData?.memo || '');
      setOrderNo(prefillData?.orderNo || '');
      setGiftItems(prefillData?.giftItems || '');
      setLogisticsConfirmed(Boolean(prefillData?.logisticsConfirmed));
      setFreedCounts(prefillData?.freedCounts || createEmptyFreedCounts());
    }
  }, [isOpen, prefillData]);

  const freedPreview = useMemo(
    () => calculateFreedIncentiveDetail(freedCounts),
    [freedCounts]
  );

  if (!isOpen) return null;

  const adjustFreed = (key: CustomerFreedAdjustKey, delta: number) => {
    setFreedCounts((prev) => adjustCustomerFreedCountSmart(prev, key, delta));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || (phone.trim() ? '직접등록 고객' : '');
    if (!cleanName) {
      setFormError('⚠️ 고객명 또는 연락처를 입력해 주세요.');
      return;
    }
    setFormError(null);

    const perfNum = Number(String(performanceAmount).replace(/\D/g, '')) || 0;
    const paidNum = Number(String(paidAmount).replace(/\D/g, '')) || perfNum;
    const netNum = Number(String(netAmount).replace(/\D/g, '')) || paidNum;
    const resolvedPerf = perfNum > 0 ? perfNum : paidNum;

    const parsedModels = parsePurchasedModelsFromItemsText(
      items,
      saleType === 'subscription' ? 'subscription' : 'general'
    );

    const nowMs = Date.now();
    const newCustomer: CustomerItem = {
      id: `CUST-${nowMs}`,
      regDate: getNowDateTimeStr(),
      contractDate: contractDate.trim() || getTodayStr(),
      name: cleanName,
      phone: phone.trim(),
      saleType,
      items: items.trim(),
      performanceAmount: resolvedPerf,
      generalProductTotal: saleType === 'subscription' ? 0 : resolvedPerf,
      subscriptionPrincipal: saleType === 'subscription' ? resolvedPerf : 0,
      freedCounts,
      purchasedModels: parsedModels,
      paidAmount: paidNum,
      netAmount: netNum,
      expectedBenefit: expectedBenefit.trim(),
      deliveryDate: deliveryDate.trim(),
      followUpDate: followUpDate.trim(),
      status,
      memo: memo.trim(),
      orderNo: orderNo.trim(),
      giftItems: giftItems.trim(),
      giftSent: false,
      logisticsConfirmed,
      deletedAt: undefined,
      updatedAtMs: nowMs,
    };

    onSave(newCustomer);
    onClose();
  };

  const inputBaseCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-100 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#1B64DA]';
  const labelBaseCls =
    'block text-xs font-bold text-[#4E5968] dark:text-slate-300 mb-1';

  return (
    <FlagshipModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="신규 상담/계약 고객 등록"
      subtitle="총판·실판 실적(원금/제품합계) · 프리드 · 구매 모델 수당 자동 연동"
      icon={<UserPlus className="w-4 h-4 text-[#E60012] dark:text-rose-400" />}
      maxWidthClass="max-w-lg"
      bodyClassName="flex flex-col flex-1 min-h-0 overflow-hidden"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col flex-1 min-h-0 overflow-hidden"
      >
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelBaseCls}>
                고객명 <span className="text-[#E60012]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="홍길동"
                className={inputBaseCls}
              />
            </div>

            <div>
              <label className={labelBaseCls}>연락처</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
                placeholder="010-1234-5678"
                className={inputBaseCls}
              />
            </div>
          </div>

          {/* 판매 구분 선택 (모바일 S26 울트라 등에서도 한 글자 줄바꿈 '준)' 없이 1줄 고정) */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F2F4F6] dark:bg-slate-900 border border-[#E5E8EB] dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSaleType('general')}
              className={`px-2 py-2 rounded-xl text-[11.5px] sm:text-xs font-black tracking-tight whitespace-nowrap cursor-pointer ${
                saleType === 'general'
                  ? 'bg-[#191F28] text-white dark:bg-[#60A5FA] dark:text-[#0B1120] shadow-2xs'
                  : 'text-[#4E5968] dark:text-slate-400'
              }`}
            >
              일반 구매 (제품합계 기준)
            </button>
            <button
              type="button"
              onClick={() => setSaleType('subscription')}
              className={`px-2 py-2 rounded-xl text-[11.5px] sm:text-xs font-black tracking-tight whitespace-nowrap cursor-pointer ${
                saleType === 'subscription'
                  ? 'bg-[#E60012] text-white shadow-2xs'
                  : 'text-[#4E5968] dark:text-slate-400'
              }`}
            >
              가전 구독 (구독원금 기준)
            </button>
          </div>

          <div>
            <label className="block text-[11.5px] sm:text-xs font-bold text-[#4E5968] dark:text-slate-300 mb-1 tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">
              구매/상담 품목 및 모델명 (쉼표 구분 시 모델수당 자동 매칭)
            </label>
            <input
              type="text"
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="예: 냉장고(RM70F64M2X), 워시타워(W20WAN)"
              className={`${inputBaseCls} placeholder:text-xs`}
            />
          </div>

          {/* 실적기준 금액 + 고객 안내용 결제가/체감가 */}
          <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 space-y-2">
            <div>
              <label className="block text-xs font-black text-[#059669] dark:text-emerald-300 mb-1 whitespace-nowrap">
                {saleType === 'subscription'
                  ? '💰 총판·실판 실적기준: 구독원금 (원)'
                  : '💰 총판·실판 실적기준: 제품 합계 금액 (원)'}
              </label>
              <FormattedMoneyInput
                value={
                  performanceAmount === ''
                    ? ''
                    : Number(String(performanceAmount).replace(/\D/g, '')) || 0
                }
                onValueChange={(_num, raw) => setPerformanceAmount(raw)}
                placeholder={
                  saleType === 'subscription'
                    ? '예: 2,490,000 (월요금이 아닌 총 구독원금)'
                    : '예: 6,200,000 (할인 전 제품 합계 금액)'
                }
                className="w-full px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-slate-900 sm:text-sm placeholder:text-xs font-black text-[#191F28] dark:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 mb-0.5 whitespace-nowrap">
                  {saleType === 'subscription'
                    ? '월 기준 구독료 (선택)'
                    : '고객 실결제가 (선택)'}
                </label>
                <FormattedMoneyInput
                  value={
                    paidAmount === ''
                      ? ''
                      : Number(String(paidAmount).replace(/\D/g, '')) || 0
                  }
                  onValueChange={(_num, raw) => setPaidAmount(raw)}
                  placeholder="5,400,000"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-100 sm:text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-bold text-[#E60012] dark:text-rose-300 mb-0.5 whitespace-nowrap">
                  최종 체감가 (선택)
                </label>
                <FormattedMoneyInput
                  value={
                    netAmount === ''
                      ? ''
                      : Number(String(netAmount).replace(/\D/g, '')) || 0
                  }
                  onValueChange={(_num, raw) => setNetAmount(raw)}
                  placeholder="4,350,000"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#FECDD3] dark:border-rose-500/40 bg-white dark:bg-slate-900 sm:text-xs font-bold text-[#E60012] dark:text-rose-300"
                />
              </div>
            </div>
          </div>

          {/* 프리드 가입 종류·건수 원터치 입력 (수당 즉시 미리보기) */}
          <div className="p-3 rounded-2xl bg-[#EFF6FF] dark:bg-blue-500/10 border border-[#BFDBFE] dark:border-blue-500/25 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11.5px] sm:text-xs font-black text-[#191F28] dark:text-slate-100 flex items-center gap-1 whitespace-nowrap">
                <Coins className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                💎 프리드 가입 건수 (선택 시 수당 자동 합산)
              </span>
              {freedPreview.totalIncentive > 0 && (
                <span className="text-xs font-black font-mono tabular-nums text-[#1B64DA] dark:text-blue-300 whitespace-nowrap shrink-0">
                  수당 +{formatCurrency(freedPreview.totalIncentive)}원
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5 text-center">
              {[
                { key: 'hi72' as const, label: '플러스72', sub: '9만' },
                { key: 'hi90' as const, label: '플러스90', sub: '9만' },
                { key: 'hi108' as const, label: '플러스108', sub: '9만' },
                { key: 'hf75' as const, label: '프리드75', sub: '6만' },
                { key: 'hf150' as const, label: '프리드150', sub: '12만' },
                { key: 'hf225' as const, label: '프리드225', sub: '18만' },
                { key: 'hf300' as const, label: '프리드300', sub: '24만' },
              ].map((item) => {
                const val = freedCounts[item.key] || 0;
                return (
                  <div
                    key={item.key}
                    className={`bg-white dark:bg-[#131C2E] rounded-xl border p-1.5 space-y-1 ${
                      val > 0
                        ? 'border-[#1B64DA] dark:border-blue-400 ring-1 ring-[#1B64DA]/20'
                        : 'border-[#BFDBFE] dark:border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] font-black text-[#191F28] dark:text-slate-100 whitespace-nowrap">
                      {item.label}
                    </div>
                    <div className="text-[10.5px] font-bold text-[#1B64DA] dark:text-blue-300 whitespace-nowrap">
                      건당 {item.sub}
                    </div>
                    <div className="flex items-center justify-center gap-0.5">
                      <button
                        type="button"
                        disabled={val <= 0}
                        onClick={() => adjustFreed(item.key, -1)}
                        className="w-5 h-5 rounded bg-[#F2F4F6] dark:bg-slate-800 disabled:opacity-35 text-[#4E5968] dark:text-slate-200 text-xs font-black cursor-pointer disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <span className="w-5 text-xs font-black font-mono tabular-nums">
                        {val}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustFreed(item.key, 1)}
                        className="w-5 h-5 rounded bg-[#1B64DA] text-white text-xs font-black cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-[#059669] dark:text-emerald-300 mb-1 whitespace-nowrap">
                📅 계약일 (월간 총판 실적 기준)
              </label>
              <input
                type="date"
                value={contractDate}
                onChange={(e) => setContractDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-500/10 text-[#191F28] dark:text-slate-100 text-base sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#1B64DA] dark:text-blue-300 mb-1 whitespace-nowrap">
                🚚 배송 예정일 (월간 실판 실적 기준)
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#BFDBFE] dark:border-blue-500/40 bg-[#EFF6FF]/60 dark:bg-blue-500/10 text-[#191F28] dark:text-slate-100 text-base sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1B64DA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelBaseCls}>진행 상태</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                className={`${inputBaseCls} font-bold cursor-pointer`}
              >
                <option value="신규/미발송">신규/미발송</option>
                <option value="발송완료">발송완료 (문자전송)</option>
                <option value="상담진행중">상담진행중</option>
                <option value="미구매/고민중">미구매/고민중 (재터치 대상)</option>
                <option value="계약완료">계약완료 (총판·수당 확정)</option>
                <option value="배송완료">배송완료 (실판 확정)</option>
                <option value="취소/보류">취소/보류</option>
              </select>
            </div>

            <div>
              <label className={labelBaseCls}>전표번호 (선택)</label>
              <input
                type="text"
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                placeholder="예: 250516-0042"
                className={inputBaseCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelBaseCls}>약속 사은품 (선택)</label>
              <input
                type="text"
                value={giftItems}
                onChange={(e) => setGiftItems(e.target.value)}
                placeholder="예: 냄비 3종 세트, 상품권 5만"
                className={`${inputBaseCls} placeholder:text-xs`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#1B64DA] dark:text-blue-300 flex items-center gap-1 whitespace-nowrap">
                  <PhoneCall className="w-3.5 h-3.5" /> 재연락 예정일
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFollowUpDate(getOffsetDateStr(3))}
                    className="px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-extrabold border border-[#BFDBFE] dark:border-blue-500/30 cursor-pointer whitespace-nowrap"
                  >
                    +3일뒤
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowUpDate(getFridayDateStr(false))}
                    className="px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-extrabold border border-[#BFDBFE] dark:border-blue-500/30 cursor-pointer whitespace-nowrap"
                  >
                    이번주 금
                  </button>
                </div>
              </div>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#BFDBFE] dark:border-blue-500/40 bg-[#EFF6FF]/40 dark:bg-blue-500/10 text-[#191F28] dark:text-slate-100 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#1B64DA]"
              />
            </div>
          </div>

          <div>
            <label className={labelBaseCls}>적용 혜택 요약 (선택)</label>
            <input
              type="text"
              value={expectedBenefit}
              onChange={(e) => setExpectedBenefit(e.target.value)}
              placeholder="예: 즉시할인 45만원 + 캐시백 30만원"
              className={inputBaseCls}
            />
          </div>

          <div>
            <label className={labelBaseCls}>상담 메모</label>
            <textarea
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="고객 특이사항, 카드 발급 여부, 입주일자 등"
              className="w-full px-3.5 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-100 text-base sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1B64DA]"
            />
          </div>

          {status === '계약완료' && (
            <label className="flex items-center gap-2 text-xs font-bold text-[#4E5968] dark:text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={logisticsConfirmed}
                onChange={(e) => setLogisticsConfirmed(e.target.checked)}
                className="rounded border-[#D1D6DB] text-[#1B64DA] focus:ring-[#1B64DA]"
              />
              물류(배차/재고) 확정 완료 상태로 등록
            </label>
          )}

          {formError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] dark:border-rose-500/35 text-[#E60012] dark:text-rose-300 text-xs font-extrabold">
              {formError}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3 bg-[#F8FAFC] dark:bg-[#0B1120]/80 border-t border-[#E5E8EB] dark:border-slate-800 shrink-0 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#4E5968] dark:text-slate-300 bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 transition cursor-pointer"
          >
            취소
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#E60012] hover:bg-[#C80010] text-white shadow-sm transition cursor-pointer"
          >
            고객 등록 완료
          </button>
        </div>
      </form>
    </FlagshipModalShell>
  );
};
