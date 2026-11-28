import Link from "next/link";
import type { ReactNode } from "react";

export interface ActionProps {
  href?: string;
  children: ReactNode;
  variant?: "primary" | "quiet";
  onClick?: () => void;
}

/** Renders a routed link when href is present, otherwise a real button. */
export function Action({
  href,
  children,
  variant = "quiet",
  onClick,
}: ActionProps) {
  const className = `field-action field-action--${variant}`;
  if (href) {
    return (
      <Link href={href} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={onClick}>
      {children}
    </button>
  );
}
