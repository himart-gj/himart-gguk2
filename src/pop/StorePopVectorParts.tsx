import React from 'react';
import { PopSectorKey } from './storePopPaletteAndTypo';
import {
  MonthlyThemeToken,
  PackageStageItem,
  StorePopSpec,
} from './storePopStudioConfig';

export type EditableSpecSection =
  | 'store'
  | 'single'
  | 'display'
  | 'pkg'
  | 'hybrid'
  | 'mixedSet'
  | 'dockHand'
  | 'compare'
  | 'solution';

export interface ArtboardSharedCtx {
  spec: StorePopSpec;
  theme: MonthlyThemeToken;
  isWide: boolean;
  isDark: boolean;
  boardW: number;
  boardH: number;
  surfaceBg: string;
  inkColor: string;
  subColor: string;
  titleColor: string;
  priceColor: string;
  lineColor: string;
  headlineFontFamily: string;
  numberFontFamily: string;
  titleScale: number;
  priceScale: number;
  secStyle: (sector: PopSectorKey, base?: React.CSSProperties) => React.CSSProperties;
  baseBoardStyle: React.CSSProperties;
  ornamentLayer: React.ReactNode;
  interactive: boolean;
  thumbnailMode: boolean;
  selectedPkgItemId: string | null;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onSelectPkgItem?: (id: string | null) => void;
  makeEdProps: (
    section: EditableSpecSection,
    field: string
  ) => React.HTMLAttributes<HTMLElement>;
  handleItemPointerDown: (
    e: React.PointerEvent<HTMLElement>,
    item: PackageStageItem,
    mode: 'move' | 'resize'
  ) => void;
  handleItemPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  handleItemPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  renderMasthead: (
    rightEditionLabel: string,
    opts?: { darkBg?: boolean; rightColor?: string; noBorder?: boolean }
  ) => React.ReactNode;
  renderFooter: (rightPrefix?: string, darkOverride?: boolean) => React.ReactNode;
  renderTicketNotches: (borderColor: string, customCanvasBg?: string) => React.ReactNode;
}

