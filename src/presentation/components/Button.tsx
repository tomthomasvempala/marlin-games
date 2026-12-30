import type { ButtonHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router";
import { buttonClasses, type ButtonVariant } from "./buttonStyles";

interface StyleProps {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

export function Button({
  variant,
  fullWidth,
  className = "",
  type = "button",
  ...props
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`${buttonClasses(variant, fullWidth)} ${className}`} {...props} />
  );
}

export function ButtonLink({ variant, fullWidth, className = "", ...props }: StyleProps & LinkProps) {
  return <Link className={`${buttonClasses(variant, fullWidth)} ${className}`} {...props} />;
}
