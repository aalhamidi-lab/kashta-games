import { useMemo } from "react";
import { encode } from "uqr";

const pathOf = (text: string) => {
  const { data, size } = encode(text, { ecc: "M", border: 0 });
  const path = data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return { path, size };
};

interface QrCodeProps {
  text: string;
  label: string;
  className?: string | undefined;
}

export const QrCode = ({ text, label, className }: QrCodeProps) => {
  const { path, size } = useMemo(() => pathOf(text), [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      className={className}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
};
