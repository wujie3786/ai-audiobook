"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import type { SiteConfig } from "@/lib/site-config";
import siteConfig from "@/lib/site-config.json";
import { Header, Footer } from "@/components/Layout";

type HeaderLink = { label?: string; href?: string };

/**
 * The shared chrome: the brand on the left, the site's short nav in the
 * middle, the account area on the right; the footer's groups and the
 * footer note underneath. The platform checks this file's exports, so it
 * keeps SiteHeader and SiteFooter with optional config props.
 */
export function SiteHeader({
  config = siteConfig as unknown as SiteConfig,
  currentPath,
}: {
  config?: SiteConfig;
  locales?: unknown[];
  currentLocale?: string;
  currentPath?: string;
} = {}) {
  const pathname = usePathname() || currentPath || "/";
  const nav = (config.nav ?? []) as HeaderLink[];
  const links: ReactNode[] = nav
    .filter((item) => item?.label && item?.href)
    .map((item) => {
      const href = item.href as string;
      const current = pathname === href || (href !== "/" && pathname.startsWith(href));
      return (
        <Link key={href} href={href} aria-current={current ? "page" : undefined}>
          {item.label}
        </Link>
      );
    });

  const brand = config.brandLogo ? (
    <Link href="/" className="ss-brand" aria-label={config.brandName}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="brand-logo" src={config.brandLogo} alt={config.brandName} />
    </Link>
  ) : (
    <Link href="/">{config.brandName}</Link>
  );

  // Free-first launch: the site shows no sign-in and no checkout control
  // (build's free_first_entry_points rule). AccountArea comes back when the
  // owner connects sign-in and payments.
  // The skip link is the first focusable element so the first Tab reaches it,
  // not the brand's home link; app/frame.css styles a:has(+ header).ss-skip.
  return (
    <>
      <a className="ss-skip skip-link" href="#main">
        Skip to main content
      </a>
      <Header brand={brand} links={links} />
    </>
  );
}

export function SiteFooter({ config = siteConfig as unknown as SiteConfig }: { config?: SiteConfig } = {}) {
  const groups = (config.footerGroups ?? []) as { title?: string; links?: HeaderLink[] }[];
  return (
    <Footer smallprint={config.footerNote}>
      {groups.map((group, index) => (
        <nav key={group.title ?? index} aria-label={group.title ?? undefined}>
          {group.title ? <strong>{group.title}</strong> : null}
          {(group.links ?? [])
            .filter((link) => link?.label && link?.href)
            .map((link) => (
              <Link key={link.href as string} href={link.href as string}>
                {link.label}
              </Link>
            ))}
        </nav>
      ))}
    </Footer>
  );
}
