import React from 'react';

export type CuttingContourPass =
  | 'cutline'
  | 'sticker_margin'
  | 'extrude_3d'
  | 'keyline'
  | 'foreground';

export type CuttingApplianceIconKind =
  | 'auto'
  | 'none'
  | 'crown_only'
  | 'aircon_tower'
  | 'tv_miniled'
  | 'fridge_4door'
  | 'kimchi_fridge'
  | 'rice_cooker'
  | 'air_purifier'
  | 'robot_vac'
  | 'washer_dryer'
  | 'water_purifier'
  | 'disposer';

export const CUTTING_APPLIANCE_ICON_OPTIONS: ReadonlyArray<{
  id: CuttingApplianceIconKind;
  label: string;
}> = [
  { id: 'auto', label: '✨ 품목 자동 인식' },
  { id: 'crown_only', label: '👑 왕관 단독 강조' },
  { id: 'aircon_tower', label: '❄️ 스탠드 에어컨' },
  { id: 'tv_miniled', label: '📺 Mini LED · TV' },
  { id: 'fridge_4door', label: '🧊 4도어 냉장고' },
  { id: 'kimchi_fridge', label: '🥬 김치냉장고' },
  { id: 'washer_dryer', label: '🫧 세탁건조기' },
  { id: 'rice_cooker', label: '🍚 전기압력밥솥' },
  { id: 'air_purifier', label: '🌿 공기청정기' },
  { id: 'robot_vac', label: '🤖 로봇청소기' },
  { id: 'water_purifier', label: '💧 얼음·정수기' },
  { id: 'disposer', label: '♻️ 음식물처리기' },
  { id: 'none', label: '🚫 아이콘 숨김' },
];

export interface RankGiantTokenLayout {
  isRankPattern: boolean;
  prefix: string;
  giantNum: string;
  suffix: string;
}

/**
 * "판매 1위", "판매2위", "인기 3위", "만족도 1등", "BEST 1" 등을
 * 본사 실물 커팅 POP 비례(접두어 + 1.9배 자이언트 입체 숫자 + 접미어)로 분해
 */
export function parseRankGiantTokens(rawTitle: string): RankGiantTokenLayout {
  const clean = String(rawTitle || '').replace(/\n+/g, ' ').trim();
  if (!clean) {
    return { isRankPattern: false, prefix: '', giantNum: '', suffix: '' };
  }
  const korRank = clean.match(/^([가-힣A-Za-z]{1,5})\s*([1-9])\s*(위|등)(!{0,2})$/i);
  if (korRank) {
    return {
      isRankPattern: true,
      prefix: korRank[1],
      giantNum: korRank[2],
      suffix: `${korRank[3]}${korRank[4] || ''}`,
    };
  }
  const onlyNumRank = clean.match(/^([1-9])\s*(위|등)(!{0,2})$/);
  if (onlyNumRank) {
    return {
      isRankPattern: true,
      prefix: '',
      giantNum: onlyNumRank[1],
      suffix: `${onlyNumRank[2]}${onlyNumRank[3] || ''}`,
    };
  }
  return { isRankPattern: false, prefix: clean, giantNum: '', suffix: '' };
}

export function resolveApplianceIconKind(
  explicitKind: CuttingApplianceIconKind | undefined,
  categoryLabel = '',
  mainTitle = '',
  subCopy = ''
): Exclude<CuttingApplianceIconKind, 'auto'> {
  if (explicitKind && explicitKind !== 'auto') {
    return explicitKind;
  }
  const hay = `${categoryLabel} ${mainTitle} ${subCopy}`.toLowerCase();
  if (/에어컨|무풍|휘센|냉방|투인원|2in1/.test(hay)) return 'aircon_tower';
  if (/김치|딤채|김장/.test(hay)) return 'kimchi_fridge';
  if (/냉장고|양문형|4도어|푸드쇼케이스|디오스|얼음냉장/.test(hay)) return 'fridge_4door';
  if (/mini\s*led|qled|oled|올레드|tv|티비|네오|스탠바이미/.test(hay)) return 'tv_miniled';
  if (/밥솥|쿠쿠|쿠첸|압력솥/.test(hay)) return 'rice_cooker';
  if (/공기청정|청정기|퓨리케어|블루스카이/.test(hay)) return 'air_purifier';
  if (/로봇청소|청소기|로보락|스팀청소|코드제로|제트/.test(hay)) return 'robot_vac';
  if (/정수기|얼음정수/.test(hay)) return 'water_purifier';
  if (/음식물|플렌더|에코웨일|미생물/.test(hay)) return 'disposer';
  if (/세탁|건조|워시콤보|워시타워|그랑데|트롬/.test(hay)) return 'washer_dryer';
  return 'washer_dryer';
}