export const HimartOfficialCiSvg: React.FC<{ white?: boolean; heightPx?: number }> = ({
  white = false,
  heightPx = 26,
}) => {
  const mainFill = white ? '#FFFFFF' : '#ED1C24';
  const innerFill = white ? '#17171A' : '#FFFFFF';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="213.457 341.319 299.973 82.485"
      style={{ height: `${heightPx}px`, width: 'auto', display: 'block' }}
      aria-hidden="true"
    >
      <path d="M269.579 412.565C261.394 420.749 248.002 420.749 239.818 412.565L224.696 397.443C216.512 389.260 216.512 375.865 224.696 367.679L239.818 352.558C248.002 344.374 261.394 344.374 269.579 352.558L284.701 367.679C292.885 375.865 292.885 389.260 284.701 397.443L269.579 412.565" fill={mainFill} />
      <path d="M245.730 404.773C244.531 404.773 243.550 403.833 243.500 402.632C243.473 402.035 243.684 401.464 244.087 401.025C244.495 400.585 245.043 400.329 245.640 400.305C246.871 400.246 247.916 401.212 247.971 402.446C248.018 403.678 247.059 404.720 245.828 404.772C245.796 404.772 245.761 404.773 245.730 404.773" fill={innerFill} />
      <path d="M253.865 363.498C252.640 363.498 251.657 363.882 250.864 364.672C249.147 366.376 248.250 369.893 248.329 374.576C248.424 380.349 249.803 391.675 254.341 397.506C255.076 398.451 255.869 399.206 256.691 399.749C257.493 400.279 258.389 400.794 259.791 400.794C260.169 400.794 260.576 400.757 261.004 400.680C263.609 400.054 266.868 397.157 269.294 393.299C269.664 392.711 270.298 392.361 270.995 392.361C271.370 392.361 271.740 392.468 272.055 392.669C272.511 392.954 272.828 393.400 272.947 393.922C273.067 394.445 272.977 394.982 272.690 395.434C269.621 400.313 265.571 403.738 261.854 404.598C261.844 404.604 261.804 404.611 261.765 404.618C261.084 404.743 260.412 404.807 259.772 404.807C257.379 404.807 255.688 403.894 254.485 403.098C253.290 402.310 252.180 401.259 251.176 399.972C244.783 391.762 244.344 376.373 244.319 374.646C244.250 370.548 244.836 365.001 248.038 361.826C249.597 360.276 251.554 359.490 253.850 359.490L254.225 359.492C256.527 359.492 258.484 360.277 260.045 361.826C263.244 365.001 263.834 370.548 263.763 374.646C263.693 378.912 262.912 387.177 258.484 394.588C258.125 395.190 257.463 395.563 256.761 395.563C256.399 395.563 256.044 395.466 255.735 395.281C254.789 394.715 254.473 393.481 255.038 392.530C258.137 387.345 259.636 381.640 259.753 374.577C259.832 369.892 258.933 366.374 257.218 364.672C256.422 363.882 255.442 363.498 254.220 363.498L253.865 363.498" fill={innerFill} />
      <path d="M360.886 378.187L355.067 378.187L355.067 380.958L360.886 380.958L360.886 387.496C359.752 387.939 358.733 388.185 357.224 388.185L350.614 388.185C349.994 388.185 349.494 387.681 349.494 387.065L349.494 371.589L357.988 371.589L357.988 369.353L344.685 369.353L344.685 388.195C344.685 389.430 345.683 390.425 346.907 390.425L357.224 390.425C358.796 390.425 360.065 390.146 360.886 389.627L360.886 398.052L365.533 398.052L365.533 366.972L360.886 366.972L360.886 378.187M368.328 366.972H372.976V398.052H368.328Z" fill={mainFill} />
      <path d="M326.603 387.052L321.219 387.052C319.795 392.959 312.795 395.938 310.224 396.310L311.566 398.295C314.192 397.975 320.173 395.826 323.913 391.739C327.654 395.826 333.634 397.975 336.258 398.295L337.598 396.310C335.030 395.938 328.026 392.959 326.603 387.052M326.469 383.383L326.469 380.322L336.689 380.322L336.689 378.097L317.431 378.097C316.808 378.097 316.305 377.599 316.305 376.973L316.305 375.024L336.274 375.024L336.274 367.495L311.511 367.495L311.511 369.730L331.472 369.730L331.472 372.776L311.511 372.776L311.511 378.091C311.511 379.325 312.507 380.322 313.737 380.322L321.653 380.322L321.653 383.383L308.910 383.383L308.910 385.623L339.289 385.623L339.289 383.383L326.469 383.383" fill={mainFill} />
      <path d="M405.169 377.789L410.315 377.789L410.315 380.048L405.169 380.048L405.169 398.087L400.651 398.087L400.651 367.015L405.169 367.015L405.169 377.789M383.691 380.953C383.691 381.740 383.760 382.539 383.897 383.351C384.037 384.161 384.268 384.897 384.595 385.557C384.918 386.217 385.340 386.762 385.863 387.191C386.383 387.620 387.025 387.833 387.793 387.833C388.579 387.833 389.240 387.620 389.772 387.191C390.308 386.762 390.730 386.217 391.041 385.557C391.354 384.897 391.574 384.161 391.702 383.351C391.828 382.539 391.891 381.740 391.891 380.953C391.891 380.164 391.823 379.348 391.687 378.501C391.546 377.656 391.321 376.881 391.006 376.172C390.692 375.467 390.271 374.887 389.739 374.435C389.205 373.984 388.560 373.758 387.793 373.758C387.025 373.758 386.378 373.984 385.845 374.435C385.313 374.887 384.892 375.467 384.576 376.172C384.263 376.881 384.037 377.656 383.897 378.501C383.760 379.348 383.691 380.164 383.691 380.953M379.207 380.917C379.207 379.249 379.463 377.806 379.973 376.590C380.480 375.373 381.256 374.314 382.302 373.410L377.643 373.410L377.643 371.116L385.256 371.116L385.256 367.153L389.910 367.153L389.910 371.116L397.942 371.116L397.942 373.410L393.251 373.410C394.293 374.314 395.073 375.373 395.597 376.590C396.116 377.806 396.379 379.249 396.379 380.917C396.379 382.191 396.197 383.384 395.839 384.496C395.479 385.609 394.945 386.577 394.237 387.400C393.533 388.221 392.644 388.871 391.564 389.345C390.485 389.821 389.229 390.059 387.793 390.059C386.355 390.059 385.098 389.821 384.019 389.345C382.941 388.871 382.043 388.221 381.327 387.400C380.608 386.577 380.077 385.609 379.729 384.496C379.380 383.384 379.207 382.191 379.207 380.917" fill={mainFill} />
      <path d="M435.685 367.015H440.238V398.400H435.685ZM421.750 386.305C422.441 386.305 423.080 386.091 423.658 385.662C424.237 385.234 424.723 384.654 425.121 383.924C425.515 383.194 425.819 382.337 426.041 381.352C426.262 380.368 426.371 379.319 426.371 378.207C426.371 377.072 426.262 376.005 426.041 375.009C425.819 374.013 425.515 373.149 425.121 372.420C424.723 371.689 424.237 371.116 423.658 370.699C423.080 370.282 422.441 370.074 421.750 370.074C421.030 370.074 420.386 370.282 419.821 370.699C419.250 371.116 418.764 371.689 418.359 372.420C417.955 373.149 417.640 374.013 417.421 375.009C417.200 376.005 417.089 377.072 417.089 378.207C417.089 379.319 417.200 380.368 417.421 381.352C417.640 382.337 417.955 383.194 418.359 383.924C418.764 384.654 419.250 385.234 419.821 385.662C420.386 386.091 421.030 386.305 421.750 386.305M421.750 367.780C423.276 367.780 424.614 368.057 425.761 368.613C426.910 369.169 427.865 369.917 428.627 370.856C429.393 371.794 429.962 372.901 430.335 374.175C430.704 375.449 430.888 376.794 430.888 378.207C430.888 379.620 430.704 380.953 430.335 382.203C429.962 383.454 429.393 384.555 428.627 385.506C427.865 386.456 426.910 387.208 425.761 387.764C424.614 388.321 423.276 388.598 421.750 388.598C420.217 388.598 418.880 388.321 417.734 387.764C416.588 387.208 415.631 386.456 414.864 385.506C414.102 384.555 413.528 383.454 413.147 382.203C412.761 380.953 412.571 379.620 412.571 378.207C412.571 376.794 412.761 375.449 413.147 374.175C413.528 372.901 414.102 371.794 414.864 370.856C415.631 369.917 416.588 369.169 417.734 368.613C418.880 368.057 420.217 367.780 421.750 367.780" fill={mainFill} />
      <path d="M472.595 376.816L477.738 376.816L477.738 379.076L472.595 379.076L472.595 398.087L468.077 398.087L468.077 367.015L472.595 367.015L472.595 376.816M452.055 387.034L458.588 387.034L458.588 370.456L451.253 370.456L451.253 386.235C451.253 386.769 451.523 387.034 452.055 387.034M449.588 389.328C448.660 389.328 447.961 389.073 447.486 388.564C447.010 388.054 446.771 387.371 446.771 386.513L446.771 368.161L463.002 368.161L463.002 389.328L449.588 389.328" fill={mainFill} />
      <path d="M506.237 367.953L506.237 370.213L487.921 370.213L487.921 375.079L506.237 375.079L506.237 377.338L487.921 377.338L487.921 381.230C487.921 381.578 488.008 381.857 488.182 382.065C488.357 382.272 488.636 382.377 489.035 382.377L506.722 382.377L506.722 384.601L485.699 384.601C485.003 384.601 484.459 384.394 484.062 383.976C483.671 383.559 483.473 383.037 483.473 382.412L483.473 367.953L506.237 367.953M479.856 390.127H510.375V392.386H479.856Z" fill={mainFill} />
    </svg>
  );
};

