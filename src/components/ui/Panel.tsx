import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

export type PanelProps<E extends ElementType> = {
  children: ReactNode;
  className?: string;
  as?: E;
} & Omit<ComponentPropsWithoutRef<E>, "children" | "className" | "as">;

/** Restrained bordered container; semantic element is caller-controlled. */
export function Panel<E extends ElementType = "section">({
  as,
  children,
  className = "",
  ...rest
}: PanelProps<E>) {
  const Tag = (as ?? "section") as ElementType;
  return (
    <Tag
      className={`field-panel${className ? ` ${className}` : ""}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
