import { useEffect, useRef, type RefObject } from 'react';

type Handler = (e: KeyboardEvent) => void;

/**
 * Open layers per key, in mount order; the last entry is the top-most one. A
 * dialog opened on top of another always mounts (and therefore registers)
 * after it, so mount order matches visual stacking order.
 */
const stacks = new Map<string, RefObject<Handler>[]>();

function handleKeydown(e: KeyboardEvent) {
  const stack = stacks.get(e.key);
  stack?.[stack.length - 1]?.current(e);
}

/**
 * Calls `handler` when `key` is pressed, but only while the calling component
 * is the top-most one registered for that key.
 *
 * The latest `handler` is always used, so callers may pass inline callbacks
 * without re-registering (and losing their stack position) on every render.
 *
 * @param key - The `KeyboardEvent.key` to listen for.
 * @param handler - Invoked with the event while this component is on top.
 */
export function useTopLayerKeydown(key: string, handler: Handler): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const stack = stacks.get(key) ?? [];
    stacks.set(key, stack);
    stack.push(handlerRef);
    window.addEventListener('keydown', handleKeydown);
    return () => {
      stack.splice(stack.lastIndexOf(handlerRef), 1);
      if ([...stacks.values()].every(entries => entries.length === 0)) {
        window.removeEventListener('keydown', handleKeydown);
      }
    };
  }, [key]);
}
