import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_TV_BOARD_H,
  BASE_TV_BOARD_W,
  TV_VIDEO_RESOLUTION_TIERS,
  UHD_4K_BITRATE,
  UHD_4K_VIDEO_H,
  UHD_4K_VIDEO_W,
} from '../../pop/storePopTvVideoExporter';
import { STORE_POP_FORMAT_OPTIONS } from '../../pop/storePopStudioConfig';
import { HIGH_DPI_PIXEL_RATIO } from '../highDpiPrintExport';

test('TV 모션 MP4 1순위 타깃이 85인치 대형 TV용 4K UHD(3840x2160 · 36Mbps · High Profile 우선)로 설정되어 있다', () => {
  assert.equal(UHD_4K_VIDEO_W, 3840);
  assert.equal(UHD_4K_VIDEO_H, 2160);
  assert.equal(UHD_4K_BITRATE, 36_000_000);

  const primaryTier = TV_VIDEO_RESOLUTION_TIERS[0];
  assert.equal(primaryTier.width, 3840);
  assert.equal(primaryTier.height, 2160);
  assert.equal(primaryTier.renderScale, 3);
  assert.equal(BASE_TV_BOARD_W * primaryTier.renderScale, 3840);
  assert.equal(BASE_TV_BOARD_H * primaryTier.renderScale, 2160);
  assert.equal(primaryTier.bitrate, 36_000_000);
  // High Profile(avc1.64...)이 Baseline(avc1.42...)보다 최우선 배치되어야 색번짐·깍두기가 없음
  assert.ok(
    primaryTier.codecs[0].startsWith('avc1.64'),
    `Expected High Profile first, got ${primaryTier.codecs[0]}`
  );
});

test('POP 출력 규격 및 고해상도 인쇄 배율이 4K UHD 및 380~420+ DPI 인쇄소 마스터 기준을 충족한다', () => {
  const tvFmt = STORE_POP_FORMAT_OPTIONS.find((f) => f.id === 'TV_16_9');
  assert.ok(tvFmt);
  assert.ok(tvFmt.dimLabel.includes('3840×2160'));
  assert.ok(HIGH_DPI_PIXEL_RATIO >= 3.8);
});