export interface ContourStrokeStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinejoin?: 'round' | 'miter' | 'bevel';
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeDasharray?: string;
  paintOrder?: 'stroke fill' | 'fill stroke';
}

/**
 * 하이마트 본사 실물 커팅 POP 스타일 3봉우리 입체 황금 왕관 (진주 구슬 + 보석 밴드)
 */
export function renderHimartCrownSvg(opts: {
  pass: CuttingContourPass;
  sp: ContourStrokeStyle;
  crownGradId?: string;
  goldCol: string;
  keylineCol: string;
  jewelCol?: string;
  scale?: number;
}): React.ReactNode {
  const { pass, sp, crownGradId, goldCol, keylineCol, jewelCol = '#EF4444', scale = 1 } = opts;
  const isFg = pass === 'foreground';
  const fillVal = isFg
    ? crownGradId
      ? `url(#${crownGradId})`
      : goldCol
    : sp.fill;

  return (
    <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
      {/* 왕관 몸체 */}
      <path
        d="M -40 18 L -50 -20 L -21 -3 L 0 -35 L 21 -3 L 50 -20 L 40 18 Z"
        {...sp}
        fill={fillVal}
        stroke={isFg ? keylineCol : sp.stroke}
        strokeWidth={isFg ? 7.5 : sp.strokeWidth}
      />
      {/* 하단 밴드 */}
      <rect
        x="-40"
        y="10"
        width="80"
        height="11"
        rx="5"
        {...sp}
        fill={isFg ? '#F59E0B' : sp.fill}
        stroke={isFg ? keylineCol : sp.stroke}
        strokeWidth={isFg ? 6 : sp.strokeWidth}
      />
      {/* 봉우리 꼭대기 진주 3개 */}
      <circle
        cx="-51"
        cy="-24"
        r="6.5"
        {...sp}
        fill={isFg ? '#FEF08A' : sp.fill}
        stroke={isFg ? keylineCol : sp.stroke}
        strokeWidth={isFg ? 5.5 : sp.strokeWidth}
      />
      <circle
        cx="0"
        cy="-39"
        r="8"
        {...sp}
        fill={isFg ? '#FEF08A' : sp.fill}
        stroke={isFg ? keylineCol : sp.stroke}
        strokeWidth={isFg ? 5.5 : sp.strokeWidth}
      />
      <circle
        cx="51"
        cy="-24"
        r="6.5"
        {...sp}
        fill={isFg ? '#FEF08A' : sp.fill}
        stroke={isFg ? keylineCol : sp.stroke}
        strokeWidth={isFg ? 5.5 : sp.strokeWidth}
      />
      {isFg && (
        <>
          {/* 광택 하이라이트 & 보석 */}
          <path
            d="M -32 6 L -40 -14 L -21 -1 L -2 -26"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="4" r="4.5" fill={jewelCol} stroke={keylineCol} strokeWidth="2" />
          <circle cx="-22" cy="6" r="3" fill="#FFFFFF" />
          <circle cx="22" cy="6" r="3" fill="#FFFFFF" />
        </>
      )}
    </g>
  );
}

/**
 * 본사 실사 갤러리(에어컨 / Mini LED / 냉장고 / 김치냉장고 / 밥솥 / 청정기 / 로봇청소기 / 세탁건조기 등)
 * 감성의 굵은 다크 아웃라인 입체 스티커 가전 벡터 파츠 (중심 0,0 · 기본 약 110x110)
 */
