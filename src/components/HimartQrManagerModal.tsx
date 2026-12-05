import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export interface SavedQrCodeItem {
  id: string;
  title: string;
  subtitle?: string;
  imageDataUrl: string;
  linkUrl?: string;
  isBuiltin?: boolean;
  createdAt: number;
}

/** 사용자 첨부 하이마트앱 기본 QR 코드 (312x312 무손실 1-bit PNG) */
export const DEFAULT_HIMART_APP_QR_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAATgAAAE4AQAAAADnBNLHAAABCGlDQ1BJQ0MgUHJvZmlsZQAAeJxjYGA8wQAELAYMDLl5JUVB7k4KEZFRCuwPGBiBEAwSk4sLGHADoKpv1yBqL+viUYcLcKakFicD6Q9ArFIEtBxopAiQLZIOYWuA2EkQtg2IXV5SUAJkB4DYRSFBzkB2CpCtkY7ETkJiJxcUgdT3ANk2uTmlyQh3M/Ck5oUGA2kOIJZhKGYIYnBncAL5H6IkfxEDg8VXBgbmCQixpJkMDNtbGRgkbiHEVBYwMPC3MDBsO48QQ4RJQWJRIliIBYiZ0tIYGD4tZ2DgjWRgEL7AwMAVDQsIHG5TALvNnSEfCNMZchhSgSKeDHkMyQx6QJYRgwGDIYMZAKbWPz9HbOBQAAACEUlEQVR42u2awY7jMAxDycX8/y+/PUiKXaB2ZrFXumjTODoRkklRMfrV+qPEfV18Xtm29qfB7/v6aYwsJLnhw8IbmE7+nfFTI2UsSxgkhGwxT4PfW5wlQSWfkOXg8m9xlmTZc0dw+VX9PiRhGXcCzp9+Gvxe+ff7J/x7XWb/50G0ttfD5N+xfk1RbzEw8nb0uVPTyb9b/j0/XlrQi4gxyb/j+UfXLKVetmMPlRIUJP/O/IH4AHBoBRCNYfC78O/kGZ2PpaJr9X7wO8cVQAhX00ZTh2WXDlTOv1v9MnW8NmBlYs6/axyu5GsqQbKRQapejvgvL3El+WwjRvu1f1BGVvTzTb+wOOTh4inm4eDgd9V/Q8SD4iNheiP4HfsPd8l218Hz7cqum+B3jkPyyBZGsmxOYPznK/8uDaMnEZmemGaQ4Hfv36bpWErwOQRz/r3XL8y8gzZOZ4zUEAa/s352uVdlWs1dW1luEzD4fV8/hZXZNEwR8OLl4PfCH821UDNgZhS3jTCD3yUOREHWx+DMgp9kDH5n/v1oPtjNlxUR/j2efwNgzTnqUmno2Uj93vhj6cDuQNAijhlhBr9j3OPTT75Zbj0zvV3wO+ffvGHVo9/2T59RZvj3vX/7GFWupuMxrwh//CKO8Z7NTiqKf/XW/24eapkvNXRz+1jRf6/6r32YbQ48Zn57MsHv+3Lev/+vuL8gkIWdu7Z3YwAAAABJRU5ErkJggg==';

export const DEFAULT_HIMART_APP_URL =
  'https://m.e-himart.co.kr/app/displayPlan/listPlanDetail?spdpNo=13523';

const BUILTIN_HIMART_QR_ITEM: SavedQrCodeItem = {
  id: 'builtin-himart-app',
  title: '하이마트앱',
  subtitle: '고객 스마트폰 카메라로 스캔 시 하이마트 모바일 앱 화면으로 연결됩니다',
  imageDataUrl: DEFAULT_HIMART_APP_QR_DATA_URL,
  linkUrl: DEFAULT_HIMART_APP_URL,
  isBuiltin: true,
  createdAt: 1,
};

const QR_IDB_NAME = 'himart_qr_wallet_db_v1';
const QR_IDB_STORE = 'qr_items';
const QR_LS_KEY = 'himart_qr_wallet_custom_v1';
const QR_BUILTIN_HIDDEN_KEY = 'himart_qr_builtin_hidden_v1';
export const HIMART_QR_WALLET_CHANGED_EVENT = 'himart_qr_wallet_changed';

