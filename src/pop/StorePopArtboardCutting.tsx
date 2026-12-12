import React from 'react';
import { CuttingBadgeItem, CuttingPopStyleCode } from './storePopIspConfig';
import {
  ensureReadableTextOnBg,
  getPopFontMetaById,
  isDarkHexColor,
  isMeaningfulPopValue,
  mixHexColors,
} from './storePopPaletteAndTypo';
import { ArtboardSharedCtx, HimartOfficialCiSvg } from './StorePopVectorParts';

type ContourPass = 'cutline' | 'sticker_margin' | 'extrude_3d' | 'keyline' | 'foreground';

function splitHeroLines(raw: string): [string, string] {
  const s = String(raw || '').trim();
  if (!s) return ['판매 1위', ''];
  if (s.includes('\n')) {
    const parts = s.split('\n').map((x) => x.trim()).filter(Boolean);
    return [parts[0] || s, parts.slice(1).join(' ')];
  }
  // 7자 이상이고 공백이 있으면 자연스럽게 2줄 팝아트 스택으로 분할
  if (s.length >= 7 && s.includes(' ')) {
    const words = s.split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  if (s.length >= 8) {
    const mid = Math.ceil(s.length / 2);
    return [s.slice(0, mid), s.slice(mid)];
  }
  return [s, ''];
}

export const StorePopArtboardCutting: React.FC<{ ctx: ArtboardSharedCtx }> = ({ ctx }) => {
  const {
    spec,
    theme,
    isWide,
    surfaceBg,
    titleColor,
    priceColor,
    headlineFontFamily,
    titleScale,
    secStyle,
    baseBoardStyle,
  } = ctx;

  const sheetVariant = ((spec.cuttingVariant as CuttingPopStyleCode) || 'A') as CuttingPopStyleCode;
  const ct = spec.cutting;

  const is4Up =
    spec.fmt === 'CUTTING_A4_4UP' ||
    spec.fmt === 'CUTTING_A3_4UP' ||
    (spec.fmt !== 'CUTTING_A4_6UP' &&
      spec.fmt !== 'CUTTING_A3_6UP' &&
      ct.sheetGrid === '4up');

  const slotCount = is4Up ? 4 : 6;
  const rawBadges =
    ct.fillMode === 'duplicate_first'
      ? Array.from({ length: slotCount }, (_, idx) => ({
          ...ct.badges[0],
          id: `dup_${idx}`,
        }))
      : ct.badges.slice(0, slotCount);

  const cols = isWide ? (is4Up ? 2 : 3) : 2;
  const rows = isWide ? 2 : is4Up ? 2 : 3;

  const cc = spec.colorConfig;
  const manual = cc?.manualSlots || {};

  // 기본 폰트는 팝아트/커팅에서 가장 예쁜 현재 선택 서체 (기본 모던이면 카페24 써라운드 우선 매칭 가능)
  const sectorHeadlineFont = spec.sectorStyles?.headline?.fontId
    ? getPopFontMetaById(spec.sectorStyles.headline.fontId).cssFamily
    : spec.typoConfig?.fontId && spec.typoConfig.fontId !== 'pretendard'
    ? headlineFontFamily
    : "'Cafe24Ssurround', 'GmarketSans', 'Pretendard Variable', sans-serif";

  const sectorSizeRatio = (spec.sectorStyles?.headline?.sizePct || 100) / 100;
  const sectorWeight = spec.sectorStyles?.headline?.weight || spec.typoConfig?.headlineWeight || 900;
  const sectorHeadlineColor = spec.sectorStyles?.headline?.color || '';

  const renderDieCutStickerSvg = (b: CuttingBadgeItem, cellIdx: number) => {
    const styleCode: CuttingPopStyleCode =
      ct.fillMode === 'duplicate_first'
        ? sheetVariant
        : b.styleOverride || sheetVariant || 'A';

    // 사용자 AI/수동 컬러와 100% 연동되면서 1·2·3위 순위 메탈 구분도 살아나는 컬러 팔레트
    const stickerMarginCol = manual.cardColor ? surfaceBg : '#FFFFFF';
    const keylineCol = manual.headerColor
      ? theme.primary
      : isDarkHexColor(theme.primary)
      ? theme.primary
      : mixHexColors(theme.primary, '#0F172A', 0.45);
    const extrudeCol = mixHexColors(keylineCol, '#000000', 0.38);

    const rankOrnamentCol =
      manual.accentColor
        ? theme.gold
        : b.rankNum === 1
        ? '#FACC15'
        : b.rankNum === 2
        ? '#93C5FD'
        : b.rankNum === 3
        ? '#FDBA74'
        : theme.gold;

    const mainFillStart =
      sectorHeadlineColor ||
      (manual.priceColor
        ? priceColor
        : b.rankNum === 1
        ? priceColor
        : b.rankNum === 2
        ? isDarkHexColor(keylineCol)
          ? '#38BDF8'
          : '#2563EB'
        : b.rankNum === 3
        ? isDarkHexColor(keylineCol)
          ? '#FB923C'
          : '#EA580C'
        : priceColor);

    const mainFillEnd = mixHexColors(mainFillStart, rankOrnamentCol, 0.28);
    const subBannerBg = manual.bgColor && cc?.mood !== 'objet' ? theme.bg : keylineCol;
    const subBannerFg = ensureReadableTextOnBg(
      manual.titleColor ? titleColor : '#FFFFFF',
      subBannerBg,
      4.2
    );

    const [line1, line2] = splitHeroLines(b.mainTitle || '판매 1위');
    const maxLen = Math.max(line1.length, line2.length, 3);
    const baseHeroPx = line2
      ? maxLen <= 4
        ? 68
        : maxLen <= 6
        ? 56
        : 46
      : maxLen <= 4
      ? 84
      : maxLen <= 5
      ? 72
      : maxLen <= 6
      ? 60
      : 50;

    const heroPx = Math.max(24, Math.round(baseHeroPx * titleScale * sectorSizeRatio));
    // 글자 길이에 따라 리본·광선·장식 가로폭 자체가 함께 늘어나고 줄어듦!
    const textSpanHalf = Math.min(188, Math.max(96, Math.round((maxLen * heroPx * 0.84) / 2)));
    const tilt = b.tiltDeg != null ? b.tiltDeg : styleCode === 'C' ? -2 : -5;
    const gradId = `cut_grad_${cellIdx}_${styleCode}`;
    const crownGradId = `crown_grad_${cellIdx}_${styleCode}`;
    const shadowFilterId = `cut_shadow_${cellIdx}`;

    const hasKicker = isMeaningfulPopValue(b.topKicker);
    const hasCategory = isMeaningfulPopValue(b.categoryLabel);
    const hasSub = isMeaningfulPopValue(b.subCopy);

    const heroCenterY = line2 ? 194 : 198;
    const line1Y = line2 ? heroCenterY - Math.round(heroPx * 0.46) : heroCenterY + Math.round(heroPx * 0.3);
    const line2Y = heroCenterY + Math.round(heroPx * 0.64);
    const topAnchorY = line2 ? line1Y - Math.round(heroPx * 0.98) - 8 : line1Y - Math.round(heroPx * 0.92);
    const bottomAnchorY = (line2 ? line2Y : line1Y) + 32;

    const strokeForPass = (pass: ContourPass, fgStrokeWidth = 13) => {
      if (pass === 'cutline') {
        return {
          fill: 'none',
          stroke: '#64748B',
          strokeWidth: 46,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
          strokeDasharray: '10 8',
        };
      }
      if (pass === 'sticker_margin') {
        return {
          fill: stickerMarginCol,
          stroke: stickerMarginCol,
          strokeWidth: 40,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'extrude_3d') {
        return {
          fill: extrudeCol,
          stroke: extrudeCol,
          strokeWidth: 20,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      if (pass === 'keyline') {
        return {
          fill: keylineCol,
          stroke: keylineCol,
          strokeWidth: 18,
          strokeLinejoin: 'round' as const,
          strokeLinecap: 'round' as const,
        };
      }
      return {
        paintOrder: 'stroke fill' as const,
        stroke: keylineCol,
        strokeWidth: fgStrokeWidth,
        strokeLinejoin: 'round' as const,
        strokeLinecap: 'round' as const,
      };
    };

    const renderOrnaments = (pass: ContourPass) => {
      const sp = strokeForPass(pass, 7);
      const isFg = pass === 'foreground';

      /* 스타일 A: 기울어진 3D 로얄 왕관 + 액션 광선 3개 + 스파클 별 */
      if (styleCode === 'A') {
        const cx = Math.min(340, 230 + textSpanHalf * 0.52);
        const cy = topAnchorY - (hasCategory ? 20 : 4);
        return (
          <g>
            {/* 좌상단 액션 강조 광선 3줄 */}
            <path
              d={`M ${230 - textSpanHalf * 0.72} ${topAnchorY + 8} L ${230 - textSpanHalf * 0.92} ${topAnchorY - 22}
                  M ${230 - textSpanHalf * 0.54} ${topAnchorY - 4} L ${230 - textSpanHalf * 0.66} ${topAnchorY - 38}
                  M ${230 - textSpanHalf * 0.84} ${topAnchorY + 26} L ${230 - textSpanHalf * 1.06} ${topAnchorY + 8}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 8 : sp.strokeWidth}
            />
            {/* 우상단 비스듬히 얹힌 입체 크라운 */}
            <g transform={`translate(${cx}, ${cy}) rotate(12)`}>
              <path
                d="M -42 18 L -50 -22 L -20 -4 L 0 -34 L 20 -4 L 50 -22 L 42 18 Z"
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
              <circle cx="-50" cy="-25" r="6" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <circle cx="0" cy="-38" r="7.5" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
              <circle cx="50" cy="-25" r="6" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
            </g>
            {/* 좌우 팝아트 4각 스파클 */}
            <path
              d={`M ${230 + textSpanHalf + 14} ${heroCenterY - 12} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
            <path
              d={`M ${230 - textSpanHalf - 24} ${heroCenterY + 18} l 5 -13 l 5 13 l 13 5 l -13 5 l -5 13 l -5 -13 l -13 -5 Z`}
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 F: 실사 제품 미니 누끼 메달리온 + 3D 팝아트 타이포 완전 일체형 다이컷 컨투어 */
      if (styleCode === 'F') {
        const medX = Math.max(76, 230 - textSpanHalf - 16);
        const medY = heroCenterY - 14;
        const crownX = Math.min(348, 230 + textSpanHalf * 0.56);
        const crownY = topAnchorY - (hasCategory ? 18 : 4);
        return (
          <g>
            {/* 좌측 타이포와 하나로 용접된 원형 제품 메달리온 (가위 오릴선·흰 스티커 테두리가 일체형으로 감쌈!) */}
            <circle
              cx={medX}
              cy={medY}
              r="44"
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
              stroke={isFg ? keylineCol : sp.stroke}
              strokeWidth={isFg ? 8 : sp.strokeWidth}
            />
            {isFg && (
              <>
                <circle
                  cx={medX}
                  cy={medY}
                  r="36"
                  fill={mixHexColors(rankOrnamentCol, '#FFFFFF', 0.72)}
                  stroke={rankOrnamentCol}
                  strokeWidth="2.5"
                />
                {b.customImg ? (
                  <image
                    href={b.customImg}
                    x={medX - 31}
                    y={medY - 31}
                    width="62"
                    height="62"
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <g transform={`translate(${medX}, ${medY})`}>
                    <rect
                      x="-20"
                      y="-23"
                      width="40"
                      height="46"
                      rx="7"
                      fill={keylineCol}
                    />
                    <rect x="-15" y="-18" width="30" height="7" rx="2.5" fill={rankOrnamentCol} />
                    <circle cx="0" cy="4" r="12.5" fill="#FFFFFF" />
                    <circle cx="0" cy="4" r="8" fill={mainFillStart} />
                  </g>
                )}
              </>
            )}
            {/* 우상단 미니 크라운 & 우측 스파클 */}
            <g transform={`translate(${crownX}, ${crownY}) rotate(12) scale(0.82)`}>
              <path
                d="M -42 18 L -50 -22 L -20 -4 L 0 -34 L 20 -4 L 50 -22 L 42 18 Z"
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
              <circle cx="0" cy="-38" r="7" {...sp} fill={isFg ? '#FFFFFF' : sp.fill} />
            </g>
            <path
              d={`M ${230 + textSpanHalf + 14} ${heroCenterY + 6} l 6 -15 l 6 15 l 15 6 l -15 6 l -6 15 l -6 -15 l -15 -6 Z`}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 B: 팝아트 선버스트 폭발 스파이크 + 번개 아이콘 */
      if (styleCode === 'B') {
        const rx = textSpanHalf + 26;
        const ry = line2 ? 104 : 84;
        const pts: string[] = [];
        const spikes = 16;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (Math.PI * i) / spikes;
          const radX = i % 2 === 0 ? rx : rx * 0.72;
          const radY = i % 2 === 0 ? ry : ry * 0.68;
          pts.push(`${(230 + Math.cos(ang) * radX).toFixed(1)},${(heroCenterY - 4 + Math.sin(ang) * radY).toFixed(1)}`);
        }
        return (
          <g>
            <polygon
              points={pts.join(' ')}
              {...sp}
              fill={isFg ? rankOrnamentCol : sp.fill}
            />
            {/* 상단 번개 볼트 */}
            <path
              d={`M ${230 + textSpanHalf * 0.62} ${topAnchorY - 42} L ${230 + textSpanHalf * 0.42} ${topAnchorY - 8} L ${230 + textSpanHalf * 0.58} ${topAnchorY - 8} L ${230 + textSpanHalf * 0.44} ${topAnchorY + 22} L ${230 + textSpanHalf * 0.78} ${topAnchorY - 14} L ${230 + textSpanHalf * 0.6} ${topAnchorY - 14} Z`}
              {...sp}
              fill={isFg ? '#FFFFFF' : sp.fill}
            />
          </g>
        );
      }

      /* 스타일 C: 기품 있는 좌우 로얄 월계수 리스 + 상단 다이아몬드 스타 크레스트 */
      if (styleCode === 'C') {
        const lx = 230 - textSpanHalf - 16;
        const rx = 230 + textSpanHalf + 16;
        return (
          <g>
            {/* 상단 로얄 크레스트 */}
            <path
              d={`M 230 ${topAnchorY - 46} l 9 20 l 22 3 l -16 15 l 4 21 l -19 -10 l -19 10 l 4 -21 l -16 -15 l 22 -3 Z`}
              {...sp}
              fill={isFg ? `url(#${crownGradId})` : sp.fill}
            />
            {/* 좌측 월계수 가지 */}
            <path
              d={`M ${lx + 18} ${heroCenterY + 52} Q ${lx - 22} ${heroCenterY} ${lx + 16} ${heroCenterY - 56}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 7 : sp.strokeWidth}
            />
            {[-36, -12, 12, 34].map((dy, i) => (
              <ellipse
                key={`ll_${i}`}
                cx={lx - 2}
                cy={heroCenterY + dy}
                rx="14"
                ry="7"
                transform={`rotate(-28 ${lx - 2} ${heroCenterY + dy})`}
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
            ))}
            {/* 우측 월계수 가지 */}
            <path
              d={`M ${rx - 18} ${heroCenterY + 52} Q ${rx + 22} ${heroCenterY} ${rx - 16} ${heroCenterY - 56}`}
              {...sp}
              fill="none"
              stroke={isFg ? rankOrnamentCol : sp.stroke}
              strokeWidth={isFg ? 7 : sp.strokeWidth}
            />
            {[-36, -12, 12, 34].map((dy, i) => (
              <ellipse
                key={`rl_${i}`}
                cx={rx + 2}
                cy={heroCenterY + dy}
                rx="14"
                ry="7"
                transform={`rotate(28 ${rx + 2} ${heroCenterY + dy})`}
                {...sp}
                fill={isFg ? `url(#${crownGradId})` : sp.fill}
              />
            ))}
          </g>
        );
      }

      /* 스타일 D: 샤우팅 입체 말풍선 콜아웃 포인터 + 외침 강조 마크 */
      if (styleCode === 'D') {
        const bw = textSpanHalf + 26;
        const bh = line2 ? 84 : 66;
        return (
          <g>
            <path
              d={`M ${230 - bw} ${heroCenterY - bh * 0.7}
                  Q ${230 - bw} ${heroCenterY - bh} ${230 - bw + 28} ${heroCenterY - bh}
                  L ${230 + bw - 28} ${heroCenterY - bh}
                  Q ${230 + bw} ${heroCenterY - bh} ${230 + bw} ${heroCenterY - bh * 0.7}
                  L ${230 + bw} ${heroCenterY + bh * 0.55}
                  Q ${230 + bw} ${heroCenterY + bh * 0.85} ${230 + bw - 28} ${heroCenterY + bh * 0.85}
                  L ${230 - bw * 0.28} ${heroCenterY + bh * 0.85}
                  L ${230 - bw * 0.62} ${heroCenterY + bh * 1.32}
                  L ${230 - bw * 0.52} ${heroCenterY + bh * 0.85}
                  L ${230 - bw + 28} ${heroCenterY + bh * 0.85}
                  Q ${230 - bw} ${heroCenterY + bh * 0.85} ${230 - bw} ${heroCenterY + bh * 0.55} Z`}
              {...sp}
              fill={isFg ? mixHexColors(rankOrnamentCol, '#FFFFFF', 0.72) : sp.fill}
            />
            {/* 우상단 샤우팅 강조 틱 */}
            <path
              d={`M ${230 + bw + 8} ${heroCenterY - bh - 6} L ${230 + bw + 24} ${heroCenterY - bh - 26}
                  M ${230 + bw + 16} ${heroCenterY - bh + 12} L ${230 + bw + 36} ${heroCenterY - bh + 2}`}
              {...sp}
              fill="none"
              stroke={isFg ? mainFillStart : sp.stroke}
              strokeWidth={isFg ? 9 : sp.strokeWidth}
            />
          </g>
        );
      }

      /* 스타일 E: 네온 아케이드 테크 오빗 링 + 트윈 스파클 */
      return (
        <g>
          <ellipse
            cx="230"
            cy={heroCenterY - 4}
            rx={textSpanHalf + 24}
            ry={line2 ? 68 : 52}
            transform={`rotate(-8 230 ${heroCenterY - 4})`}
            {...sp}
            fill="none"
            stroke={isFg ? rankOrnamentCol : sp.stroke}
            strokeWidth={isFg ? 7 : sp.strokeWidth}
          />
          <path
            d={`M ${230 - textSpanHalf - 16} ${topAnchorY - 4} l 7 -19 l 7 19 l 19 7 l -19 7 l -7 19 l -7 -19 l -19 -7 Z`}
            {...sp}
            fill={isFg ? rankOrnamentCol : sp.fill}
          />
          <path
            d={`M ${230 + textSpanHalf + 14} ${bottomAnchorY - 22} l 6 -16 l 6 16 l 16 6 l -16 6 l -6 16 l -6 -16 l -16 -6 Z`}
            {...sp}
            fill={isFg ? mainFillStart : sp.fill}
          />
        </g>
      );
    };

    const renderCorePass = (pass: ContourPass) => {
      const isFg = pass === 'foreground';
      const txProps = strokeForPass(pass, Math.max(7, Math.round(heroPx * 0.14)));
      const pillProps = strokeForPass(pass, 7);

      const pillW = Math.min(310, Math.max(150, (b.categoryLabel || '').length * 19 + 44));
      const subW = Math.min(350, Math.max(176, (b.subCopy || '').length * 16.5 + 46));

      return (
        <g
          transform={
            pass === 'extrude_3d'
              ? `translate(6, 10) rotate(${tilt} 230 195)`
              : `rotate(${tilt} 230 195)`
          }
        >
          {renderOrnaments(pass)}

          {/* 메인 3D 입체 타이포그래피 (글자가 바뀔 때마다 전체 다이컷 외곽선이 그대로 따라 움직임!) */}
          <text
            x="230"
            y={line1Y}
            textAnchor="middle"
            {...txProps}
            fill={isFg ? `url(#${gradId})` : txProps.fill}
            style={{
              fontFamily: sectorHeadlineFont,
              fontSize: `${heroPx}px`,
              fontWeight: sectorWeight,
              letterSpacing: '-0.03em',
            }}
          >
            {line1}
          </text>

          {line2 && (
            <text
              x="230"
              y={line2Y}
              textAnchor="middle"
              {...txProps}
              fill={isFg ? `url(#${gradId})` : txProps.fill}
              style={{
                fontFamily: sectorHeadlineFont,
                fontSize: `${heroPx}px`,
                fontWeight: sectorWeight,
                letterSpacing: '-0.03em',
              }}
            >
              {line2}
            </text>
          )}

          {/* 전경 이너 하이라이트 스트로크 (팝아트 광택감) */}
          {isFg && (
            <>
              <text
                x="230"
                y={line1Y}
                textAnchor="middle"
                fill="none"
                stroke="rgba(255,255,255,0.34)"
                strokeWidth="2"
                style={{
                  fontFamily: sectorHeadlineFont,
                  fontSize: `${heroPx}px`,
                  fontWeight: sectorWeight,
                  letterSpacing: '-0.03em',
                  pointerEvents: 'none',
                }}
              >
                {line1}
              </text>
              {line2 && (
                <text
                  x="230"
                  y={line2Y}
                  textAnchor="middle"
                  fill="none"
                  stroke="rgba(255,255,255,0.34)"
                  strokeWidth="2"
                  style={{
                    fontFamily: sectorHeadlineFont,
                    fontSize: `${heroPx}px`,
                    fontWeight: sectorWeight,
                    letterSpacing: '-0.03em',
                    pointerEvents: 'none',
                  }}
                >
                  {line2}
                </text>
              )}
            </>
          )}

          {/* 상단 품목·키커 캡슐 리본 (메인 텍스트 위로 깔끔하게 얹혀 절대 가려지지 않음) */}
          {(hasCategory || hasKicker) && (
            <g transform={`translate(230, ${topAnchorY - 8})`}>
              <rect
                x={-pillW / 2}
                y={-21}
                width={pillW}
                height={38}
                rx={19}
                {...pillProps}
                fill={isFg ? subBannerBg : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  style={secStyle('kicker', {
                    fontFamily: sectorHeadlineFont,
                    fontSize: '19px',
                    fontWeight: 800,
                    fill: subBannerFg,
                  })}
                >
                  {hasCategory ? b.categoryLabel : b.topKicker}
                </text>
              )}
            </g>
          )}

          {/* 하단 아치 리본 배너 (보조 설명이 입력된 경우에만 노출) */}
          {hasSub && (
            <g transform={`translate(230, ${bottomAnchorY})`}>
              {/* 양옆 리본 제비꼬리 */}
              <polygon
                points={`${-subW / 2 - 14},6 ${-subW / 2 + 4},-12 ${-subW / 2 + 4},20`}
                {...pillProps}
                fill={isFg ? rankOrnamentCol : pillProps.fill}
              />
              <polygon
                points={`${subW / 2 + 14},6 ${subW / 2 - 4},-12 ${subW / 2 - 4},20`}
                {...pillProps}
                fill={isFg ? rankOrnamentCol : pillProps.fill}
              />
              <rect
                x={-subW / 2}
                y={-18}
                width={subW}
                height={38}
                rx={12}
                {...pillProps}
                fill={isFg ? subBannerBg : pillProps.fill}
              />
              {isFg && (
                <text
                  x="0"
                  y="6"
                  textAnchor="middle"
                  style={secStyle('subhead', {
                    fontFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
                    fontSize: '17.5px',
                    fontWeight: 700,
                    fill: subBannerFg,
                  })}
                >
                  ★ {b.subCopy} ★
                </text>
              )}
            </g>
          )}
        </g>
      );
    };

    return (
      <div
        key={`${b.id}_${cellIdx}`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          viewBox="0 0 460 365"
          style={{
            width: '100%',
            height: '90%',
            overflow: 'visible',
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={mixHexColors(mainFillStart, '#FFFFFF', 0.18)} />
              <stop offset="55%" stopColor={mainFillStart} />
              <stop offset="100%" stopColor={mainFillEnd} />
            </linearGradient>
            <linearGradient id={crownGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={mixHexColors(rankOrnamentCol, '#FFFFFF', 0.38)} />
              <stop offset="100%" stopColor={rankOrnamentCol} />
            </linearGradient>
            <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="145%">
              <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.16" />
            </filter>
          </defs>

          {/* Pass 1: 글자+장식 모양을 그대로 따라가는 가위 오릴 점선 */}
          {ct.showCutLine && renderCorePass('cutline')}

          {/* Pass 2: 네모 박스가 아닌 글자 윤곽선 일체형 화이트 다이컷 코팅 스티커 여백 */}
          <g filter={`url(#${shadowFilterId})`}>{renderCorePass('sticker_margin')}</g>

          {/* Pass 3: 3D 팝아트 입체 블록 두께 */}
          {renderCorePass('extrude_3d')}

          {/* Pass 4: 팝아트 볼드 외곽 키라인 */}
          {renderCorePass('keyline')}

          {/* Pass 5: 고해상도 그라데이션 & 디테일 전경 */}
          {renderCorePass('foreground')}
        </svg>

        {/* 본사 ISP 3.0 17p 기준: 상품 모서리 하단 1/3 입체 돌출 테이프 부착 탭 (ON/OFF) */}
        {ct.showFoldGuide && (
          <div
            style={{
              marginTop: '-10px',
              padding: '3px 14px',
              borderRadius: '99px',
              border: '1.5px dashed #94A3B8',
              background: 'rgba(248,250,252,0.92)',
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#475569',
              whiteSpace: 'nowrap',
            }}
          >
            ▲ 모서리 돌출선 · 아래쪽 테이프 부착
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        ...baseBoardStyle,
        background: '#FFFFFF',
        color: '#0F172A',
        padding: isWide ? '18px 26px' : '22px 26px',
      }}
    >
      {/* 상단 커팅 가이드 헤더 (오려 쓸 때 방해되지 않도록 슬림하게 상단 배치) */}
      <div
        className="cutting-sheet-guide-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '10px',
          borderBottom: '1.5px dashed #CBD5E1',
          marginBottom: '6px',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <HimartOfficialCiSvg heightPx={19} />
          <span style={{ fontSize: '13.5px', fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap' }}>
            {spec.store.branchName} · 팝아트 다이컷 커팅 시트 ({slotCount}분할)
          </span>
        </div>
        <div
          style={{
            fontSize: '11.5px',
            fontWeight: 800,
            color: '#475569',
            background: '#F1F5F9',
            padding: '4px 12px',
            borderRadius: '99px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          ✂ 코팅 후 글자 바깥 흰 테두리(점선)를 따라 오려 상품 모서리 밖으로 튀어나오게 부착
        </div>
      </div>

      {/* 4분할(2×2) 또는 6분할(2×3) 다이컷 스티커 그리드 */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          gap: is4Up ? '14px' : '8px',
          alignItems: 'center',
          justifyItems: 'center',
        }}
      >
        {rawBadges.map((b, idx) => renderDieCutStickerSvg(b, idx))}
      </div>
    </div>
  );
};

export default StorePopArtboardCutting;
