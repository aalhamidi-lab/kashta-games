// what: moves the row, and never the page, until the newest result shows. A name that shows already stays where it is.
export const bringInSight = (one: HTMLElement | null) => {
  const row = one?.parentElement;
  if (!row) return;
  const hidden = one.getBoundingClientRect().left - row.getBoundingClientRect().left;
  if (hidden < 0) row.scrollBy({ left: hidden, behavior: "smooth" });
};