function isBuiltinQrHidden(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(QR_BUILTIN_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

function setBuiltinQrHidden(hidden: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (hidden) {
      localStorage.setItem(QR_BUILTIN_HIDDEN_KEY, '1');
    } else {
      localStorage.removeItem(QR_BUILTIN_HIDDEN_KEY);
    }
  } catch {
    // ignore
  }
}

function readCustomQrFromLs(): SavedQrCodeItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QR_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomQrToLs(items: SavedQrCodeItem[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(QR_LS_KEY, JSON.stringify(items));
  } catch {
    // IndexedDB still keeps full images if localStorage quota is full
  }
}

function openQrDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(QR_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(QR_IDB_STORE)) {
          db.createObjectStore(QR_IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function emitQrChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HIMART_QR_WALLET_CHANGED_EVENT));
  }
}

export async function loadAllSavedQrItems(): Promise<{
  items: SavedQrCodeItem[];
  builtinHidden: boolean;
}> {
  const builtinHidden = isBuiltinQrHidden();
  const lsItems = readCustomQrFromLs();
  const db = await openQrDb();
  let dbItems: SavedQrCodeItem[] = [];
  if (db) {
    dbItems = await new Promise<SavedQrCodeItem[]>((resolve) => {
      try {
        const tx = db.transaction(QR_IDB_STORE, 'readonly');
        const req = tx.objectStore(QR_IDB_STORE).getAll();
        req.onsuccess = () =>
          resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    db.close();
  }

  const map = new Map<string, SavedQrCodeItem>();
  for (const it of lsItems) {
    if (it && it.id && !it.isBuiltin) map.set(it.id, it);
  }
  for (const it of dbItems) {
    if (it && it.id && !it.isBuiltin) map.set(it.id, it);
  }
  const customs = Array.from(map.values()).sort((a, b) => a.createdAt - b.createdAt);
  const full = builtinHidden ? customs : [BUILTIN_HIMART_QR_ITEM, ...customs];
  return { items: full, builtinHidden };
}

export function getQuickQrCountSync(): number {
  const builtinCount = isBuiltinQrHidden() ? 0 : 1;
  return builtinCount + readCustomQrFromLs().length;
}

async function normalizeQrUploadFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 형식이 올바르지 않습니다.'));
      img.onload = () => {
        const maxSide = 720;
        const rw = img.naturalWidth || img.width || 360;
        const rh = img.naturalHeight || img.height || 360;
        const sc = Math.min(1, maxSide / Math.max(rw, rh));
        const w = Math.max(120, Math.round(rw * sc));
        const h = Math.max(120, Math.round(rh * sc));
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        if (!ctx) {
          reject(new Error('캔버스 생성 실패'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/png'));
      };
      img.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}

export interface HimartQrManagerModalProps {
  isOpen: boolean;
  initialAddMode?: boolean;
  onClose: () => void;
}

export const HimartQrManagerModal: React.FC<HimartQrManagerModalProps> = ({
  isOpen,
  initialAddMode = false,
  onClose,
}) => {
  const [qrItems, setQrItems] = useState<SavedQrCodeItem[]>([BUILTIN_HIMART_QR_ITEM]);
  const [builtinHidden, setBuiltinHidden] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string>(BUILTIN_HIMART_QR_ITEM.id);
  const [isAdding, setIsAdding] = useState<boolean>(initialAddMode);

  // 추가 폼 입력 상태
  const [newTitle, setNewTitle] = useState<string>('');
  const [newSubtitle, setNewSubtitle] = useState<string>('');
  const [newLinkUrl, setNewLinkUrl] = useState<string>('');
  const [newImageDataUrl, setNewImageDataUrl] = useState<string>('');
  const [copiedToast, setCopiedToast] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const refreshItems = useCallback(async (preferId?: string) => {
    const { items, builtinHidden: bHidden } = await loadAllSavedQrItems();
    setQrItems(items);
    setBuiltinHidden(bHidden);
    setSelectedId((prev) => {
      const target = preferId || prev;
      if (items.some((x) => x.id === target)) return target;
      return items[0]?.id || '';
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setIsAdding(initialAddMode);
    void refreshItems();
  }, [isOpen, initialAddMode, refreshItems]);

  // 클립보드(Ctrl+V)로 QR 캡처 이미지 즉시 붙여넣기 지원
  useEffect(() => {
    if (!isOpen) return;
    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (!file) continue;
          e.preventDefault();
          try {
            const dataUrl = await normalizeQrUploadFile(file);
            setNewImageDataUrl(dataUrl);
            setIsAdding(true);
            showNotice('붙여넣은 QR 이미지를 불러왔습니다. 이름을 확인하고 저장해 주세요.');
          } catch {
            showNotice('붙여넣은 이미지를 읽지 못했습니다.');
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, showNotice]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (isAdding && qrItems.length > 0) {
          setIsAdding(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, isAdding, qrItems.length, onClose]);

  const handleUploadNewQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await normalizeQrUploadFile(file);
      setNewImageDataUrl(dataUrl);
      if (!newTitle.trim()) {
        const baseName = file.name.replace(/\.[a-z0-9]+$/i, '').trim();
        if (baseName && baseName.length <= 18) {
          setNewTitle(baseName);
        }
      }
    } catch {
      showNotice('QR 이미지 파일을 불러오지 못했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveNewQr = async () => {
    if (!newImageDataUrl) {
      showNotice('추가할 QR 코드 이미지를 먼저 선택해 주세요.');
      return;
    }
    const cleanTitle = newTitle.trim() || `추가 QR ${qrItems.length + 1}`;
    const newItem: SavedQrCodeItem = {
      id: `qr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      title: cleanTitle,
      subtitle: newSubtitle.trim() || '고객 스마트폰 카메라로 스캔해 주세요',
      imageDataUrl: newImageDataUrl,
      linkUrl: newLinkUrl.trim() || undefined,
      isBuiltin: false,
      createdAt: Date.now(),
    };

    const existingCustoms = qrItems.filter((x) => !x.isBuiltin);
    const nextCustoms = [...existingCustoms, newItem];
    writeCustomQrToLs(nextCustoms);

    const db = await openQrDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(QR_IDB_STORE, 'readwrite');
          tx.objectStore(QR_IDB_STORE).put(newItem);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }

    setNewTitle('');
    setNewSubtitle('');
    setNewLinkUrl('');
    setNewImageDataUrl('');
    setIsAdding(false);
    emitQrChanged();
    await refreshItems(newItem.id);
    showNotice(`「${cleanTitle}」 QR 코드가 추가되었습니다.`);
  };

  const handleDeleteQr = async (target: SavedQrCodeItem) => {
    if (target.isBuiltin) {
      setBuiltinQrHidden(true);
      emitQrChanged();
      await refreshItems();
      showNotice('기본 하이마트앱 QR 코드를 삭제했습니다. 필요 시 언제든 복원할 수 있습니다.');
      return;
    }

    const nextCustoms = qrItems.filter((x) => !x.isBuiltin && x.id !== target.id);
    writeCustomQrToLs(nextCustoms);

    const db = await openQrDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(QR_IDB_STORE, 'readwrite');
          tx.objectStore(QR_IDB_STORE).delete(target.id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
      db.close();
    }

    emitQrChanged();
    await refreshItems();
    showNotice(`「${target.title}」 QR 코드를 삭제했습니다.`);
  };

  const handleRestoreBuiltin = async () => {
    setBuiltinQrHidden(false);
    emitQrChanged();
    await refreshItems(BUILTIN_HIMART_QR_ITEM.id);
    setIsAdding(false);
    showNotice('기본 하이마트앱 QR 코드를 복원했습니다.');
  };

  if (!isOpen) return null;

  const activeQr =
    qrItems.find((x) => x.id === selectedId) || qrItems[0] || null;

  return (
    <div
      className="no-print fixed inset-0 z-[72] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/90 border-b border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/20 border border-[#FECDD3] dark:border-rose-500/30 flex items-center justify-center text-[#E60012] dark:text-rose-300 shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black tracking-tight truncate">
                하이마트앱 &amp; 매장 QR 코드 센터
              </h3>
              <p className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400 truncate">
                고객 스캔용 QR 보기 · 새 QR 코드 추가 및 삭제 관리
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 flex items-center justify-center text-[#4E5968] hover:text-[#191F28] dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 상단 QR 탭 전환 & [+ QR 추가] 바 */}
        <div className="px-4 sm:px-5 py-2.5 bg-white dark:bg-[#131C2E] border-b border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {qrItems.map((item) => {
              const isSel = !isAdding && activeQr?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setIsAdding(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    isSel
                      ? 'bg-[#E60012] text-white border-[#E60012] shadow-2xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}

            {builtinHidden && (
              <button
                type="button"
                onClick={() => void handleRestoreBuiltin()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-[11px] font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>기본 하이마트앱 복원</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ml-auto ${
              isAdding
                ? 'bg-[#191F28] text-white border-[#191F28]'
                : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 border-[#BFDBFE] dark:border-blue-500/30 hover:bg-[#DBEAFE]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAdding ? '목록 보기' : 'QR 추가'}</span>
          </button>
        </div>

        {/* 본문 영역 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F2F4F6] dark:bg-[#0B1120]">
          {statusNotice && (
            <div className="px-3.5 py-2 rounded-xl bg-[#191F28] text-white text-xs font-extrabold text-center">
              {statusNotice}
            </div>
          )}

          {isAdding ? (
            /* 새 QR 코드 추가 폼 */
            <div className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#1B64DA]" />
                  <span>새 QR 코드 추가</span>
                </h4>
                {qrItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="text-xs font-bold text-[#8B95A1] hover:text-[#191F28] dark:hover:text-white cursor-pointer"
                  >
                    취소
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  ① 버튼 · QR 이름
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="예: 하이마트앱, 이달의 기획전, 엘포인트"
                  className="w-full h-10 px-3 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm font-bold focus:outline-none focus:border-[#1B64DA]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  ② QR 코드 이미지 선택 (또는 Ctrl+V 붙여넣기)
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B64DA] hover:bg-[#1554B8] text-white text-xs font-extrabold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>갤러리 · 파일에서 QR 선택</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleUploadNewQrFile(e)}
                      className="hidden"
                    />
                  </label>
                  {newImageDataUrl && (
                    <span className="text-xs font-extrabold text-[#059669]">
                      ✓ QR 이미지 준비됨
                    </span>
                  )}
                </div>

                {newImageDataUrl && (
                  <div className="mt-3 p-3 rounded-2xl bg-white border border-[#E5E8EB] flex items-center justify-center">
                    <img
                      src={newImageDataUrl}
                      alt="추가할 QR 미리보기"
                      className="w-36 h-36 object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  ③ 안내 문구 (선택)
                </label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="예: 카메라로 스캔하시면 앱 설치/이벤트 화면으로 이동합니다"
                  className="w-full h-9 px-3 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-bold focus:outline-none focus:border-[#1B64DA]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  ④ 연결 주소 URL (선택 · 입력 시 바로 열기/링크 복사 지원)
                </label>
                <input
                  type="url"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://... (생략 가능)"
                  className="w-full h-9 px-3 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-bold focus:outline-none focus:border-[#1B64DA]"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleSaveNewQr()}
                className="w-full h-11 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-sm font-black cursor-pointer shadow-xs"
              >
                이 QR 코드 저장하기
              </button>
            </div>
          ) : activeQr ? (
            /* 선택된 QR 코드 대형 스캔 카드 */
            <div className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-4 sm:p-5 flex flex-col items-center text-center space-y-3.5">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-black">
                  고객 카메라 스캔용 QR
                </span>
                <h4 className="text-lg sm:text-xl font-black text-[#191F28] dark:text-white mt-1">
                  {activeQr.title}
                </h4>
                {activeQr.subtitle && (
                  <p className="text-xs font-semibold text-[#4E5968] dark:text-slate-400 mt-0.5 break-keep">
                    {activeQr.subtitle}
                  </p>
                )}
              </div>

              {/* 순백색 고대비 스캔 프레임 */}
              <div className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#191F28]/15 shadow-md flex items-center justify-center">
                <img
                  src={activeQr.imageDataUrl}
                  alt={`${activeQr.title} QR 코드`}
                  className="w-56 h-56 sm:w-64 sm:h-64 object-contain select-none"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* 하단 액션 바 (링크 복사 · 바로 열기 · 삭제) */}
              <div className="w-full pt-1 flex items-center justify-between gap-2 flex-wrap">
                {activeQr.linkUrl ? (
                  <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(activeQr.linkUrl || '');
                          setCopiedToast(true);
                          window.setTimeout(() => setCopiedToast(false), 2000);
                        } catch {
                          // ignore
                        }
                      }}
                      className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedToast ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#059669]" />
                          <span>링크 복사됨</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#1B64DA]" />
                          <span>링크 복사</span>
                        </>
                      )}
                    </button>

                    <a
                      href={activeQr.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-9 px-3 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>바로 열기</span>
                    </a>
                  </div>
                ) : (
                  <span className="text-[11.5px] font-bold text-[#8B95A1]">
                    스마트폰 기본 카메라로 비추면 바로 연결됩니다
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void handleDeleteQr(activeQr)}
                  className="h-9 px-3 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 hover:bg-[#FFE4E6] border border-[#FECDD3] dark:border-rose-500/30 text-[#E60012] dark:text-rose-300 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>이 QR 삭제</span>
                </button>
              </div>
            </div>
          ) : (
            /* 모든 QR이 삭제되어 비어 있는 상태 */
            <div className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-8 text-center space-y-3">
              <p className="text-sm font-extrabold text-[#4E5968] dark:text-slate-300">
                현재 등록된 QR 코드가 없습니다.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsAdding(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#1B64DA] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>새 QR 이미지 추가하기</span>
                </button>
                {builtinHidden && (
                  <button
                    type="button"
                    onClick={() => void handleRestoreBuiltin()}
                    className="px-4 py-2.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>기본 하이마트앱 QR 복원</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HimartQrManagerModal;
