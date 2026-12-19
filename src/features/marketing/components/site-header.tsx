"use client";

import { ArrowRightIcon, ArrowUpRightIcon, ChevronDownIcon, MenuIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { GITHUB_REPO_URL, SITE_NAV_CTA, SITE_NAV_ITEMS, SITE_NAV_LINKS, type SiteNavGroup, type SiteNavLink } from "@/shared/lib/seo";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";
import { GithubIcon } from "@/shared/ui/github-icon";
import { MemosLockup } from "@/shared/ui/memos-lockup";

const MOBILE_NAV_ID = "site-mobile-navigation";
const DESKTOP_NAV_ITEM_CLASS =
  "inline-flex h-8 items-center gap-1 rounded-md px-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const UTILITY_LINK_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function SiteUtilityLinks() {
  return (
    <>
      <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={UTILITY_LINK_CLASS}>
        <GithubIcon aria-hidden="true" className="size-3.5 shrink-0" />
        GitHub
      </a>
      <Link href={SITE_NAV_CTA.href} prefetch={false} className={UTILITY_LINK_CLASS}>
        {SITE_NAV_CTA.name}
        <ArrowRightIcon aria-hidden="true" className="size-3.5 shrink-0" />
      </Link>
    </>
  );
}

interface MobileSiteNavLinkProps {
  item: SiteNavLink;
  pathname: string;
  activeHref: string | undefined;
}

function getActiveNavHref(pathname: string): string | undefined {
  return SITE_NAV_LINKS.filter(
    (item) => item.href.startsWith("/") && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  ).sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

function MobileSiteNavLink({ item, pathname, activeHref }: MobileSiteNavLinkProps) {
  const isCurrent = pathname === item.href;
  const isActive = activeHref === item.href;
  const className = cn(
    "flex items-start rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
    isActive && "bg-accent text-accent-foreground",
  );

  const content = (
    <>
      <span className="min-w-0">
        <span className="block font-semibold text-foreground">{item.name}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{item.description}</span>
      </span>
      {item.external ? <ArrowUpRightIcon aria-hidden="true" className="ml-auto mt-0.5 size-3.5" /> : null}
    </>
  );

  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href} prefetch={false} aria-current={isCurrent ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}

interface DesktopNavGroupProps {
  group: SiteNavGroup;
  pathname: string;
  activeHref?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Keep every dropdown link in the server HTML, even when the panel is closed.
function DesktopNavGroup({ group, pathname, activeHref, open, onOpenChange }: DesktopNavGroupProps) {
  const panelId = useId();
  const isActive = group.items.some((item) => item.href === activeHref);
  const triggerClassName = cn(
    DESKTOP_NAV_ITEM_CLASS,
    "cursor-pointer",
    open && "bg-muted text-foreground [&_svg]:rotate-180",
    isActive && "text-primary",
  );
  const triggerProps = {
    "aria-controls": panelId,
    "aria-expanded": open,
    className: triggerClassName,
    onFocus: () => onOpenChange(true),
  };
  const triggerContent = (
    <>
      {group.name}
      <ChevronDownIcon aria-hidden="true" className="size-3.5 motion-safe:transition-transform" />
    </>
  );

  return (
    <div
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") onOpenChange(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) onOpenChange(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onOpenChange(false);
      }}
    >
      {group.href ? (
        <Link href={group.href} prefetch={false} aria-current={pathname === group.href ? "page" : undefined} {...triggerProps}>
          {triggerContent}
        </Link>
      ) : (
        <button type="button" {...triggerProps} onClick={() => onOpenChange(true)}>
          {triggerContent}
        </button>
      )}
      <div id={panelId} hidden={!open} className="absolute top-full left-0 z-50 pt-2 transition-opacity duration-100 starting:opacity-0">
        <ul className="w-64 space-y-1 rounded-lg bg-popover p-1.5 text-popover-foreground shadow-md ring-1 ring-foreground/10">
          {group.items.map((item) => {
            const itemClassName = cn(
              "flex items-start gap-3 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeHref === item.href && "bg-accent",
            );
            const content = (
              <>
                <span className="min-w-0">
                  <span className="block font-semibold text-foreground">{item.name}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{item.description}</span>
                </span>
                {item.external ? <ArrowUpRightIcon aria-hidden="true" className="mt-0.5 ml-auto size-4 text-muted-foreground" /> : null}
              </>
            );

            return (
              <li key={item.href}>
                {item.external ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className={itemClassName}>
                    {content}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    prefetch={false}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={itemClassName}
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const activeHref = getActiveNavHref(pathname);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const mobileMenuOpen = openMenu === MOBILE_NAV_ID;
  const headerRef = useRef<HTMLElement>(null);

  // A route change leaves the panel covering the new page: SiteHeader lives in
  // the persistent (site) layout, so it never unmounts between navigations.
  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const trigger = headerRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]');
      // Restore keyboard focus before closing, since focusing a desktop trigger opens it.
      if (openMenu === MOBILE_NAV_ID || trigger?.parentElement?.contains(document.activeElement)) trigger?.focus();
      setOpenMenu(null);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [openMenu]);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 h-14 border-b border-border bg-background/85 backdrop-blur-lg">
      <nav className="site-container flex h-14 items-center" aria-label="Main navigation">
        <Link
          href="/"
          prefetch={false}
          className="inline-flex h-10 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <MemosLockup height={36} />
        </Link>

        <ul className="ml-5 hidden items-center gap-1 lg:flex">
          {SITE_NAV_ITEMS.map((item) => (
            <li key={item.name}>
              {"items" in item ? (
                <DesktopNavGroup
                  group={item}
                  pathname={pathname}
                  activeHref={activeHref}
                  open={openMenu === item.name}
                  onOpenChange={(open) => {
                    if (open || openMenu === item.name) setOpenMenu(open ? item.name : null);
                  }}
                />
              ) : (
                <Link
                  href={item.href}
                  prefetch={false}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(DESKTOP_NAV_ITEM_CLASS, activeHref === item.href && "text-primary")}
                >
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <SiteUtilityLinks />
        </div>

        <button
          type="button"
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "ml-auto lg:hidden")}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls={MOBILE_NAV_ID}
          aria-expanded={mobileMenuOpen}
          onClick={() => setOpenMenu(mobileMenuOpen ? null : MOBILE_NAV_ID)}
        >
          {mobileMenuOpen ? <XIcon /> : <MenuIcon />}
        </button>

        {/* Kept inside <nav> so the primary links stay in the navigation landmark
            on mobile, and always rendered so `aria-controls` resolves when closed. */}
        <div
          id={MOBILE_NAV_ID}
          hidden={!mobileMenuOpen}
          className="absolute inset-x-0 top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-b border-border bg-background/95 py-4 shadow-lg backdrop-blur-lg lg:hidden"
        >
          <div className="site-container flex flex-col gap-4">
            {SITE_NAV_ITEMS.map((item) =>
              "items" in item ? (
                <div key={item.name}>
                  <p className="px-3 pb-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">{item.name}</p>
                  <div className="flex flex-col">
                    {item.items.map((child) => (
                      <MobileSiteNavLink key={child.href} item={child} pathname={pathname} activeHref={activeHref} />
                    ))}
                  </div>
                </div>
              ) : (
                <MobileSiteNavLink key={item.href} item={item} pathname={pathname} activeHref={activeHref} />
              ),
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <SiteUtilityLinks />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
