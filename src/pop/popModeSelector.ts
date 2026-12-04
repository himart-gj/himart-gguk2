export type PopPrinterKind = 'subscription' | 'store';

export const POP_PRINTER_KIND_STORAGE_KEY = 'himart_active_pop_kind_v1';
export const OPEN_POP_TYPE_SELECT_MODAL_EVENT = 'himart_open_pop_type_select_modal';
export const POP_PRINTER_KIND_CHANGED_EVENT = 'himart_pop_printer_kind_changed';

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

export function openPopTypeSelectModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_POP_TYPE_SELECT_MODAL_EVENT));
}