export function renderApplianceStickerVectorSvg(opts: {
  iconKind: Exclude<CuttingApplianceIconKind, 'auto'>;
  pass: CuttingContourPass;
  sp: ContourStrokeStyle;
  keylineCol: string;
  accentCol: string;
  primaryCol: string;
}): React.ReactNode {
  const { iconKind, pass, sp, keylineCol, accentCol, primaryCol } = opts;
  if (iconKind === 'none') return null;
  if (iconKind === 'crown_only') {
    return renderHimartCrownSvg({
      pass,
      sp,
      goldCol: accentCol,
      keylineCol,
      jewelCol: primaryCol,
      scale: 1.05,
    });
  }

  const isFg = pass === 'foreground';
  const bodyProps = (fgFill: string, fgStrokeW = 7) => ({
    ...sp,
    fill: isFg ? fgFill : sp.fill,
    stroke: isFg ? keylineCol : sp.stroke,
    strokeWidth: isFg ? fgStrokeW : sp.strokeWidth,
  });

  if (iconKind === 'aircon_tower') {
    return (
      <g>
        {/* 타워형 스탠드 에어컨 본체 */}
        <rect x="-28" y="-56" width="52" height="112" rx="11" {...bodyProps('#F8FAFC', 8)} />
        {/* 좌측 입체 측면 */}
        {isFg && (
          <>
            <path d="M -28 -45 L -16 -45 L -16 54 L -28 48 Z" fill="#CBD5E1" />
            <circle cx="4" cy="-28" r="14" fill="#0EA5E9" stroke={keylineCol} strokeWidth="3.5" />
            <circle cx="4" cy="-28" r="7" fill="#E0F2FE" />
            <circle cx="4" cy="4" r="14" fill="#38BDF8" stroke={keylineCol} strokeWidth="3.5" />
            <circle cx="4" cy="4" r="7" fill="#E0F2FE" />
            <rect x="-6" y="27" width="20" height="19" rx="3" fill="#E2E8F0" stroke={keylineCol} strokeWidth="2.5" />
          </>
        )}
        {/* 시원한 바람 스우시 화살표 */}
        <path
          d="M -48 -32 Q -12 -48 34 -26"
          {...sp}
          fill="none"
          stroke={isFg ? '#38BDF8' : sp.stroke}
          strokeWidth={isFg ? 8 : sp.strokeWidth}
        />
        <path
          d="M -44 -6 Q -6 -22 38 -2"
          {...sp}
          fill="none"
          stroke={isFg ? '#0284C7' : sp.stroke}
          strokeWidth={isFg ? 7.5 : sp.strokeWidth}
        />
      </g>
    );
  }

  if (iconKind === 'tv_miniled') {
    return (
      <g transform="rotate(-4)">
        {/* TV 스탠드 */}
        <path d="M -18 32 L -28 46 L 28 46 L 18 32 Z" {...bodyProps('#334155', 7.5)} />
        {/* 베젤리스 와이드 스크린 */}
        <rect x="-56" y="-38" width="112" height="72" rx="9" {...bodyProps('#0F172A', 8.5)} />
        {isFg && (
          <>
            {/* 무지개 비비드 컬러 패널 (Mini LED 실사 감성) */}
            <rect x="-50" y="-32" width="100" height="60" rx="5" fill="#38BDF8" />
            <path d="M -50 -32 L -10 -32 L -30 28 L -50 28 Z" fill="#F43F5E" />
            <path d="M -10 -32 L 26 -32 L 6 28 L -30 28 Z" fill="#FACC15" />
            <path d="M 26 -32 L 50 -32 L 50 28 L 6 28 Z" fill="#8B5CF6" />
            {/* 귀여운 스마일 페이스 */}
            <circle cx="-15" cy="-4" r="4.5" fill="#0F172A" />
            <circle cx="15" cy="-4" r="4.5" fill="#0F172A" />
            <circle cx="-13.5" cy="-5.5" r="1.6" fill="#FFFFFF" />
            <circle cx="16.5" cy="-5.5" r="1.6" fill="#FFFFFF" />
            <path
              d="M -8 4 Q 0 13 8 4"
              fill="none"
              stroke="#0F172A"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <ellipse cx="-24" cy="3" rx="5" ry="3" fill="#FDA4AF" />
            <ellipse cx="24" cy="3" rx="5" ry="3" fill="#FDA4AF" />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'fridge_4door') {
    return (
      <g transform="rotate(5)">
        <rect x="-42" y="-54" width="84" height="108" rx="10" {...bodyProps('#E2E8F0', 8.5)} />
        {isFg && (
          <>
            {/* 상단 좌우 비스포크 투톤 패널 */}
            <rect x="-37" y="-49" width="35" height="52" rx="4" fill="#F8FAFC" />
            <rect x="2" y="-49" width="35" height="52" rx="4" fill="#CBD5E1" />
            {/* 쇼케이스/디스펜서 디테일 */}
            <rect x="-26" y="-26" width="14" height="18" rx="2.5" fill="#64748B" />
            {/* 하단 좌우 냉동실 패널 */}
            <rect x="-37" y="7" width="35" height="42" rx="4" fill="#94A3B8" />
            <rect x="2" y="7" width="35" height="42" rx="4" fill="#CBD5E1" />
            {/* 십자 메탈 도어 라인 */}
            <line x1="0" y1="-50" x2="0" y2="50" stroke={keylineCol} strokeWidth="4.5" />
            <line x1="-39" y1="5" x2="39" y2="5" stroke={keylineCol} strokeWidth="5" />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'kimchi_fridge') {
    return (
      <g transform="rotate(-4)">
        <rect x="-44" y="-50" width="88" height="100" rx="10" {...bodyProps('#334155', 8.5)} />
        {isFg && (
          <>
            <rect x="-38" y="-44" width="76" height="34" rx="4" fill="#475569" />
            <rect x="-38" y="-5" width="76" height="22" rx="3" fill="#64748B" />
            <rect x="-38" y="21" width="76" height="23" rx="4" fill="#1E293B" />
            <rect x="-16" y="-31" width="32" height="5" rx="2.5" fill={accentCol} />
            <rect x="-16" y="4" width="32" height="4" rx="2" fill="#E2E8F0" />
            <rect x="-16" y="30" width="32" height="4" rx="2" fill="#E2E8F0" />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'rice_cooker') {
    return (
      <g>
        {/* 모락모락 스팀 */}
        <path
          d="M -14 -44 Q -20 -56 -10 -64 M 6 -46 Q 0 -58 10 -66"
          {...sp}
          fill="none"
          stroke={isFg ? accentCol : sp.stroke}
          strokeWidth={isFg ? 6.5 : sp.strokeWidth}
        />
        {/* 둥근 IH 압력밥솥 몸체 */}
        <rect x="-46" y="-32" width="92" height="74" rx="32" {...bodyProps('#F8FAFC', 8.5)} />
        {isFg && (
          <>
            <path d="M -42 -8 Q 0 -18 42 -8 L 42 -22 Q 0 -34 -42 -22 Z" fill="#CBD5E1" />
            <ellipse cx="0" cy="8" rx="22" ry="15" fill="#1E293B" stroke={keylineCol} strokeWidth="3" />
            <circle cx="0" cy="8" r="6" fill={primaryCol} />
            <rect x="-14" y="-37" width="28" height="9" rx="4.5" fill={accentCol} stroke={keylineCol} strokeWidth="3" />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'air_purifier') {
    return (
      <g>
        <rect x="-32" y="-54" width="64" height="108" rx="24" {...bodyProps('#F8FAFC', 8.5)} />
        {isFg && (
          <>
            <ellipse cx="0" cy="-34" rx="22" ry="9" fill="#0F172A" />
            <circle cx="0" cy="-34" r="5" fill="#34D399" />
            {[-8, 4, 16, 28, 40].map((yy) => (
              <line
                key={yy}
                x1="-20"
                y1={yy}
                x2="20"
                y2={yy}
                stroke="#94A3B8"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            ))}
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'robot_vac') {
    return (
      <g>
        <circle cx="0" cy="2" r="46" {...bodyProps('#F8FAFC', 8.5)} />
        <circle cx="0" cy="-14" r="14" {...bodyProps(accentCol, 6.5)} />
        {isFg && (
          <>
            <circle cx="0" cy="2" r="36" fill="none" stroke="#CBD5E1" strokeWidth="4" />
            <path d="M -26 20 Q 0 32 26 20" fill="none" stroke={primaryCol} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="0" cy="-14" r="5" fill="#0F172A" />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'water_purifier') {
    return (
      <g>
        <rect x="-32" y="-52" width="64" height="104" rx="12" {...bodyProps('#F8FAFC', 8.5)} />
        {isFg && (
          <>
            <rect x="-22" y="-14" width="44" height="46" rx="8" fill="#1E293B" />
            <rect x="-5" y="-14" width="10" height="14" rx="3" fill="#94A3B8" />
            <path d="M 0 6 C -9 18 -9 26 0 26 C 9 26 9 18 0 6 Z" fill="#38BDF8" />
            <rect x="-18" y="-38" width="36" height="10" rx="5" fill={accentCol} />
          </>
        )}
      </g>
    );
  }

  if (iconKind === 'disposer') {
    return (
      <g>
        <rect x="-36" y="-46" width="72" height="92" rx="20" {...bodyProps('#F8FAFC', 8.5)} />
        {isFg && (
          <>
            <rect x="-26" y="-34" width="52" height="16" rx="8" fill="#1E293B" />
            <circle cx="0" cy="-26" r="4" fill="#34D399" />
            <path
              d="M -2 18 C -18 18 -18 -2 2 -6 C 18 -2 18 18 -2 18 Z"
              fill="#10B981"
              stroke={keylineCol}
              strokeWidth="3"
            />
          </>
        )}
      </g>
    );
  }

  // 기본: 올인원 세탁건조기 (washer_dryer)
  return (
    <g>
      <rect x="-40" y="-50" width="80" height="100" rx="12" {...bodyProps('#F8FAFC', 8.5)} />
      {isFg && (
        <>
          <rect x="-32" y="-42" width="64" height="16" rx="5" fill="#0F172A" />
          <rect x="-24" y="-38" width="24" height="8" rx="3" fill="#38BDF8" />
          <circle cx="20" cy="-34" r="4.5" fill={accentCol} />
          <circle cx="0" cy="8" r="27" fill="#1E293B" stroke={keylineCol} strokeWidth="4.5" />
          <circle cx="0" cy="8" r="18" fill="#38BDF8" />
          <path d="M -16 8 Q -6 0 2 8 T 16 8" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}