export const MonthlyMotifSvg: React.FC<{ month: number; primary: string; accent: string; gold: string }> = ({
  month,
  primary,
  accent,
  gold,
}) => {
  switch (month) {
    case 1:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="365" cy="55" r="210" fill="none" stroke={gold} strokeWidth="1.2" strokeOpacity="0.28" />
          <circle cx="365" cy="55" r="150" fill="none" stroke={accent} strokeWidth="1.4" strokeOpacity="0.2" />
          <path d="M210,0 L420,210 M265,0 L420,155" stroke={gold} strokeWidth="1" strokeOpacity="0.22" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <rect x="235" y="20" width="165" height="165" rx="16" fill="none" stroke={accent} strokeWidth="1.4" strokeOpacity="0.2" />
          <rect x="275" y="60" width="125" height="125" rx="12" fill="none" stroke={primary} strokeWidth="1.1" strokeOpacity="0.14" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <path d="M230,0 A190,190 0 0,0 420,190" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.24" />
          <path d="M280,0 A140,140 0 0,0 420,140" fill="none" stroke={gold} strokeWidth="1.2" strokeOpacity="0.3" />
          <circle cx="350" cy="70" r="42" fill={accent} fillOpacity="0.06" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <path d="M190,48 Q305,108 420,38" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.24" />
          <path d="M215,88 Q315,148 420,78" fill="none" stroke={gold} strokeWidth="1.2" strokeOpacity="0.2" />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="340" cy="88" r="78" fill="none" stroke={gold} strokeWidth="1.4" strokeOpacity="0.28" />
          <circle cx="340" cy="88" r="46" fill={accent} fillOpacity="0.06" />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <polygon points="342,18 404,80 342,142 280,80" fill="none" stroke={accent} strokeWidth="1.4" strokeOpacity="0.24" />
          <polygon points="342,40 382,80 342,120 302,80" fill="none" stroke={gold} strokeWidth="1.1" strokeOpacity="0.24" />
        </svg>
      );
    case 7:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="370" cy="52" r="180" fill={accent} fillOpacity="0.05" />
          <circle cx="370" cy="52" r="120" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.22" />
        </svg>
      );
    case 8:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="345" cy="84" r="72" fill="none" stroke={gold} strokeWidth="1.8" strokeOpacity="0.28" />
          <circle cx="345" cy="84" r="50" fill="none" stroke={primary} strokeWidth="1.1" strokeDasharray="5 5" strokeOpacity="0.2" />
        </svg>
      );
    case 9:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="344" cy="88" r="76" fill={gold} fillOpacity="0.12" />
          <circle cx="322" cy="76" r="76" fill="none" stroke={accent} strokeWidth="1.3" strokeOpacity="0.25" />
        </svg>
      );
    case 10:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <rect x="250" y="0" width="84" height="190" fill="none" stroke={primary} strokeWidth="1.2" strokeOpacity="0.14" />
          <rect x="334" y="0" width="86" height="140" fill="none" stroke={accent} strokeWidth="1.4" strokeOpacity="0.22" />
        </svg>
      );
    case 11:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <line x1="220" y1="0" x2="420" y2="200" stroke={gold} strokeWidth="1.8" strokeOpacity="0.28" />
          <line x1="270" y1="0" x2="420" y2="150" stroke={accent} strokeWidth="1.8" strokeOpacity="0.34" />
          <circle cx="356" cy="68" r="44" fill="none" stroke={gold} strokeWidth="1.3" strokeOpacity="0.26" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 420 420" style={{ width: '100%', height: '100%' }}>
          <circle cx="344" cy="82" r="74" fill="none" stroke={gold} strokeWidth="1.3" strokeOpacity="0.34" />
          <path d="M344,20 L355,70 L405,82 L355,94 L344,144 L333,94 L283,82 L333,70 Z" fill={gold} fillOpacity="0.14" stroke={gold} strokeWidth="1.1" strokeOpacity="0.4" />
        </svg>
      );
  }
};

