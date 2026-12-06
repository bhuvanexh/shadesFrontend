import { useEffect } from 'react';

// The phone keyboard (Phase 38c). iOS Safari, and Chrome on Android by default, don't shrink the
// page when the keyboard opens: it covers the bottom of the screen, where our sheets sit. This
// writes two CSS variables on <html> from the VisualViewport API:
//   --kb   how much of the screen the keyboard covers (0 when it's closed, and on desktop)
//   --vvh  the height still visible
// so sheets can sit on top of the keyboard (noir.css). It also scrolls a field that gets focus
// inside a panel into view once the keyboard has opened (the shade picker then keeps its
// suggestions on screen itself).

/** Pure: keyboard overlap in px from window and visual viewport sizes. */
export const keyboardInset = ({ innerHeight, vvHeight, vvOffsetTop }) =>
  Math.max(0, Math.round(innerHeight - (vvHeight + vvOffsetTop)));

const FIELD = 'input:not([type=checkbox]):not([type=radio]), textarea, select';
// What to bring into view around a field: its whole control.
const BOX = '.base-composer, .shade-picker, label';

const useKeyboardInset = () =>
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const kb = keyboardInset({
          innerHeight: window.innerHeight,
          vvHeight: vv.height,
          vvOffsetTop: vv.offsetTop,
        });
        root.style.setProperty('--kb', `${kb}px`);
        root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
        root.dataset.keyboard = kb > 80 ? 'open' : 'closed';
      });
    };
    let focusTimer = 0;
    const onFocus = (event) => {
      const field = event.target;
      if (!(field instanceof Element) || !field.matches(FIELD)) return;
      if (!field.closest('.shell-panel')) return;
      // Wait for the keyboard to finish opening (and the sheet to move), then bring the field up.
      window.clearTimeout(focusTimer);
      // The whole control, not just the text box: the chat box's send row, a picker, a label.
      const target = field.closest(BOX) || field;
      focusTimer = window.setTimeout(
        () => target.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
        350,
      );
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    document.addEventListener('focusin', onFocus);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(focusTimer);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      document.removeEventListener('focusin', onFocus);
    };
  }, []);

export default useKeyboardInset;
