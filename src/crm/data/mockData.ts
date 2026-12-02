import { CustomerItem, SMSTemplate } from '../types/crm';
import { formatCurrency } from '../utils/date';
import {
  getEffectiveStoreDisplayName,
  loadConsultantProfile,
} from '../../utils/shareQuoteCodec';

function getSenderIntro(): string {
  const storeName = getEffectiveStoreDisplayName();
  const consultantName = (loadConsultantProfile().name || '').trim();
  return consultantName
    ? `${storeName} ${consultantName}입니다.`
    : `${storeName}입니다.`;
}

// 초기 실행 시 가짜 샘플 고객이 보이지 않도록 빈 배열로 시작합니다.
export const INITIAL_CUSTOMERS: CustomerItem[] = [];

export const SMS_TEMPLATES: SMSTemplate[] = [
  {
    id: 'quote_detail',
    label: '맞춤 견적안내',
    icon: '📋',
    badgeColor: 'bg-blue-600 text-white',
    generate: (c) =>
      [
        `안녕하세요 ${c.name} 고객님`,
        getSenderIntro(),
        '',
        '상담 도와드린 맞춤 견적 내용 정리해 드립니다.',
        '',
        `· 품목: ${c.items || '맞춤 가전'}`,
        `· 결제 예정가: ${formatCurrency(c.paidAmount)}원`,
        `· 적용 혜택: ${c.expectedBenefit || '매장 맞춤 혜택'}`,
        `· 최종 혜택가: ${formatCurrency(c.netAmount)}원`,
        ...(c.giftItems ? [`· 사은품: ${c.giftItems}`] : []),
        `· 희망 배송일: ${c.deliveryDate || '일정 조율 가능'}`,
        '',
        '확인해보시고 품목 조정이나 궁금하신 점 있으시면 편하게 말씀해 주세요.',
      ].join('\n'),
  },
  {
    id: 'promo_closing',
    label: '고민고객 안부·혜택',
    icon: '💬',
    badgeColor: 'bg-amber-600 text-white',
    generate: (c) =>
      [
        `안녕하세요 ${c.name} 고객님`,
        getSenderIntro(),
        '',
        `지난번 상담 도와드린 [${c.items || '가전 견적'}] 관련하여 의논은 좀 해보셨을까요?`,
        '',
        `안내드린 혜택(최종 혜택가 ${formatCurrency(c.netAmount)}원) 변동 전에 챙겨드리고자 연락드렸습니다.`,
        '품목 변경이나 타 견적 비교 필요하시면 편하게 말씀해 주세요.',
      ].join('\n'),
  },
  {
    id: 'delivery_notice',
    label: '배송 일정 안내',
    icon: '🚚',
    badgeColor: 'bg-emerald-600 text-white',
    generate: (c) =>
      [
        `안녕하세요 ${c.name} 고객님`,
        getSenderIntro(),
        '',
        `주문하신 [${c.items || '가전 제품'}] 배송 일정 안내드립니다.`,
        '',
        `· 배송 예정일: ${c.deliveryDate || '지정일'}`,
        ...(c.orderNo ? [`· 주문번호: ${c.orderNo}`] : []),
        '',
        '배송 당일 오전에 설치 기사님이 방문 시간 안내 전화를 드릴 예정입니다.',
        '설치 공간 확보와 기존 가전 수거 여부만 미리 확인 부탁드립니다.',
      ].join('\n'),
  },
  {
    id: 'happy_call',
    label: '설치 후 안부·혜택',
    icon: '🎁',
    badgeColor: 'bg-purple-600 text-white',
    generate: (c) =>
      [
        `안녕하세요 ${c.name} 고객님`,
        getSenderIntro(),
        '',
        `배송받으신 [${c.items || '가전 제품'}] 설치는 잘 마무리되셨을까요?`,
        '',
        `사용 중 불편하신 점 있으시면 언제든 연락 주시고, ${
          c.giftItems ? `약속드린 사은품(${c.giftItems})과 ` : ''
        }안내드린 캐시백·포인트 혜택(${
          c.expectedBenefit || '결제 혜택'
        })도 일정에 맞춰 챙겨드리겠습니다. 감사합니다.`,
      ].join('\n'),
  },
];