export const SignatureEditorialSeal: React.FC<{ color: string; sub: string; badgeText?: string }> = ({
  color,
  sub,
  badgeText,
}) => {
  const rawUid = React.useId();
  const sealPathId = `sealCirclePath_${rawUid.replace(/[^a-zA-Z0-9_-]/g, '') || 'v92'}`;
  return (
  <div
    style={{
      width: '104px',
      height: '104px',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
      <defs>
        <path
          id={sealPathId}
          d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
        />
      </defs>
      <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.48" />
      <circle cx="60" cy="60" r="35" fill="none" stroke={color} strokeWidth="1.1" strokeDasharray="3 3" strokeOpacity="0.52" />
      <text
        fill={color}
        fontSize="8.2"
        fontWeight="800"
        letterSpacing="2.1"
        fontFamily="Inter, Pretendard, sans-serif"
      >
        <textPath href={`#${sealPathId}`} startOffset="0%">
          {`LOTTE HIMART · ${sub} ·`}
        </textPath>
      </text>
    </svg>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color,
        fontFamily: 'Inter, Pretendard, sans-serif',
        lineHeight: 1.05,
      }}
    >
      <span style={{ fontSize: '8.5px', fontWeight: 800, letterSpacing: '0.09em', opacity: 0.78 }}>
        OFFICIAL
      </span>
      <b
        style={{
          fontSize: badgeText && badgeText.length >= 6 ? '11px' : badgeText ? '13.5px' : '12.5px',
          fontWeight: 900,
          marginTop: '2px',
          maxWidth: '64px',
          lineHeight: 1.12,
          wordBreak: 'keep-all',
        }}
      >
        {badgeText || 'CURATED'}
      </b>
    </div>
  </div>
  );
};

