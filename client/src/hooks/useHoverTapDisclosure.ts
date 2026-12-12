import {
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * Whether the click landed on the area itself rather than on a control inside
 * it, or in a portal (which bubbles through React but is not a DOM child).
 */
function isAreaClick({ currentTarget, target }: MouseEvent<HTMLElement>) {
  const element = target as Element;
  return currentTarget.contains(element) && !element.closest('button, a');
}

/**
 * Expand state of an area that opens on mouse hover and toggles on tap. Touch
 * devices have no hover, so tapping or scrolling outside the boundary also
 * collapses it.
 *
 * @returns `expanded`, a `toggle` for separate controls, the `triggerProps` to
 * spread on the hoverable/tappable area, and the `boundaryProps` to spread on
 * the element enclosing that area and its controls.
 */
export default function useHoverTapDisclosure() {
  const [expanded, setExpanded] = useState(false);
  const lastPointerType = useRef('mouse');
  const pressedInside = useRef(false);

  const toggle = () => setExpanded(value => !value);

  const setOnHover = (event: PointerEvent, value: boolean) => {
    if (event.pointerType === 'mouse') {
      setExpanded(value);
    }
  };

  useEffect(() => {
    if (!expanded) {
      return;
    }

    let pressedByMouse = true;
    // Capture on `document` runs before React's handlers, so `boundaryProps`
    // can then claim the press, including one inside a portal.
    const handlePress = (event: globalThis.PointerEvent) => {
      pressedByMouse = event.pointerType === 'mouse';
      pressedInside.current = false;
    };
    // `click` rather than the press itself, so that scrolling does not collapse.
    const handleTap = () => {
      if (!pressedByMouse && !pressedInside.current) {
        setExpanded(false);
      }
    };

    // A finger drag rather than `scroll`, which layout changes also fire.
    const handleDrag = () => {
      if (!pressedInside.current) {
        setExpanded(false);
      }
    };

    document.addEventListener('pointerdown', handlePress, true);
    document.addEventListener('click', handleTap, true);
    document.addEventListener('touchmove', handleDrag, true);
    return () => {
      document.removeEventListener('pointerdown', handlePress, true);
      document.removeEventListener('click', handleTap, true);
      document.removeEventListener('touchmove', handleDrag, true);
    };
  }, [expanded]);

  const boundaryProps: HTMLAttributes<HTMLElement> = {
    onPointerDownCapture: () => {
      pressedInside.current = true;
    },
  };

  const triggerProps: HTMLAttributes<HTMLElement> = {
    onPointerEnter: event => setOnHover(event, true),
    onPointerLeave: event => setOnHover(event, false),
    onPointerDown: event => {
      lastPointerType.current = event.pointerType;
    },
    onClick: event => {
      if (lastPointerType.current !== 'mouse' && isAreaClick(event)) {
        toggle();
      }
    },
  };

  return { expanded, toggle, triggerProps, boundaryProps };
}
