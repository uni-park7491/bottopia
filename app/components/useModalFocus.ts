'use client';

import { useEffect, type RefObject } from 'react';
import { activateModalFocus } from '../../lib/modal-focus';

export function useModalFocus(open: boolean, dialog: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open || !dialog.current) return;
    return activateModalFocus(dialog.current);
  }, [open, dialog]);
}
