"use client";

import Link from "next/link";
import { useField } from "@/components/field-provider";
import { site } from "@/data/site";

/** Persistent instrument header: identity at left, route index at right. */
export function Header() {
  const { state } = useField();

  return (
    <header className="field-header">
      <Link
        href="/"
        className="field-header__brand"
        aria-label="HBK / FIELD SYSTEM — return to observation field"
      >
        <span className="field-header__mark" aria-hidden="true" />
        <span>HBK / FIELD SYSTEM</span>
      </Link>

      <nav className="field-header__nav" aria-label="Primary navigation">
        {site.nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="field-header__link"
            aria-current={state.section === item.section ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