export const VoucherBarcodeSvg: React.FC<{ color: string }> = ({ color }) => {
  const bars = [2, 1, 3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2];
  let x = 0;
  return (
    <svg viewBox="0 0 84 26" style={{ width: '84px', height: '24px', opacity: 0.55 }} aria-hidden="true">
      {bars.map((w, idx) => {
        const curX = x;
        x += w + 2.2;
        return <rect key={idx} x={curX} y={0} width={w} height={26} fill={color} />;
      })}
    </svg>
  );
};

/** 썸네일 미리보기 모달에서는 깔끔한 가전 실루엣 오브제를 표시하고, 실제 편집기에서는 드롭존 안내를 표시 */
export const EmptyProductStagePrompt: React.FC<{
  interactive: boolean;
  thumbnailMode?: boolean;
  dark?: boolean;
  accentColor: string;
  label?: string;
}> = ({ interactive, thumbnailMode = false, dark = false, accentColor, label }) => {
  if (thumbnailMode) {
    return (
      <div
        style={{
          width: '210px',
          height: '290px',
          borderRadius: '20px',
          background: dark
            ? 'linear-gradient(155deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 100%)'
            : 'linear-gradient(155deg, #FFFFFF 0%, #E2E8F0 100%)',
          border: dark ? '2px solid rgba(255,255,255,0.25)' : '2px solid rgba(15,23,42,0.12)',
          boxShadow: '0 24px 36px rgba(0,0,0,0.18)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '18px',
          zIndex: 2,
        }}
      >
        <div style={{ height: '54%', borderBottom: dark ? '1.5px solid rgba(255,255,255,0.2)' : '1.5px solid rgba(15,23,42,0.12)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ width: '48%', borderRight: dark ? '1.5px solid rgba(255,255,255,0.2)' : '1.5px solid rgba(15,23,42,0.12)' }} />
          <span style={{ width: '24px', height: '42px', borderRadius: '4px', background: accentColor, opacity: 0.75, alignSelf: 'center', marginRight: '8px' }} />
        </div>
        <div style={{ fontSize: '12px', fontWeight: 900, color: dark ? 'rgba(255,255,255,0.7)' : '#64748B', textAlign: 'center', letterSpacing: '0.08em' }}>
          PRODUCT STAGE
        </div>
      </div>
    );
  }
  if (!interactive) return null;
  return (
    <div
      className="no-print"
      style={{
        width: '76%',
        maxWidth: '420px',
        padding: '32px 26px',
        borderRadius: '24px',
        border: `2px dashed ${dark ? 'rgba(255,255,255,0.28)' : 'rgba(25,31,40,0.18)'}`,
        background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '10px',
        zIndex: 3,
      }}
    >
      <div
        style={{
          padding: '6px 14px',
          borderRadius: '99px',
          background: accentColor,
          color: '#FFFFFF',
          fontSize: '13px',
          fontWeight: 900,
          letterSpacing: '-0.01em',
        }}
      >
        AI 실사 자동 누끼 대기 중
      </div>
      <div
        style={{
          fontSize: '16px',
          fontWeight: 800,
          color: dark ? '#F1F5F9' : '#333D4B',
          lineHeight: 1.45,
        }}
      >
        {label || '좌측에서 모델코드를 입력해 [AI 실사 누끼]를 누르거나 제품 사진을 붙여넣으세요 (Ctrl+V)'}
      </div>
    </div>
  );
};
