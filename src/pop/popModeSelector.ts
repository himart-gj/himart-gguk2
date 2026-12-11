export type PopPrinterKind = 'subscription' | 'store';

export const POP_PRINTER_KIND_STORAGE_KEY = 'himart_active_pop_kind_v1';
export const STORE_POP_HUB_REQUEST_KEY = 'himart_store_pop_open_hub_v1';
export const OPEN_POP_TYPE_SELECT_MODAL_EVENT = 'himart_open_pop_type_select_modal';
export const POP_PRINTER_KIND_CHANGED_EVENT = 'himart_pop_printer_kind_changed';
export const OPEN_STORE_POP_HUB_EVENT = 'himart_open_store_pop_hub_v1';

export function getStoredPopPrinterKind(): PopPrinterKind {
  if (typeof window === 'undefined') return 'subscription';
  try {
    const raw = localStorage.getItem(POP_PRINTER_KIND_STORAGE_KEY);
    if (raw === 'store' || raw === 'display') {
      return 'store';
    }
    if (raw === 'subscription') {
      return 'subscription';
    }
  } catch {
    // ignore storage errors
  }
  return 'subscription';
}

export function setStoredPopPrinterKind(kind: PopPrinterKind): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(POP_PRINTER_KIND_STORAGE_KEY, kind);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent<{ kind: PopPrinterKind }>(POP_PRINTER_KIND_CHANGED_EVENT, {
      detail: { kind },
    })
  );
}

export function requestOpenStorePopHub(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(STORE_POP_HUB_REQUEST_KEY, '1');
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(OPEN_STORE_POP_HUB_EVENT));
}

export function consumeOpenStorePopHubRequest(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const flag = sessionStorage.getItem(STORE_POP_HUB_REQUEST_KEY);
    if (flag === '1') {
      sessionStorage.removeItem(STORE_POP_HUB_REQUEST_KEY);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function openPopTypeSelectModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_POP_TYPE_SELECT_MODAL_EVENT));
}
