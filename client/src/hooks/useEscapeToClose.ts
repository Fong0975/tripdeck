import { useTopLayerKeydown } from './useTopLayerKeydown';

/**
 * Calls `onEscape` when Escape is pressed, but only while the calling
 * dialog is the top-most one registered through this hook. This keeps a
 * single Escape press from closing a confirmation dialog and the modal
 * underneath it at the same time.
 *
 * @param onEscape - Invoked when Escape is pressed while this dialog is on top.
 */
export function useEscapeToClose(onEscape: () => void): void {
  useTopLayerKeydown('Escape', onEscape);
}
