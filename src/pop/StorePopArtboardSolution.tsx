import React from 'react';
import { SolutionDiagramKind, WayfindingArrowDir } from './storePopIspConfig';
import { ensureReadableTextOnBg, isDarkHexColor, isMeaningfulPopValue } from './storePopPaletteAndTypo';
import { calcHeadlineFontPx } from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

/**
 * [V2 디자이너 정밀 개선] 도형과 텍스트 영역을 좌(45% 단면 도해) / 우(55% 핵심 판독 콜아웃)로 완전 분리하여
 * 어떤 해상도에서도 글자와 점선 박스가 1px도 겹치지 않는 공학 벡터 도해
 */
const EngineeringCompareSvg: React.FC<{
  kind: SolutionDiagramKind;
  isBefore: boolean;
  accent: string;
  dark: boolean;
}> = ({ kind, isBefore, accent, dark }) => {
  const ink = dark ? '#F1F5F9' : '#0F172A';
  const sub = dark ? '#94A3B8' : '#475569';
  const wallFill = dark ? '#334155' : '#CBD5E1';
  const danger = '#EF4444';
  const ok = ensureReadableTextOnBg(accent, dark ? '#181E29' : '#FFFFFF', 3.5);

  if (kind === 'no_drill_tv') {
    return (
      <svg aria-hidden="true" viewBox="0 0 340 124" style={{ width: '100%', height: '116px' }}>
        {/* 좌측 단면 도해 구역 (x: 8 ~ 142) */}
        <rect
          x="8"
          y="8"
          width="132"
          height="108"
          rx="14"
          fill={dark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'}
        />
        {/* 타일 벽면 */}
        <rect x="20" y="16" width="22" height="92" rx="4" fill={wallFill} />
        <line x1="20" y1="46" x2="42" y2="46" stroke={dark ? '#1E293B' : '#94A3B8'} strokeWidth="1.2" />
        <line x1="20" y1="78" x2="42" y2="78" stroke={dark ? '#1E293B' : '#94A3B8'} strokeWidth="1.2" />

        {isBefore ? (
          <>
            {/* 타공 드릴 구멍 & 크랙 */}
            <circle cx="42" cy="36" r="5.5" fill={danger} />
            <circle cx="42" cy="88" r="5.5" fill={danger} />
            <path d="M 33 29 L 51 43 M 51 29 L 33 43" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M 42 36 L 54 24 M 42 88 L 53 98" stroke={danger} strokeWidth="1.8" strokeDasharray="2 2" />
            {/* 들뜬 일반 브라켓 + TV */}
            <rect x="52" y="34" width="18" height="56" rx="2" fill="#94A3B8" />
            <rect x="74" y="20" width="14" height="84" rx="3" fill="#475569" />
            {/* 간격 치수 표시 */}
            <text x="112" y="66" textAnchor="middle" fill={danger} fontSize="12" fontWeight="900">
              8cm 들뜸
            </text>

            {/* 우측 콜아웃 텍스트 구역 (x: 154 ~ 332) */}
            <rect x="154" y="20" width="68" height="20" rx="6" fill="#FEE2E2" />
            <text x="188" y="34" textAnchor="middle" fill="#B91C1C" fontSize="11" fontWeight="900">
              타공 손상
            </text>
            <text x="154" y="62" fill={danger} fontSize="16.5" fontWeight="900">
              타일 4~8곳 드릴 구멍
            </text>
            <text x="154" y="84" fill={ink} fontSize="13" fontWeight="700">
              대리석·아트월 균열 위험
            </text>
            <text x="154" y="102" fill={sub} fontSize="12" fontWeight="700">
              전세·입주 퇴거 시 원상복구 부담
            </text>
          </>
        ) : (
          <>
            {/* 콘센트 단자함 특허 무타공 브라켓 + 초밀착 TV */}
            <rect x="34" y="44" width="12" height="36" rx="2" fill={ok} />
            <rect x="46" y="22" width="10" height="80" rx="3" fill={ok} />
            <rect x="58" y="18" width="11" height="88" rx="3" fill={dark ? '#F8FAFC' : '#0F172A'} />
            <text x="104" y="60" textAnchor="middle" fill={ok} fontSize="12.5" fontWeight="900">
              초밀착!
            </text>
            <text x="104" y="76" textAnchor="middle" fill={sub} fontSize="11" fontWeight="800">
              타공 0개
            </text>

            {/* 우측 콜아웃 텍스트 구역 */}
            <rect x="154" y="20" width="82" height="20" rx="6" fill={ok} fillOpacity="0.16" />
            <text x="195" y="34" textAnchor="middle" fill={ok} fontSize="11" fontWeight="900">
              특허 무타공 공법
            </text>
            <text x="154" y="62" fill={ok} fontSize="16.5" fontWeight="900">
              벽 구멍 0개 · 갤러리 밀착
            </text>
            <text x="154" y="84" fill={ink} fontSize="13" fontWeight="800">
              셋톱박스·전선 매립 깔끔 마감
            </text>
            <text x="154" y="102" fill={sub} fontSize="12" fontWeight="700">
              5년 무상보증 · 이사 시 100% 원복
            </text>
          </>
        )}
      </svg>
    );
  }

  /* 기본: 슬림수전 시공 전(15cm 돌출 간섭) vs 시공 후(3cm 벽면 초밀착) 정밀 단면 도해 */
  return (
    <svg aria-hidden="true" viewBox="0 0 340 124" style={{ width: '100%', height: '116px' }}>
      {/* 좌측 단면 도해 구역 (x: 8 ~ 146) */}
      <rect
        x="8"
        y="8"
        width="138"
        height="108"
        rx="14"
        fill={dark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'}
      />
      {/* 다용도실 벽면 */}
      <rect x="16" y="16" width="16" height="92" rx="3" fill={wallFill} />

      {isBefore ? (
        <>
          {/* 길게 튀어나온 일반 수도꼭지 (15cm 돌출) */}
          <rect x="32" y="34" width="42" height="10" rx="3" fill={danger} />
          <rect x="64" y="42" width="10" height="15" rx="2.5" fill={danger} />
          {/* 양방향 간섭 화살표 */}
          <line x1="34" y1="68" x2="76" y2="68" stroke={danger} strokeWidth="2" />
          <text x="55" y="83" textAnchor="middle" fill={danger} fontSize="10.5" fontWeight="900">
            15cm 간섭
          </text>
          {/* 앞으로 밀려나온 세탁건조기 (점선 경고) */}
          <rect
            x="80"
            y="20"
            width="58"
            height="86"
            rx="8"
            fill={danger}
            fillOpacity="0.08"
            stroke={danger}
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />
          <circle cx="109" cy="64" r="16" fill="none" stroke={danger} strokeWidth="2" />

          {/* 우측 콜아웃 텍스트 구역 (x: 158 ~ 334) — 도형과 겹침 0% */}
          <rect x="158" y="20" width="76" height="20" rx="6" fill="#FEE2E2" />
          <text x="196" y="34" textAnchor="middle" fill="#B91C1C" fontSize="11" fontWeight="900">
            돌출 간섭 발생
          </text>
          <text x="158" y="62" fill={danger} fontSize="16.5" fontWeight="900">
            앞으로 15cm 돌출
          </text>
          <text x="158" y="84" fill={ink} fontSize="13" fontWeight="700">
            세탁기가 앞으로 밀려 나옴
          </text>
          <text x="158" y="102" fill={sub} fontSize="12" fontWeight="700">
            출입문 걸림 · 다용도실 통로 협소
          </text>
        </>
      ) : (
        <>
          {/* 벽면 초밀착 슬림수전 (3cm 이내) */}
          <rect x="32" y="32" width="12" height="24" rx="3" fill={ok} />
          {/* 벽에 바짝 밀착된 세탁건조기 */}
          <rect
            x="48"
            y="18"
            width="62"
            height="88"
            rx="8"
            fill={ok}
            fillOpacity="0.14"
            stroke={ok}
            strokeWidth="2.8"
          />
          <circle cx="79" cy="63" r="17" fill="none" stroke={ok} strokeWidth="2.4" />
          {/* 확보된 전면 여유 공간 표시 */}
          <line x1="115" y1="63" x2="138" y2="63" stroke={ok} strokeWidth="2.2" strokeDasharray="3 2" />
          <text x="126" y="53" textAnchor="middle" fill={ok} fontSize="10.5" fontWeight="900">
            +10cm
          </text>
          <text x="126" y="78" textAnchor="middle" fill={ok} fontSize="9.5" fontWeight="800">
            여유!
          </text>

          {/* 우측 콜아웃 텍스트 구역 */}
          <rect x="158" y="20" width="84" height="20" rx="6" fill={ok} fillOpacity="0.16" />
          <text x="200" y="34" textAnchor="middle" fill={ok} fontSize="11" fontWeight="900">
            초밀착 공간 해결
          </text>
          <text x="158" y="62" fill={ok} fontSize="16.5" fontWeight="900">
            벽면 초밀착 깔끔 수납!
          </text>
          <text x="158" y="84" fill={ink} fontSize="13" fontWeight="800">
            전면 최대 10cm 여유 공간 확보
          </text>
          <text x="158" y="102" fill={sub} fontSize="12" fontWeight="700">
            워시타워 · AI 콤보 빌트인핏 완성
          </text>
        </>
      )}
    </svg>
  );
};

/**
 * [V2 디자이너 개선] LIVE 체험존 중앙 시선 유도 인터랙티브 벡터 일러스트 (스탠바이미 90° 회전 · 터치 · 사운드웨이브)
 */
const LiveExperienceCenterpiece: React.FC<{
  accent: string;
  primary: string;
  gold: string;
  dark: boolean;
  isWide: boolean;
  isAudioMode: boolean;
}> = ({ accent, primary, gold, dark, isWide, isAudioMode }) => {
  const cardBg = dark
    ? 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(15,23,42,0.75) 100%)'
    : 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 100%)';
  const strokeCol = dark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.12)';
  const hiCol = ensureReadableTextOnBg(accent, dark ? '#0F172A' : '#FFFFFF', 3.5);

  return (
    <div
      style={{
        background: cardBg,
        borderRadius: '26px',
        border: `2px solid ${strokeCol}`,
        padding: isWide ? '16px 26px' : '22px 30px',
        display: 'grid',
        gridTemplateColumns: '190px 1fr',
        alignItems: 'center',
        gap: '24px',
        boxShadow: dark
          ? '0 14px 32px rgba(0,0,0,0.34)'
          : '0 12px 28px rgba(15,23,42,0.06)',
      }}
    >
      {/* 좌측: 회전 스크린 / 사운드 음파 모션 도해 SVG */}
      <svg aria-hidden="true" viewBox="0 0 190 136" style={{ width: '100%', height: isWide ? '112px' : '132px' }}>
        {isAudioMode ? (
          <>
            {/* 미라이 스피커 곡면 사운드 파동 도해 */}
            <rect x="22" y="34" width="64" height="72" rx="12" fill={dark ? '#1E293B' : '#0F172A'} stroke={gold} strokeWidth="3" />
            <path d="M 36 46 Q 62 70 36 94" fill="none" stroke={gold} strokeWidth="2.5" />
            <path d="M 102 52 Q 118 70 102 88" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 118 40 Q 142 70 118 100" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
            <path d="M 134 26 Q 166 70 134 114" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
            <circle cx="54" cy="70" r="6" fill="#10B981" />
          </>
        ) : (
          <>
            {/* 가로 화면 + 세로 90도 회전 고스트 프레임 + 스탠드 + 터치 리플 */}
            <rect
              x="46"
              y="12"
              width="56"
              height="90"
              rx="8"
              fill="none"
              stroke={hiCol}
              strokeWidth="2.2"
              strokeDasharray="5 4"
              opacity="0.65"
            />
            <rect
              x="20"
              y="26"
              width="106"
              height="66"
              rx="9"
              fill={dark ? '#0F172A' : '#1E293B'}
              stroke={gold}
              strokeWidth="3"
            />
            <line x1="73" y1="92" x2="73" y2="122" stroke={dark ? '#CBD5E1' : '#64748B'} strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="73" cy="123" rx="28" ry="6" fill={dark ? '#94A3B8' : '#CBD5E1'} />
            {/* 터치 리플 링 */}
            <circle cx="73" cy="59" r="11" fill={hiCol} fillOpacity="0.28" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="73" cy="59" r="20" fill="none" stroke={gold} strokeWidth="1.8" strokeDasharray="3 3" />
            {/* 90도 회전 커브 화살표 */}
            <path d="M 138 44 Q 158 24 136 12" fill="none" stroke={hiCol} strokeWidth="3" strokeLinecap="round" />
            <polygon points="136,7 130,16 141,17" fill={hiCol} />
            <text x="164" y="66" textAnchor="middle" fill={hiCol} fontSize="11.5" fontWeight="900">
              90° 회전
            </text>
          </>
        )}
      </svg>

      {/* 우측: 즉시 체험 안내 배지 & 안심 가이드 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontSize: isWide ? '20px' : '22px', fontWeight: 900, color: dark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.03em', wordBreak: 'keep-all' }}>
          전원이 켜져 있습니다 · 눈치 보지 말고 직접 조작해 보세요!
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {(isAudioMode
            ? ['✓ 볼륨 낮춰도 또렷한 대사 전달', '✓ 리모컨 볼륨 직접 조절 가능', '✓ 거실 청취 거리 실물 테스트']
            : ['✓ 화면 터치 · OTT 앱 실행 OK', '✓ 가로 ↔ 세로 90° 스와이프 회전', '✓ 무빙 휠 이동감 직접 테스트']
          ).map((pill, idx) => (
            <span
              key={idx}
              style={{
                padding: '6px 13px',
                borderRadius: '99px',
                background: idx === 0 ? primary : dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                color:
                  idx === 0
                    ? ensureReadableTextOnBg('#FFFFFF', primary, 4.2)
                    : dark
                    ? '#E2E8F0'
                    : '#1E293B',
                border: idx === 0 ? 'none' : `1px solid ${strokeCol}`,
                fontSize: '13.5px',
                fontWeight: 800,
              }}
            >
              {pill}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const DirectionArrowIcon: React.FC<{ dir: WayfindingArrowDir; color: string }> = ({
  dir,
  color,
}) => {
  const rot =
    dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  const dirLabel =
    dir === 'up' ? '위층 이동' : dir === 'down' ? '아래층 이동' : dir === 'right' ? '우측 코너' : '좌측 코너';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        style={{
          width: '72px',
          height: '72px',
          transform: `rotate(${rot}deg)`,
          filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.28))',
        }}
      >
        <circle cx="32" cy="32" r="30" fill={color} stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M32 15L47 30M32 15L17 30M32 15V49"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span style={{ fontSize: '12px', fontWeight: 900, letterSpacing: '0.02em', opacity: 0.92, whiteSpace: 'nowrap' }}>
        {dirLabel}
      </span>
    </div>
  );
};

export const StorePopArtboardSolution: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    isDark,
    surfaceBg,
    inkColor,
    subColor,
    titleColor,
    priceColor,
    lineColor,
    headlineFontFamily,
    numberFontFamily,
    titleScale,
    priceScale,
    baseBoardStyle,
    makeEdProps,
    renderMasthead,
    renderFooter,
  } = ctx;

  const variant = spec.solutionVariant || 'A';
  const sl = spec.solution;
  const headerBg = theme.primary;
  const headerOnText = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);
  const checks = String(sl.trustChecklist || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-A] 설치 고민 해결 솔루션 보드 (슬림수전 9.9만 · 무타공 직공TV 29.9만)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    const headPx = Math.round(
      Math.max(12, Math.round(calcHeadlineFontPx(sl.mainHeadline, isWide ? 42 : 48, 12) * titleScale * ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100)))
    );

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('INSTALLATION & SPACE SOLUTION', { darkBg: isDark })}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '16px 46px 14px' : '22px 46px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '12px' : '16px',
            zIndex: 2,
          }}
        >
          {/* 상단 공감 질문 + 솔루션 메인 헤드라인 */}
          <div>
            <div
              {...makeEdProps('solution', 'painQuestion')}
              style={{
                display: 'inline-block',
                padding: '7px 18px',
                borderRadius: '99px',
                background: headerBg,
                color: headerOnText,
                fontSize: isWide ? '15px' : '16px',
                fontWeight: 800,
                marginBottom: '12px',
                wordBreak: 'keep-all',
              }}
            >
              Q. {sl.painQuestion}
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('solution', 'mainHeadline')}
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: '-0.038em',
                color: titleColor,
                margin: 0,
                wordBreak: 'keep-all',
              }}
            >
              {sl.mainHeadline}
            </h1>

            <p
              {...makeEdProps('solution', 'subLead')}
              style={{
                fontSize: isWide ? '16px' : '17.5px',
                fontWeight: 700,
                color: subColor,
                margin: '8px 0 0',
                lineHeight: 1.4,
                wordBreak: 'keep-all',
              }}
            >
              {sl.subLead}
            </p>
          </div>

          {/* 중단: BEFORE -> SOLUTION 공학 벡터 도해 카드 (겹침 0% 좌우 2단 분할 도해) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              position: 'relative',
            }}
          >
            {/* BEFORE */}
            <div
              style={{
                background: surfaceBg,
                borderRadius: '22px',
                padding: isWide ? '16px 18px' : '20px 20px',
                border: `1.5px solid ${lineColor}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    background: '#FEE2E2',
                    color: '#B91C1C',
                    fontSize: '12px',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  BEFORE
                </span>
                <span
                  {...makeEdProps('solution', 'beforeTitle')}
                  style={{ fontSize: '16.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}
                >
                  {sl.beforeTitle}
                </span>
              </div>

              <EngineeringCompareSvg
                kind={sl.diagramKind}
                isBefore
                accent={theme.accent}
                dark={isDark}
              />

              <p
                {...makeEdProps('solution', 'beforeDesc')}
                style={{
                  margin: 0,
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: subColor,
                  lineHeight: 1.38,
                  wordBreak: 'keep-all',
                }}
              >
                {sl.beforeDesc}
              </p>
            </div>

            {/* AFTER (SOLUTION) */}
            <div
              style={{
                background: surfaceBg,
                borderRadius: '22px',
                padding: isWide ? '16px 18px' : '20px 20px',
                border: `2.5px solid ${theme.accent}`,
                boxShadow: isDark
                  ? '0 14px 32px rgba(0,0,0,0.36)'
                  : '0 12px 28px rgba(15,23,42,0.08)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    background: theme.accent,
                    color: ensureReadableTextOnBg('#FFFFFF', theme.accent, 4.2),
                    fontSize: '12px',
                    fontWeight: 900,
                    flexShrink: 0,
                  }}
                >
                  SOLUTION
                </span>
                <span
                  {...makeEdProps('solution', 'afterTitle')}
                  style={{ fontSize: '16.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}
                >
                  {sl.afterTitle}
                </span>
              </div>

              <EngineeringCompareSvg
                kind={sl.diagramKind}
                isBefore={false}
                accent={theme.accent}
                dark={isDark}
              />

              <p
                {...makeEdProps('solution', 'afterDesc')}
                style={{
                  margin: 0,
                  fontSize: '13.5px',
                  fontWeight: 800,
                  color: inkColor,
                  lineHeight: 1.38,
                  wordBreak: 'keep-all',
                }}
              >
                {sl.afterDesc}
              </p>
            </div>
          </div>

          {/* 투명 정찰제 시공 가격 볼트 & 안심 체크리스트 (단어 중간 끊김 0%) */}
          <div
            style={{
              background: surfaceBg,
              borderRadius: '24px',
              padding: isWide ? '18px 26px' : '22px 28px',
              border: `2.5px solid ${theme.gold}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: sl.priceValue2 ? '1.22fr 0.78fr' : '1fr',
                gap: '20px',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <span
                  {...makeEdProps('solution', 'priceLabel1')}
                  style={{
                    fontSize: '17px',
                    fontWeight: 900,
                    color: inkColor,
                    lineHeight: 1.28,
                    wordBreak: 'keep-all',
                  }}
                >
                  {sl.priceLabel1}
                </span>
                <span
                  {...makeEdProps('solution', 'priceValue1')}
                  style={{
                    fontFamily: numberFontFamily,
                    fontSize: `${Math.round((isWide ? 42 : 46) * priceScale)}px`,
                    fontWeight: 900,
                    color: priceColor,
                    letterSpacing: '-0.03em',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {sl.priceValue1}
                </span>
              </div>

              {sl.priceValue2 && (
                <div
                  style={{
                    paddingLeft: '18px',
                    borderLeft: `1.5px solid ${lineColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <span
                    {...makeEdProps('solution', 'priceLabel2')}
                    style={{
                      fontSize: '14.5px',
                      fontWeight: 800,
                      color: subColor,
                      lineHeight: 1.28,
                      wordBreak: 'keep-all',
                    }}
                  >
                    {sl.priceLabel2}
                  </span>
                  <span
                    {...makeEdProps('solution', 'priceValue2')}
                    style={{
                      fontFamily: numberFontFamily,
                      fontSize: `${Math.round((isWide ? 26 : 30) * priceScale)}px`,
                      fontWeight: 900,
                      color: inkColor,
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {sl.priceValue2}
                  </span>
                </div>
              )}
            </div>

            {checks.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  paddingTop: '12px',
                  borderTop: `1px dashed ${lineColor}`,
                }}
              >
                {checks.map((ck, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '5px 14px',
                      borderRadius: '99px',
                      background: isDark ? 'rgba(255,255,255,0.08)' : theme.surfaceTint,
                      color: inkColor,
                      fontSize: '13.5px',
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ✓ {ck}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 하단 실물 샘플 확인 행동 유도 바 */}
          <div
            {...makeEdProps('solution', 'actionCallout')}
            style={{
              background: headerBg,
              color: headerOnText,
              borderRadius: '18px',
              padding: '15px 24px',
              fontSize: isWide ? '15.5px' : '16.5px',
              fontWeight: 900,
              textAlign: 'center',
              wordBreak: 'keep-all',
              lineHeight: 1.35,
            }}
          >
            👉 {sl.actionCallout}
          </div>
        </div>

        {renderFooter('설치 실측 · 전문 시공 상담')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-B] LIVE 상시 작동 체험존 액션 카드 (스탠바이미 · 미라이 스피커 · 타건샵)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const headPx = Math.round(
      Math.max(12, Math.round(calcHeadlineFontPx(sl.mainHeadline, isWide ? 48 : 58, 12) * titleScale * ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100)))
    );
    const isAudioMode =
      /스피커|미라이|사운드|음성|볼륨|오디오/i.test(
        `${sl.mainHeadline} ${sl.painQuestion} ${sl.subLead}`
      );

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('LIVE EXPERIENCE ZONE', { darkBg: isDark })}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '18px 48px 16px' : '26px 48px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '14px' : '18px',
            zIndex: 2,
          }}
        >
          {/* LIVE 전원 ON 상태 배지 + 초대형 행동 유도 헤드라인 */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '7px 18px',
                borderRadius: '99px',
                background: theme.accent,
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 900,
                marginBottom: '14px',
              }}
            >
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: '#A7F3D0',
                  boxShadow: '0 0 0 4px rgba(167,243,208,0.28)',
                }}
              />
              <span>LIVE ON · 지금 바로 손으로 체험 가능</span>
            </div>

            <div
              {...makeEdProps('solution', 'painQuestion')}
              style={{
                fontSize: isWide ? '19px' : '21px',
                fontWeight: 800,
                color: ensureReadableTextOnBg(theme.accent, theme.bg, 3.8),
                marginBottom: '6px',
                wordBreak: 'keep-all',
              }}
            >
              {sl.painQuestion}
            </div>

            <h1
              data-pop-role="headline"
              {...makeEdProps('solution', 'mainHeadline')}
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${headPx}px`,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: '-0.04em',
                color: titleColor,
                margin: 0,
                wordBreak: 'keep-all',
              }}
            >
              {sl.mainHeadline}
            </h1>

            <p
              {...makeEdProps('solution', 'subLead')}
              style={{
                fontSize: isWide ? '16px' : '18.5px',
                fontWeight: 700,
                color: subColor,
                marginTop: '10px',
                marginBottom: 0,
                lineHeight: 1.42,
                wordBreak: 'keep-all',
              }}
            >
              {sl.subLead}
            </p>
          </div>

          {/* 중앙 인터랙티브 체험 일러스트 데크 (빈 여백 제로화 & 직관적 행동 유도) */}
          <LiveExperienceCenterpiece
            accent={theme.accent}
            primary={headerBg}
            gold={theme.gold}
            dark={isDark}
            isWide={isWide}
            isAudioMode={isAudioMode}
          />

          {/* 3단계 체험 포인트 카드 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '16px',
            }}
          >
            {(checks.length >= 3
              ? checks
              : ['자유롭게 직접 터치·조작', '성능·음질·화질 실물 체감', '맞춤 구독·할인가 즉시 설계']
            ).map((stepTxt, idx) => (
              <div
                key={idx}
                style={{
                  background: surfaceBg,
                  borderRadius: '22px',
                  padding: isWide ? '16px 18px' : '20px 20px',
                  border: `2px solid ${idx === 0 ? theme.accent : lineColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '11px',
                      background: idx === 0 ? theme.accent : headerBg,
                      color: ensureReadableTextOnBg(
                        '#FFFFFF',
                        idx === 0 ? theme.accent : headerBg,
                        4.2
                      ),
                      fontFamily: numberFontFamily,
                      fontSize: '15.5px',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: 900, color: subColor, letterSpacing: '0.06em' }}>
                    STEP {idx + 1}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: isWide ? '16.5px' : '18.5px',
                    fontWeight: 900,
                    color: inkColor,
                    lineHeight: 1.32,
                    wordBreak: 'keep-all',
                  }}
                >
                  {stepTxt}
                </div>
              </div>
            ))}
          </div>

          {/* 하단 체감 혜택 & 상담 연결 바 */}
          <div
            style={{
              background: headerBg,
              color: headerOnText,
              borderRadius: '24px',
              padding: isWide ? '18px 28px' : '22px 30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
            }}
          >
            <div>
              <div
                {...makeEdProps('solution', 'priceLabel1')}
                style={{ fontSize: '14.5px', fontWeight: 800, opacity: 0.9 }}
              >
                {sl.priceLabel1}
              </div>
              <div
                {...makeEdProps('solution', 'actionCallout')}
                style={{
                  fontSize: isWide ? '15.5px' : '17px',
                  fontWeight: 800,
                  marginTop: '5px',
                  wordBreak: 'keep-all',
                  lineHeight: 1.35,
                }}
              >
                {sl.actionCallout}
              </div>
            </div>

            <div
              {...makeEdProps('solution', 'priceValue1')}
              style={{
                padding: '11px 22px',
                borderRadius: '16px',
                background: 'rgba(255,255,255,0.16)',
                fontFamily: numberFontFamily,
                fontSize: `${Math.round((isWide ? 30 : 34) * priceScale)}px`,
                fontWeight: 900,
                color: isDarkHexColor(headerBg) ? '#FDE047' : headerOnText,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {sl.priceValue1}
            </div>
          </div>
        </div>

        {renderFooter('체험 및 즉시 상담 연결')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-C] 1F·2F 층별 동선 · 모바일 상담존 & 모니터 후면 안내 보드
     ═══════════════════════════════════════════════════════════════════ */
  const headPx = Math.round(
    Math.max(12, Math.round(calcHeadlineFontPx(sl.mainHeadline, isWide ? 44 : 52, 12) * titleScale * ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100)))
  );

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
      {/* 상단 고주목 동선 헤더 + 대형 방향 화살표 */}
      <header
        style={{
          background: headerBg,
          color: headerOnText,
          padding: isWide ? '22px 46px' : '30px 46px 26px',
          borderBottom: `5px solid ${theme.gold}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
          zIndex: 2,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            <HimartOfficialCiSvg white={isDarkHexColor(headerBg)} heightPx={26} />
            <span
              {...makeEdProps('store', 'branchName')}
              style={{
                fontSize: '20px',
                fontWeight: 900,
                paddingLeft: '12px',
                borderLeft: '1.5px solid rgba(255,255,255,0.35)',
              }}
            >
              {spec.store.branchName} 층별 · 코너 안내
            </span>
          </div>

          <div
            {...makeEdProps('solution', 'painQuestion')}
            style={{
              fontSize: '17px',
              fontWeight: 800,
              color: isDarkHexColor(headerBg) ? '#FDE047' : headerOnText,
              marginBottom: '6px',
              wordBreak: 'keep-all',
            }}
          >
            {sl.painQuestion}
          </div>

          <h1
            data-pop-role="headline"
            {...makeEdProps('solution', 'mainHeadline')}
            style={{
              fontFamily: headlineFontFamily,
              fontSize: `${headPx}px`,
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: '-0.04em',
              margin: 0,
              wordBreak: 'keep-all',
            }}
          >
            {sl.mainHeadline}
          </h1>
        </div>

        <DirectionArrowIcon dir={sl.arrowDir} color={theme.accent} />
      </header>

      {/* 중단: 층별 / 핵심 혜택 2대 존 대형 블록 */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          padding: isWide ? '20px 46px' : '28px 46px 24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isWide ? '16px' : '20px',
          zIndex: 2,
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: isWide ? '1fr 1fr' : '1fr',
            gap: '20px',
          }}
        >
          {/* ZONE 1 */}
          <div
            style={{
              background: surfaceBg,
              borderRadius: '26px',
              padding: isWide ? '24px 28px' : '28px 34px',
              border: `3px solid ${theme.accent}`,
              boxShadow: isDark
                ? '0 16px 36px rgba(0,0,0,0.38)'
                : '0 14px 32px rgba(15,23,42,0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            <span
              {...makeEdProps('solution', 'zone1Badge')}
              style={{
                alignSelf: 'flex-start',
                padding: '6px 16px',
                borderRadius: '99px',
                background: theme.accent,
                color: ensureReadableTextOnBg('#FFFFFF', theme.accent, 4.2),
                fontSize: '15px',
                fontWeight: 900,
              }}
            >
              {sl.zone1Badge}
            </span>
            <div
              {...makeEdProps('solution', 'zone1Title')}
              style={{
                fontFamily: headlineFontFamily,
                fontSize: isWide ? '28px' : '33px',
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.2,
                letterSpacing: '-0.03em',
                wordBreak: 'keep-all',
              }}
            >
              {sl.zone1Title}
            </div>
            <div
              {...makeEdProps('solution', 'zone1Desc')}
              style={{
                fontSize: isWide ? '16.5px' : '18.5px',
                fontWeight: 700,
                color: subColor,
                lineHeight: 1.4,
                wordBreak: 'keep-all',
              }}
            >
              • {sl.zone1Desc}
            </div>
          </div>

          {/* ZONE 2 */}
          <div
            style={{
              background: surfaceBg,
              borderRadius: '26px',
              padding: isWide ? '24px 28px' : '28px 34px',
              border: `2px solid ${theme.gold}`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            <span
              {...makeEdProps('solution', 'zone2Badge')}
              style={{
                alignSelf: 'flex-start',
                padding: '6px 16px',
                borderRadius: '99px',
                background: headerBg,
                color: headerOnText,
                fontSize: '15px',
                fontWeight: 900,
              }}
            >
              {sl.zone2Badge}
            </span>
            <div
              {...makeEdProps('solution', 'zone2Title')}
              style={{
                fontFamily: headlineFontFamily,
                fontSize: isWide ? '28px' : '33px',
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.2,
                letterSpacing: '-0.03em',
                wordBreak: 'keep-all',
              }}
            >
              {sl.zone2Title}
            </div>
            <div
              {...makeEdProps('solution', 'zone2Desc')}
              style={{
                fontSize: isWide ? '16.5px' : '18.5px',
                fontWeight: 700,
                color: subColor,
                lineHeight: 1.4,
                wordBreak: 'keep-all',
              }}
            >
              • {sl.zone2Desc}
            </div>
          </div>
        </div>

        <div
          {...makeEdProps('solution', 'actionCallout')}
          style={{
            background: isDark ? '#0F172A' : theme.surfaceTint,
            borderRadius: '20px',
            padding: '18px 26px',
            border: `1.5px solid ${theme.gold}`,
            fontSize: isWide ? '16.5px' : '18.5px',
            fontWeight: 900,
            color: inkColor,
            textAlign: 'center',
            wordBreak: 'keep-all',
            lineHeight: 1.35,
          }}
        >
          ★ {sl.actionCallout}
        </div>
      </div>

      {renderFooter('층별 매장 위치 · 상담 안내')}
    </article>
  );
};

export default StorePopArtboardSolution;
