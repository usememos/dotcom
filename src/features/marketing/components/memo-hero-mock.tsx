import {
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  EllipsisIcon,
  HashIcon,
  LibraryIcon,
  ListTodoIcon,
  MapIcon,
  SearchIcon,
} from "lucide-react";
import { Fragment } from "react";
import styles from "@/features/marketing/components/home-hero.module.css";
import { MemoCard } from "@/features/marketing/components/memo-card";
import { MemoComposer } from "@/features/marketing/components/memo-composer";
import { MemoHeroCalendar } from "@/features/marketing/components/memo-hero-calendar";
import { MemoHeroContent } from "@/features/marketing/components/memo-hero-content";
import { MemoHeroSponsors } from "@/features/marketing/components/memo-hero-sponsors";
import { HOME_MEMOS, HOME_TAGS } from "@/features/marketing/data/home-memos";
import { MemosLockup } from "@/shared/ui/memos-lockup";

const SIDEBAR_ROW_CLASS = "flex h-[22px] w-full min-w-0 items-center gap-1.5 rounded-[6px] px-1.5 text-[10px]";
const NAV_ICON_CLASS = "flex size-[22px] shrink-0 items-center justify-center text-[var(--mock-nav-icon)]";

/** The product's section heading: a sentence-case label with its menu at the end of the row. */
function SidebarSectionHeader({ label }: { label: string }) {
  return (
    <div className="mb-0.5 flex h-4 items-center justify-between px-1.5">
      <p className="text-[8.5px] font-medium text-[var(--mock-section-heading)]">{label}</p>
      <EllipsisIcon className="size-3 shrink-0 text-[var(--mock-section-heading)]" strokeWidth={1.8} />
    </div>
  );
}

function SidebarHeader() {
  return (
    <div className="flex h-9 shrink-0 items-center gap-1.5 px-3">
      <MemosLockup height={24} label="" className="text-[var(--mock-lockup)]" />
      <ChevronsUpDownIcon className="size-2.5 text-[var(--mock-switcher)]" strokeWidth={1.8} />
    </div>
  );
}

function GlobalNav() {
  return (
    <div className="flex h-7 items-center gap-0.5 px-3">
      <span className="flex h-[22px] shrink-0 items-center gap-1.5 rounded-[6px] bg-[var(--mock-selected)] px-1.5 text-[10px] font-medium text-[var(--mock-ink)]">
        <LibraryIcon className="size-3.5 shrink-0" strokeWidth={1.8} />
        Timeline
        <ChevronDownIcon className="size-2.5 shrink-0 text-[var(--mock-nav-chevron)]" strokeWidth={1.8} />
      </span>
      {/* The product's Calendar and Map scopes sit beside Timeline; Search keeps the far edge. */}
      <span className={NAV_ICON_CLASS}>
        <CalendarDaysIcon className="size-3.5" strokeWidth={1.8} />
      </span>
      <span className={NAV_ICON_CLASS}>
        <MapIcon className="size-3.5" strokeWidth={1.8} />
      </span>
      <span className={`${NAV_ICON_CLASS} ms-auto`}>
        <SearchIcon className="size-3.5" strokeWidth={1.8} />
      </span>
    </div>
  );
}

function ViewsSection() {
  return (
    <section>
      <SidebarSectionHeader label="Views" />
      <span className={`${SIDEBAR_ROW_CLASS} text-[var(--mock-view-ink)]`}>
        <ListTodoIcon className="size-3.5 shrink-0 text-[var(--mock-view-icon)]" strokeWidth={1.8} />
        Unfinished tasks
      </span>
    </section>
  );
}

function TagsSection() {
  return (
    <section>
      <SidebarSectionHeader label="Tags" />
      <div className="flex flex-col gap-0.5">
        {/* Every tag is listed, as in the product; the sidebar fades out whatever does not fit. */}
        {HOME_TAGS.map((item) => {
          const parts = item.tag.split("/");
          return (
            <span key={item.tag} className={`${SIDEBAR_ROW_CLASS} text-[var(--mock-tag-row-ink)]`}>
              <HashIcon className="size-[11px] shrink-0 text-[var(--mock-tag-row-icon)]" strokeWidth={1.8} />
              <span className="min-w-0 flex-1 truncate">
                {/* A nested tag shows its parents quieter than its own name. */}
                {parts.slice(0, -1).map((parent) => (
                  <Fragment key={parent}>
                    <span className="text-[var(--mock-tag-row-icon)]">{parent}</span>
                    <span className="px-0.5 text-[var(--mock-tag-count)]">/</span>
                  </Fragment>
                ))}
                {parts.at(-1)}
              </span>
              <span className="text-[8px] tabular-nums text-[var(--mock-tag-count)]">{item.count}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

function AppSidebar() {
  return (
    <aside aria-hidden="true" className="hidden min-h-0 flex-col border-r border-[var(--mock-border)] bg-[var(--mock-sidebar)] @xl:flex">
      <SidebarHeader />
      <GlobalNav />
      <div className="mx-3 mt-1.5 border-t border-[var(--mock-border)]" />
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-clip px-3 py-2 [mask-image:linear-gradient(to_top,transparent,black_2.5rem)] [&>section]:shrink-0">
        <MemoHeroCalendar />
        <ViewsSection />
        <TagsSection />
      </div>
    </aside>
  );
}

function Timeline() {
  return (
    <div className={styles.memoFeed} data-testid="memo-feed">
      {HOME_MEMOS.map((memo) => (
        <MemoCard key={memo.id} memo={memo} anchored menu={false}>
          {memo.kind === "sponsors" ? <MemoHeroSponsors /> : null}
        </MemoCard>
      ))}
    </div>
  );
}

export function MemoHeroMock() {
  return (
    <div className={`@container ${styles.mock}`} data-testid="memo-hero-mock">
      <h2 className="sr-only">An example week in Memos</h2>
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_30px_80px_rgba(24,24,27,0.14)] dark:border-white/12 dark:bg-zinc-900 dark:shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
        <div
          aria-hidden="true"
          className="flex h-10 items-center gap-3 border-b border-stone-200 bg-white px-3.5 dark:border-white/10 dark:bg-zinc-950"
        >
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex h-5 min-w-0 flex-1 items-center justify-center rounded-[6px] bg-stone-100 px-3 text-[9px] text-zinc-500 dark:bg-white/7 dark:text-zinc-400">
            memos.example.com
          </div>
        </div>

        {/* At 36rem the preview can fit the 12rem calendar and still leave 24rem for the timeline. */}
        <div className="grid h-[23rem] grid-cols-1 grid-rows-[minmax(0,1fr)] bg-[var(--mock-canvas)] md:h-[29rem] @xl:grid-cols-[12rem_minmax(0,1fr)]">
          <AppSidebar />
          <MemoHeroContent>
            <div aria-hidden="true" className="shrink-0">
              <MemoComposer />
            </div>
            <Timeline />
          </MemoHeroContent>
        </div>
      </div>
    </div>
  );
}
