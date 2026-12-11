import React from 'react';
import { CuttingBadgeItem } from './storePopIspConfig';
import { ensureReadableTextOnBg, isDarkHexColor } from './storePopPaletteAndTypo';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

export const StorePopArtboardCutting: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    isDark,
    titleColor,
    priceColor,
    headlineFontFamily,
    numberFontFamily,
    titleScale,
    priceScale,
    baseBoardStyle,
  } = ctx;

  const variant = spec.cuttingVariant || 'A';
  const ct = spec.cutting;
  const is4Up = ct.sheetGrid === '4up';
  const visibleBadges = is4Up ? ct.badges.slice(0, 4) : ct.badges.slice(0, 6);

  const cols = isWide ? (is4Up ? 2 : 3) : 2;
  const rows = isWide ? 2 : is4Up ? 2 : 3;

  const resolveRankFramePalette = (b: CuttingBadgeItem) => {
    if (b.rankNum === 1) {
      return {
        ring: '#D4A84B',
        glow: 'linear-gradient(135deg, #FDE047 0%, #CA8A04 100%)',
        tagText: '#111827',
        tagLabel: 'NO.1 BESTSELLER',
      };
    }
    if (b.rankNum === 2) {
      return {
        ring: '#94A3B8',
        glow: 'linear-gradient(135deg, #F1F5F9 0%, #64748B 100%)',
        tagText: '#0F172A',
        tagLabel: 'NO.2 POPULAR',
      };
    }
    if (b.rankNum === 3) {
      return {
        ring: '#C27849',
        glow: 'linear-gradient(135deg, #FED7AA 0%, #9A3412 100%)',
        tagText: '#FFFFFF',
        tagLabel: 'NO.3 RECOMMEND',
      };
    }
    return {
      ring: theme.accent,
      glow: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
      tagText: ensureReadableTextOnBg('#FFFFFF', theme.primary, 4.2),
      tagLabel: 'STORE PICK',
    };
  };

  const renderBadgeFace = (b: CuttingBadgeItem) => {
    const rk = resolveRankFramePalette(b);
    const badgeBg = theme.bg;
    const badgeDark = isDark;
    const mainTitlePx = Math.round((is4Up ? 42 : 36) * titleScale);

    /* ── 시안 5-A: 메탈릭 크라운 엠블럼 순위형 ── */
    if (variant === 'A') {
      return (
        <div
          style={{
            flex: 1,
            width: '100%',
            borderRadius: '26px',
            background: badgeBg,
            border: `4px solid ${rk.ring}`,
            boxShadow: '0 8px 20px rgba(15,23,42,0.12)',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* 상단 크라운 메탈 리본 */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 14px',
              borderRadius: '99px',
              background: rk.glow,
              color: rk.tagText,
              fontSize: '12px',
              fontWeight: 900,
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 20 13" style={{ width: '14px', height: '10px' }}>
              <path d="M1 12L3 3L7.5 7.5L10 1L12.5 7.5L17 3L19 12H1Z" fill="currentColor" />
            </svg>
            <span>{b.topKicker || `롯데하이마트 ${spec.store.branchName}`}</span>
          </div>

          <div style={{ margin: '4px 0' }}>
            <div
              style={{
                fontSize: '17px',
                fontWeight: 900,
                color: badgeDark ? '#CBD5E1' : '#475569',
                letterSpacing: '-0.02em',
              }}
            >
              {b.categoryLabel}
            </div>
            <div
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${mainTitlePx}px`,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.04em',
                color: b.rankNum === 1 && badgeDark ? '#FACC15' : priceColor,
                marginTop: '3px',
                wordBreak: 'keep-all',
              }}
            >
              {b.mainTitle}
            </div>
          </div>

          <div
            style={{
              width: '100%',
              padding: '6px 12px',
              borderRadius: '10px',
              background: badgeDark ? 'rgba(255,255,255,0.08)' : theme.surfaceTint,
              fontSize: '13.5px',
              fontWeight: 800,
              color: titleColor,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {b.subCopy}
          </div>
        </div>
      );
    }

    /* ── 시안 5-B: 시그니처 큐레이션 보증 실드 ── */
    if (variant === 'B') {
      return (
        <div
          style={{
            flex: 1,
            width: '100%',
            borderRadius: '999px 999px 32px 32px',
            background: theme.primary,
            color: ensureReadableTextOnBg('#FFFFFF', theme.primary, 4.5),
            border: `4px solid ${theme.gold}`,
            padding: '18px 18px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            textAlign: 'center',
            boxShadow: '0 8px 20px rgba(15,23,42,0.14)',
          }}
        >
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 900,
              letterSpacing: '0.08em',
              color: isDarkHexColor(theme.primary) ? '#FDE047' : '#FFFFFF',
              whiteSpace: 'nowrap',
            }}
          >
            ★ {b.topKicker} ★
          </div>

          <div>
            <div style={{ fontSize: '15.5px', fontWeight: 800, opacity: 0.9 }}>
              {b.categoryLabel}
            </div>
            <div
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${Math.round(mainTitlePx * 0.94)}px`,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: '-0.03em',
                marginTop: '4px',
                wordBreak: 'keep-all',
              }}
            >
              {b.mainTitle}
            </div>
          </div>

          <div
            style={{
              padding: '5px 14px',
              borderRadius: '99px',
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: '12.5px',
              fontWeight: 900,
              maxWidth: '100%',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {b.subCopy}
          </div>
        </div>
      );
    }

    /* ── 시안 5-C: 비대칭 모던 말풍선 특징 태그 (하단 리얼 말풍선 꼬리 벡터 포함) ── */
    if (variant === 'C') {
      const bubbleBorder = ensureReadableTextOnBg(theme.accent, '#FFFFFF', 2.8);
      return (
        <div
          style={{
            flex: 1,
            width: '100%',
            position: 'relative',
            paddingBottom: '14px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              flex: 1,
              width: '100%',
              borderRadius: '28px 28px 28px 8px',
              background: badgeBg,
              border: `3.5px solid ${bubbleBorder}`,
              padding: '15px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              textAlign: 'left',
              boxShadow: '0 8px 20px rgba(15,23,42,0.10)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 12px',
                  borderRadius: '99px',
                  background: bubbleBorder,
                  color: ensureReadableTextOnBg('#FFFFFF', bubbleBorder, 4.2),
                  fontSize: '12px',
                  fontWeight: 900,
                }}
              >
                <span>●</span>
                <span>{b.categoryLabel}</span>
              </span>
              <span style={{ fontSize: '11.5px', fontWeight: 800, color: badgeDark ? '#94A3B8' : '#64748B' }}>
                {spec.store.branchName} PICK
              </span>
            </div>

            <div
              style={{
                fontFamily: headlineFontFamily,
                fontSize: `${Math.round(mainTitlePx * 0.92)}px`,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: '-0.035em',
                color: titleColor,
                wordBreak: 'keep-all',
              }}
            >
              “{b.mainTitle}”
            </div>

            <div
              style={{
                width: '100%',
                padding: '5px 11px',
                borderRadius: '10px',
                background: badgeDark ? 'rgba(255,255,255,0.07)' : theme.surfaceTint,
                fontSize: '13px',
                fontWeight: 800,
                color: priceColor,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              ✓ {b.subCopy}
            </div>
          </div>

          {/* 좌하단 말풍선 포인터 꼬리 SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 32 18"
            style={{
              position: 'absolute',
              left: '24px',
              bottom: '0px',
              width: '28px',
              height: '16px',
              overflow: 'visible',
            }}
          >
            <path
              d="M 2 0 L 6 15 L 24 0 Z"
              fill={badgeBg}
              stroke={bubbleBorder}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <line x1="3" y1="0" x2="23" y2="0" stroke={badgeBg} strokeWidth="4.5" />
          </svg>
        </div>
      );
    }

    /* ── 시안 5-D: 치수 · 에너지효율 · 기능 테크 빅넘버 배지 ── */
    return (
      <div
        style={{
          flex: 1,
          width: '100%',
          borderRadius: '24px',
          background: badgeBg,
          border: `3.5px solid ${theme.primary}`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '0 8px 20px rgba(15,23,42,0.10)',
        }}
      >
        <div
          style={{
            background: theme.primary,
            color: ensureReadableTextOnBg('#FFFFFF', theme.primary, 4.5),
            padding: '7px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            fontWeight: 900,
          }}
        >
          <span>{b.categoryLabel}</span>
          <span>{spec.store.branchName}</span>
        </div>

        <div
          style={{
            flex: 1,
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              fontFamily: numberFontFamily,
              fontSize: `${Math.round((is4Up ? 44 : 38) * priceScale)}px`,
              fontWeight: 900,
              color: priceColor,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          >
            {b.metricBig || (b.rankNum > 0 ? `NO.${b.rankNum}` : 'BEST')}
          </div>
          <div style={{ textAlign: 'left', minWidth: 0 }}>
            <div
              style={{
                fontFamily: headlineFontFamily,
                fontSize: '18.5px',
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.15,
                wordBreak: 'keep-all',
              }}
            >
              {b.mainTitle}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                color: badgeDark ? '#CBD5E1' : '#475569',
                marginTop: '3px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {b.subCopy}
            </div>
          </div>
        </div>

        {/* 하단 엔지니어링 눈금자 바 */}
        <div
          style={{
            height: '8px',
            background: `repeating-linear-gradient(90deg, ${theme.gold}, ${theme.gold} 8px, ${theme.primary} 8px, ${theme.primary} 10px)`,
          }}
        />
      </div>
    );
  };

  return (
    <article
      className="store-pop-artboard"
      style={{
        ...baseBoardStyle,
        background: '#FFFFFF',
        color: '#0F172A',
        padding: isWide ? '22px 32px' : '26px 32px',
      }}
    >
      {/* 상단 멀티시트 인쇄·재단 가이드 헤더 (단어 중간 줄바꿈 완전 방지) */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '12px',
          marginBottom: '14px',
          borderBottom: '1.5px dashed #CBD5E1',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <HimartOfficialCiSvg white={false} heightPx={20} />
          <span style={{ fontSize: '14px', fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap' }}>
            {spec.store.branchName} · 엣지 컷팅 POP ({is4Up ? '4분할 대형' : '6분할 표준 130mm'})
          </span>
        </div>
        <span
          style={{
            fontSize: '12px',
            fontWeight: 800,
            color: '#64748B',
            whiteSpace: 'nowrap',
            wordBreak: 'keep-all',
            flexShrink: 0,
          }}
        >
          ✂ 점선을 따라 오려 아래 1/3만 테이프로 모서리 밖 입체 부착
        </span>
      </header>

      {/* 6분할 or 4분할 컷팅 그리드 */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          gap: isWide ? '18px' : '20px',
        }}
      >
        {visibleBadges.map((b) => (
          <div
            key={b.id}
            style={{
              position: 'relative',
              border: ct.showCutLine ? '1.8px dashed #94A3B8' : 'none',
              borderRadius: '30px',
              padding: ct.showCutLine ? '12px 12px 10px' : '4px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            {ct.showCutLine && (
              <span
                style={{
                  position: 'absolute',
                  top: '-9px',
                  left: '22px',
                  background: '#FFFFFF',
                  padding: '0 6px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  color: '#64748B',
                }}
              >
                ✂ 오릴 선
              </span>
            )}

            {renderBadgeFace(b)}

            {/* 본사 ISP 가이드 준수용: 하단 1/3 모서리 입체 돌출 부착 가이드 탭 */}
            {ct.showFoldGuide && (
              <div
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: '#F8FAFC',
                  border: '1px dashed #CBD5E1',
                  textAlign: 'center',
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#475569',
                  whiteSpace: 'nowrap',
                }}
              >
                ▲ 뒷면 테이프 부착면 (상품 모서리 밖 2/3 돌출 연출)
              </div>
            )}
          </div>
        ))}
      </div>
    </article>
  );
};

export default StorePopArtboardCutting;
