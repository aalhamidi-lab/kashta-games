import type { ComponentProps } from "react";

import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/button.module.css";

export interface ButtonProps extends ComponentProps<"button"> {
  tone?: "salt" | "chili" | "sun" | "ink" | "mist" | "glass" | "plain";
  size?: "small" | "regular" | "big";
  isWide?: boolean;
}

export const Button = ({ tone = "salt", size = "regular", isWide = false, type, className, ...rest }: ButtonProps) => {
  const look = cx(
    styles.button,
    tone !== "salt" && styles[tone],
    size !== "regular" && styles[size],
    isWide && styles.wide,
    className
  );
  return type === "submit" ? (
    <button {...rest} type="submit" className={look} />
  ) : (
    <button {...rest} type="button" className={look} />
  );
};
