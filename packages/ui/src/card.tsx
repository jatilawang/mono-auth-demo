import type { HTMLAttributeAnchorTarget, JSX, ReactNode } from "react";

export function Card({
  className,
  title,
  children,
  href,
  rel,
  target = "_blank",
}: {
  children: ReactNode;
  className?: string;
  href: string;
  rel?: string;
  target?: HTMLAttributeAnchorTarget;
  title: string;
}): JSX.Element {
  const resolvedRel =
    target === "_blank" ? (rel ?? "noopener noreferrer") : rel;

  return (
    <a className={className} href={href} rel={resolvedRel} target={target}>
      <h2>
        {title} <span>-&gt;</span>
      </h2>
      <p>{children}</p>
    </a>
  );
}
