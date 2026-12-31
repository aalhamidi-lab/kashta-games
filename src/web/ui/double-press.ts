const DOUBLE_PRESS_MS = 600;
const SAME_PLACE_PX = 30;

interface Press {
  at: number;
  x: number;
  y: number;
  sheet: Element | null;
}

const pressOf = ({ timeStamp, clientX, clientY, target }: MouseEvent): Press => ({
  at: timeStamp,
  x: clientX,
  y: clientY,
  sheet: target instanceof Element ? target.closest("dialog") : null,
});

const isSecondOf = (first: Press, next: Press) =>
  next.sheet !== first.sheet &&
  next.at - first.at < DOUBLE_PRESS_MS &&
  Math.hypot(next.x - first.x, next.y - first.y) < SAME_PLACE_PX;

// why: a sheet opens under the finger, and the second tap of two quick ones would press whatever the sheet has there.
export const ignoreDoublePresses = () => {
  let last: Press | null = null;
  window.addEventListener(
    "click",
    event => {
      // why: a key press has no place on the screen, and nobody presses a key twice by mistake.
      if (event.detail === 0) return;
      const press = pressOf(event);
      const isStray = last !== null && isSecondOf(last, press);
      if (!isStray) {
        last = press;
        return;
      }
      // why: whoever keeps tapping has not looked yet, so the wait begins again with every tap.
      last = { ...press, sheet: last?.sheet ?? null };
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true }
  );
};
