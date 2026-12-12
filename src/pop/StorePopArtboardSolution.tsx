import React from 'react';
import { SolutionDiagramKind, WayfindingArrowDir } from './storePopIspConfig';
import { ensureReadableTextOnBg, isDarkHexColor, isMeaningfulPopValue } from './storePopPaletteAndTypo';
import { calcHeadlineFontPx } from './storePopStudioConfig';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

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
        <rect
          x="8"
          y="8"
          width="132"
          height="108"
          rx="14"
          fill={dark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'}
        />
        <rect x="20" y="16" width="22" height="92" rx="4" fill={wallFill} />
        <line x1="20" y1="46" x2="42" y2="46" stroke={dark ? '#1E293B' : '#94A3B8'} strokeWidth="1.2" />
        <line x1="20" y1="78" x2="42" y2="78" stroke={dark ? '#1E293B' : '#94A3B8'} strokeWidth="1.2" />

        {isBefore ? (
          <>
            <circle cx="42" cy="36" r="5.5" fill={danger} />
            <circle cx="42" cy="88" r="5.5" fill={danger} />
            <path d="M 33 29 L 51 43 M 51 29 L 33 43" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M 42 36 L 54 24 M 42 88 L 53 98" stroke={danger} strokeWidth="1.8" strokeDasharray="2 2" />
            <rect x="52" y="34" width="18" height="56" rx="2" fill="#94A3B8" />
            <rect x="74" y="20" width="14" height="84" rx="3" fill="#475569" />
            <text x="112" y="66" textAnchor="middle" fill={danger} fontSize="12" fontWeight="900">
              8cm 들뜸
            </text>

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
            <rect x="34" y="44" width="12" height="36" rx="2" fill={ok} />
            <rect x="46" y="22" width="10" height="80" rx="3" fill={ok} />
            <rect x="58" y="18" width="11" height="88" rx="3" fill={dark ? '#F8FAFC' : '#0F172A'} />
            <text x="104" y="60" textAnchor="middle" fill={ok} fontSize="12.5" fontWeight="900">
              초밀착!
            </text>
            <text x="104" y="76" textAnchor="middle" fill={sub} fontSize="11" fontWeight="800">
              타공 0개
            </text>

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

  return (
    <svg aria-hidden="true" viewBox="0 0 340 124" style={{ width: '100%', height: '116px' }}>
      <rect
        x="8"
        y="8"
        width="138"
        height="108"
        rx="14"
        fill={dark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'}
      />
      <rect x="16" y="16" width="16" height="92" rx="3" fill={wallFill} />

      {isBefore ? (
        <>
          <rect x="32" y="34" width="42" height="10" rx="3" fill={danger} />
          <rect x="64" y="42" width="10" height="15" rx="2.5" fill={danger} />
          <line x1="34" y1="68" x2="76" y2="68" stroke={danger} strokeWidth="2" />
          <text x="55" y="83" textAnchor="middle" fill={danger} fontSize="10.5" fontWeight="900">
            15cm 간섭
          </text>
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
          <rect x="32" y="32" width="12" height="24" rx="3" fill={ok} />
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
          <line x1="115" y1="63" x2="138" y2="63" stroke={ok} strokeWidth="2.2" strokeDasharray="3 2" />
          <text x="126" y="53" textAnchor="middle" fill={ok} fontSize="10.5" fontWeight="900">
            +10cm
          </text>
          <text x="126" y="78" textAnchor="middle" fill={ok} fontSize="9.5" fontWeight="800">
            여유!
          </text>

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

const LiveExperienceCenterpiece: React.FC<{
  accent: string;
  primary: string;
  gold: string;
  dark: boolean;
  isWide: boolean;
  isAudioMode: boolean;
  checks: string[];
}> = ({ accent, primary, gold, dark, isWide, isAudioMode, checks }) => {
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
        gridTemplateColumns: checks.length > 0 ? '190px 1fr' : '1fr',
        alignItems: 'center',
        justifyItems: checks.length > 0 ? 'stretch' : 'center',
        gap: '24px',
        boxShadow: dark
          ? '0 14px 32px rgba(0,0,0,0.34)'
          : '0 12px 28px rgba(15,23,42,0.06)',
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 190 136" style={{ width: '190px', height: isWide ? '112px' : '132px' }}>
        {isAudioMode ? (
          <>
            <rect x="22" y="34" width="64" height="72" rx="12" fill={dark ? '#1E293B' : '#0F172A'} stroke={gold} strokeWidth="3" />
            <path d="M 36 46 Q 62 70 36 94" fill="none" stroke={gold} strokeWidth="2.5" />
            <path d="M 102 52 Q 118 70 102 88" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 118 40 Q 142 70 118 100" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
            <path d="M 134 26 Q 166 70 134 114" fill="none" stroke={hiCol} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
            <circle cx="54" cy="70" r="6" fill="#10B981" />
          </>
        ) : (
          <>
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
            <circle cx="73" cy="59" r="11" fill={hiCol} fillOpacity="0.28" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="73" cy="59" r="20" fill="none" stroke={gold} strokeWidth="1.8" strokeDasharray="3 3" />
            <path d="M 138 44 Q 158 24 136 12" fill="none" stroke={hiCol} strokeWidth="3" strokeLinecap="round" />
            <polygon points="136,7 130,16 141,17" fill={hiCol} />
            <text x="164" y="66" textAnchor="middle" fill={hiCol} fontSize="11.5" fontWeight="900">
              90° 회전
            </text>
          </>
        )}
      </svg>

      {checks.length > 0 && (
        <div data-pop-sector="body" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {checks.map((pill, idx) => (
            <span
              key={idx}
              style={{
                padding: '7px 15px',
                borderRadius: '99px',
                background: idx === 0 ? primary : dark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                color:
                  idx === 0
                    ? ensureReadableTextOnBg('#FFFFFF', primary, 4.2)
                    : dark
                    ? '#E2E8F0'
                    : '#1E293B',
                border: idx === 0 ? 'none' : `1px solid ${strokeCol}`,
                fontSize: '14px',
                fontWeight: 800,
              }}
            >
              ✓ {pill}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const DirectionArrowIcon: React.FC<{ dir: WayfindingArrowDir; color: string }> = ({
  dir,
  color,
}) => {
  const rot =
    dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;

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
    thumbnailMode,
    makeEdProps,
    renderMasthead,
    renderFooter,
  } = ctx;

  const variant = spec.solutionVariant || 'A';
  const sl = spec.solution;
  const headerBg = theme.primary;
  const headerOnText = ensureReadableTextOnBg('#FFFFFF', headerBg, 4.5);
  const headSectorScale = ((spec.sectorStyles?.headline?.sizePct ?? 100) / 100) * titleScale;
  const priceSectorScale = ((spec.sectorStyles?.finalPrice?.sizePct ?? 100) / 100) * priceScale;

  const checks = String(sl.trustChecklist || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-D (NEW)] 매니저 1분 핵심 Q&A 체크카드 (3문 3답 말풍선 보드)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'D') {
    const headPx = Math.max(
      14,
      Math.round(calcHeadlineFontPx(sl.mainHeadline || '핵심 Q&A', isWide ? 42 : 50, 12) * headSectorScale)
    );

    const rawFaqPairs = [
      { qKey: 'faq1Q', aKey: 'faq1A', q: sl.faq1Q, a: sl.faq1A },
      { qKey: 'faq2Q', aKey: 'faq2A', q: sl.faq2Q, a: sl.faq2A },
      { qKey: 'faq3Q', aKey: 'faq3A', q: sl.faq3Q, a: sl.faq3A },
    ];
    const activeFaqs = rawFaqPairs.filter(
      (item) => isMeaningfulPopValue(item.q) || isMeaningfulPopValue(item.a)
    );
    const displayFaqs =
      activeFaqs.length > 0
        ? activeFaqs
        : thumbnailMode
        ? [
            { qKey: 'faq1Q', aKey: 'faq1A', q: '설치 공간이 좁아도 당일 시공이 가능한가요?', a: '전문 기사님이 사전 점검 후 공간 맞춤 밀착 시공을 진행합니다.' },
            { qKey: 'faq2Q', aKey: 'faq2A', q: '가전 구독은 몇 개월 약정이 가능한가요?', a: '하이마트 공식 36개월 · 60개월 중 선택 가능하며 무상 A/S가 포함됩니다.' },
            { qKey: 'faq3Q', aKey: 'faq3A', q: '기존에 쓰던 폐가전 수거 비용도 드나요?', a: '신규 배송 설치 시 기존 동일 품목 폐가전을 무상 수거해 드립니다.' },
          ]
        : [];

    const hasBottomBar =
      isMeaningfulPopValue(sl.priceLabel1) ||
      isMeaningfulPopValue(sl.priceValue1) ||
      isMeaningfulPopValue(sl.actionCallout);

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('', { darkBg: isDark })}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: isWide ? '14px 46px 14px' : '22px 46px 20px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: isWide ? '12px' : '16px',
            zIndex: 2,
          }}
        >
          <div>
            {isMeaningfulPopValue(sl.painQuestion) && (
              <div
                {...makeEdProps('solution', 'painQuestion')}
                style={{
                  display: 'inline-block',
                  padding: '6px 16px',
                  borderRadius: '99px',
                  background: theme.accent,
                  color: ensureReadableTextOnBg('#FFFFFF', theme.accent, 4.2),
                  fontSize: '14.5px',
                  fontWeight: 900,
                  marginBottom: '10px',
                }}
              >
                💬 {sl.painQuestion}
              </div>
            )}

            {(isMeaningfulPopValue(sl.mainHeadline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
                {...makeEdProps('solution', 'mainHeadline')}
                style={{
                  fontFamily: headlineFontFamily,
                  fontSize: `${headPx}px`,
                  fontWeight: 900,
                  lineHeight: 1.1,
                  letterSpacing: '-0.038em',
                  color: titleColor,
                  margin: 0,
                  wordBreak: 'keep-all',
                }}
              >
                {sl.mainHeadline || (thumbnailMode ? '구매 전 가장 많이 묻는 핵심 Q&A' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(sl.subLead) && (
              <p
                {...makeEdProps('solution', 'subLead')}
                style={{
                  fontSize: isWide ? '15.5px' : '17px',
                  fontWeight: 700,
                  color: subColor,
                  margin: '6px 0 0',
                  lineHeight: 1.38,
                  wordBreak: 'keep-all',
                }}
              >
                {sl.subLead}
              </p>
            )}
          </div>

          {displayFaqs.length > 0 && (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: isWide && displayFaqs.length >= 3 ? 'repeat(3, 1fr)' : '1fr',
                gap: '14px',
                alignItems: 'stretch',
              }}
            >
              {displayFaqs.map((fq, idx) => (
                <div
                  key={fq.qKey}
                  style={{
                    background: surfaceBg,
                    borderRadius: '22px',
                    border: idx === 0 ? `2.5px solid ${theme.accent}` : `1.8px solid ${lineColor}`,
                    padding: isWide ? '18px 18px' : '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: isDark
                      ? '0 12px 28px rgba(0,0,0,0.32)'
                      : '0 10px 24px rgba(15,23,42,0.06)',
                  }}
                >
                  {isMeaningfulPopValue(fq.q) && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '8px',
                          background: idx === 0 ? theme.accent : headerBg,
                          color: '#FFFFFF',
                          fontFamily: numberFontFamily,
                          fontSize: '13.5px',
                          fontWeight: 900,
                          flexShrink: 0,
                        }}
                      >
                        Q{idx + 1}
                      </span>
                      <div
                        {...makeEdProps('solution', fq.qKey)}
                        style={{
                          fontSize: isWide ? '16.5px' : '18.5px',
                          fontWeight: 900,
                          color: inkColor,
                          lineHeight: 1.28,
                          wordBreak: 'keep-all',
                        }}
                      >
                        {fq.q}
                      </div>
                    </div>
                  )}

                  {isMeaningfulPopValue(fq.a) && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: '14px',
                        background: isDark ? 'rgba(255,255,255,0.06)' : theme.surfaceTint,
                        borderLeft: `4px solid ${theme.gold}`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                      }}
                    >
                      <b style={{ color: priceColor, fontSize: '15px', fontWeight: 900, flexShrink: 0 }}>A.</b>
                      <div
                        {...makeEdProps('solution', fq.aKey)}
                        style={{
                          fontSize: isWide ? '14px' : '15.5px',
                          fontWeight: 700,
                          color: inkColor,
                          lineHeight: 1.38,
                          wordBreak: 'keep-all',
                        }}
                      >
                        {fq.a}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {hasBottomBar && (
            <div
              style={{
                background: headerBg,
                color: headerOnText,
                borderRadius: '22px',
                padding: isWide ? '15px 26px' : '18px 28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div style={{ minWidth: 0 }}>
                {isMeaningfulPopValue(sl.priceLabel1) && (
                  <div {...makeEdProps('solution', 'priceLabel1')} style={{ fontSize: '13.5px', fontWeight: 800, opacity: 0.88 }}>
                    {sl.priceLabel1}
                  </div>
                )}
                {isMeaningfulPopValue(sl.actionCallout) && (
                  <div
                    {...makeEdProps('solution', 'actionCallout')}
                    style={{ fontSize: isWide ? '15px' : '16.5px', fontWeight: 900, marginTop: '3px', wordBreak: 'keep-all' }}
                  >
                    ✓ {sl.actionCallout}
                  </div>
                )}
              </div>

              {isMeaningfulPopValue(sl.priceValue1) && (
                <div
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('solution', 'priceValue1')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '14px',
                    background: 'rgba(255,255,255,0.16)',
                    fontFamily: numberFontFamily,
                    fontSize: `${Math.max(14, Math.round((isWide ? 24 : 28) * priceSectorScale))}px`,
                    fontWeight: 900,
                    color: isDarkHexColor(headerBg) ? '#FDE047' : headerOnText,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {sl.priceValue1}
                </div>
              )}
            </div>
          )}
        </div>

        {renderFooter('')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-A] 설치 고민 해결 솔루션 보드 (슬림수전 · 무타공 직공TV)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'A') {
    const headPx = Math.max(
      12,
      Math.round(calcHeadlineFontPx(sl.mainHeadline || '설치 솔루션', isWide ? 42 : 48, 12) * headSectorScale)
    );
    const hasPrice1 = isMeaningfulPopValue(sl.priceLabel1) || isMeaningfulPopValue(sl.priceValue1);
    const hasPrice2 = isMeaningfulPopValue(sl.priceLabel2) || isMeaningfulPopValue(sl.priceValue2);
    const showVault = hasPrice1 || hasPrice2 || checks.length > 0;

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('', { darkBg: isDark })}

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
          <div>
            {isMeaningfulPopValue(sl.painQuestion) && (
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
            )}

            {(isMeaningfulPopValue(sl.mainHeadline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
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
                {sl.mainHeadline || (thumbnailMode ? '설치 고민 해결 전문 시공 솔루션' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(sl.subLead) && (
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
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              position: 'relative',
            }}
          >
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
                {isMeaningfulPopValue(sl.beforeTitle) && (
                  <span
                    {...makeEdProps('solution', 'beforeTitle')}
                    style={{ fontSize: '16.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}
                  >
                    {sl.beforeTitle}
                  </span>
                )}
              </div>

              <EngineeringCompareSvg
                kind={sl.diagramKind}
                isBefore
                accent={theme.accent}
                dark={isDark}
              />

              {isMeaningfulPopValue(sl.beforeDesc) && (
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
              )}
            </div>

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
                {isMeaningfulPopValue(sl.afterTitle) && (
                  <span
                    {...makeEdProps('solution', 'afterTitle')}
                    style={{ fontSize: '16.5px', fontWeight: 900, color: inkColor, wordBreak: 'keep-all' }}
                  >
                    {sl.afterTitle}
                  </span>
                )}
              </div>

              <EngineeringCompareSvg
                kind={sl.diagramKind}
                isBefore={false}
                accent={theme.accent}
                dark={isDark}
              />

              {isMeaningfulPopValue(sl.afterDesc) && (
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
              )}
            </div>
          </div>

          {showVault && (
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
              {(hasPrice1 || hasPrice2) && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: hasPrice1 && hasPrice2 ? '1.22fr 0.78fr' : '1fr',
                    gap: '20px',
                    alignItems: 'center',
                  }}
                >
                  {hasPrice1 && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      {isMeaningfulPopValue(sl.priceLabel1) ? (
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
                      ) : (
                        <span />
                      )}
                      {isMeaningfulPopValue(sl.priceValue1) && (
                        <span
                          data-pop-role="hero-price"
                          data-pop-sized="1"
                          {...makeEdProps('solution', 'priceValue1')}
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: `${Math.max(14, Math.round((isWide ? 42 : 46) * priceSectorScale))}px`,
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
                      )}
                    </div>
                  )}

                  {hasPrice2 && (
                    <div
                      style={{
                        paddingLeft: hasPrice1 ? '18px' : 0,
                        borderLeft: hasPrice1 ? `1.5px solid ${lineColor}` : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      {isMeaningfulPopValue(sl.priceLabel2) ? (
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
                      ) : (
                        <span />
                      )}
                      {isMeaningfulPopValue(sl.priceValue2) && (
                        <span
                          data-pop-sized="1"
                          {...makeEdProps('solution', 'priceValue2')}
                          style={{
                            fontFamily: numberFontFamily,
                            fontSize: `${Math.max(14, Math.round((isWide ? 26 : 30) * priceSectorScale))}px`,
                            fontWeight: 900,
                            color: inkColor,
                            fontVariantNumeric: 'tabular-nums',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {sl.priceValue2}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {checks.length > 0 && (
                <div
                  data-pop-sector="body"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    paddingTop: hasPrice1 || hasPrice2 ? '12px' : 0,
                    borderTop: hasPrice1 || hasPrice2 ? `1px dashed ${lineColor}` : 'none',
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
          )}

          {isMeaningfulPopValue(sl.actionCallout) && (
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
          )}
        </div>

        {renderFooter('')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-B] LIVE 상시 작동 체험존 액션 카드 (스탠바이미 · 미라이 스피커 · 타건샵)
     ═══════════════════════════════════════════════════════════════════ */
  if (variant === 'B') {
    const headPx = Math.max(
      12,
      Math.round(calcHeadlineFontPx(sl.mainHeadline || 'LIVE 체험존', isWide ? 48 : 58, 12) * headSectorScale)
    );
    const isAudioMode =
      /스피커|미라이|사운드|음성|볼륨|오디오/i.test(
        `${sl.mainHeadline} ${sl.painQuestion} ${sl.subLead}`
      );
    const resolvedLiveBadge =
      sl.liveStatusBadge !== undefined
        ? sl.liveStatusBadge
        : thumbnailMode
        ? 'LIVE ON · 지금 바로 체험 가능'
        : '';
    const displaySteps =
      checks.length > 0
        ? checks
        : thumbnailMode
        ? ['자유롭게 직접 터치·조작', '성능·음질·화질 실물 체감', '맞춤 구독·할인가 즉시 설계']
        : [];
    const hasBottomBar =
      isMeaningfulPopValue(sl.priceLabel1) ||
      isMeaningfulPopValue(sl.actionCallout) ||
      isMeaningfulPopValue(sl.priceValue1);

    return (
      <article className="store-pop-artboard" style={baseBoardStyle}>
        {renderMasthead('', { darkBg: isDark })}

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
          <div>
            {isMeaningfulPopValue(resolvedLiveBadge) && (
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
                <span {...makeEdProps('solution', 'liveStatusBadge')}>{resolvedLiveBadge}</span>
              </div>
            )}

            {isMeaningfulPopValue(sl.painQuestion) && (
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
            )}

            {(isMeaningfulPopValue(sl.mainHeadline) || thumbnailMode) && (
              <h1
                data-pop-role="headline"
                data-pop-sized="1"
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
                {sl.mainHeadline || (thumbnailMode ? '직접 작동해 보고 경험하세요!' : '')}
              </h1>
            )}

            {isMeaningfulPopValue(sl.subLead) && (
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
            )}
          </div>

          <LiveExperienceCenterpiece
            accent={theme.accent}
            primary={headerBg}
            gold={theme.gold}
            dark={isDark}
            isWide={isWide}
            isAudioMode={isAudioMode}
            checks={displaySteps}
          />

          {displaySteps.length > 0 && (
            <div
              data-pop-sector="body"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${displaySteps.length}, 1fr)`,
                gap: '16px',
              }}
            >
              {displaySteps.map((stepTxt, idx) => (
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
          )}

          {hasBottomBar && (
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
                {isMeaningfulPopValue(sl.priceLabel1) && (
                  <div
                    {...makeEdProps('solution', 'priceLabel1')}
                    style={{ fontSize: '14.5px', fontWeight: 800, opacity: 0.9 }}
                  >
                    {sl.priceLabel1}
                  </div>
                )}
                {isMeaningfulPopValue(sl.actionCallout) && (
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
                )}
              </div>

              {isMeaningfulPopValue(sl.priceValue1) && (
                <div
                  data-pop-role="hero-price"
                  data-pop-sized="1"
                  {...makeEdProps('solution', 'priceValue1')}
                  style={{
                    padding: '11px 22px',
                    borderRadius: '16px',
                    background: 'rgba(255,255,255,0.16)',
                    fontFamily: numberFontFamily,
                    fontSize: `${Math.max(14, Math.round((isWide ? 30 : 34) * priceSectorScale))}px`,
                    fontWeight: 900,
                    color: isDarkHexColor(headerBg) ? '#FDE047' : headerOnText,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {sl.priceValue1}
                </div>
              )}
            </div>
          )}
        </div>

        {renderFooter('')}
      </article>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════
     [시안 6-C] 1F·2F 층별 동선 · 모바일 상담존 & 모니터 후면 안내 보드
     ═══════════════════════════════════════════════════════════════════ */
  const headPx = Math.max(
    12,
    Math.round(calcHeadlineFontPx(sl.mainHeadline || '층별 안내', isWide ? 44 : 52, 12) * headSectorScale)
  );
  const hasZone1 =
    isMeaningfulPopValue(sl.zone1Badge) ||
    isMeaningfulPopValue(sl.zone1Title) ||
    isMeaningfulPopValue(sl.zone1Desc);
  const hasZone2 =
    isMeaningfulPopValue(sl.zone2Badge) ||
    isMeaningfulPopValue(sl.zone2Title) ||
    isMeaningfulPopValue(sl.zone2Desc);

  return (
    <article className="store-pop-artboard" style={baseBoardStyle}>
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
            {isMeaningfulPopValue(spec.store.branchName) && (
              <span
                {...makeEdProps('store', 'branchName')}
                style={{
                  fontSize: '20px',
                  fontWeight: 900,
                  paddingLeft: '12px',
                  borderLeft: '1.5px solid rgba(255,255,255,0.35)',
                }}
              >
                {spec.store.branchName}
              </span>
            )}
          </div>

          {isMeaningfulPopValue(sl.painQuestion) && (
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
          )}

          {(isMeaningfulPopValue(sl.mainHeadline) || thumbnailMode) && (
            <h1
              data-pop-role="headline"
              data-pop-sized="1"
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
              {sl.mainHeadline || (thumbnailMode ? '층별 매장 위치 및 전문 코너 안내' : '')}
            </h1>
          )}
        </div>

        <DirectionArrowIcon dir={sl.arrowDir} color={theme.accent} />
      </header>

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
        {(hasZone1 || hasZone2) && (
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: isWide && hasZone1 && hasZone2 ? '1fr 1fr' : '1fr',
              gap: '20px',
            }}
          >
            {hasZone1 && (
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
                {isMeaningfulPopValue(sl.zone1Badge) && (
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
                )}
                {isMeaningfulPopValue(sl.zone1Title) && (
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
                )}
                {isMeaningfulPopValue(sl.zone1Desc) && (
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
                )}
              </div>
            )}

            {hasZone2 && (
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
                {isMeaningfulPopValue(sl.zone2Badge) && (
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
                )}
                {isMeaningfulPopValue(sl.zone2Title) && (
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
                )}
                {isMeaningfulPopValue(sl.zone2Desc) && (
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
                )}
              </div>
            )}
          </div>
        )}

        {isMeaningfulPopValue(sl.actionCallout) && (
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
        )}
      </div>

      {renderFooter('')}
    </article>
  );
};

export default StorePopArtboardSolution;
