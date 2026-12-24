import type { Flat } from "#web/globe/flat.ts";
import type { Spot } from "#web/globe/sphere.ts";

const FULL = Math.PI * 2;

export type Pen = CanvasRenderingContext2D;

export const fill = (pen: Pen, color: string | CanvasGradient) => {
  pen.fillStyle = color;
  pen.fill("evenodd");
};

export const stroke = (pen: Pen, color: string, width: number) => {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
};

export const circle = (pen: Pen, { x, y }: Spot, radius: number) => {
  pen.beginPath();
  pen.arc(x, y, radius, 0, FULL);
};

export const startOf = ({ spots, length }: Flat, isBack: boolean) => {
  const at = isBack ? length - 2 : 0;
  return { x: spots[at] ?? 0, y: spots[at + 1] ?? 0 };
};

export const follow = (pen: Pen, { spots, length }: Flat, isBack: boolean) => {
  for (let step = 0; step < length; step += 2) {
    const at = isBack ? length - 2 - step : step;
    pen.lineTo(spots[at] ?? 0, spots[at + 1] ?? 0);
  }
};

export const lightOn = (pen: Pen, { x, y }: Spot, radius: number) => {
  const light = pen.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  light.addColorStop(0, "rgb(255 255 255 / 24%)");
  light.addColorStop(0.5, "rgb(255 255 255 / 0%)");
  light.addColorStop(1, "rgb(14 27 44 / 20%)");
  return light;
};
