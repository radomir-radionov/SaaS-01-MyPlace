"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import {
  hasOwnerNavAccess,
  isBrowseShellUser,
} from "@/domains/auth/user-role";
import { AccountBannedBanner } from "@/domains/auth/components/account-banned-banner";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import {
  DashboardEducationDialog,
  EDUCATION_NAV_HREF,
} from "@/domains/business/components/dashboard-education-dialog";
import { DashboardSidebarAuth } from "@/domains/business/components/dashboard-sidebar-auth";
import { DashboardWorkspaceProvider } from "@/domains/business/components/dashboard-workspace-context";
import { SiteLegalFooter } from "@/domains/marketing/components/site-legal-footer";
import { HomeMobileChromeProvider } from "@/domains/marketing/components/home-mobile-chrome-context";
import { AppLogo } from "@/shared/components/app-logo";
import { isProtectedPath } from "@/shared/i18n/auth-paths";
import { useHasHydrated } from "@/shared/lib/use-has-hydrated";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import {
  GraduationCap,
  Home,
  Info,
  Menu,
  Settings,
  Files,
  User,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/shared/components/ui/sheet";

const dashboardNavButtonClass = (
  isActive: boolean,
  options?: { extra?: string; orientation?: "vertical" | "horizontal" },
) =>
  cn(
    "dashboard-nav-link",
    options?.orientation === "horizontal" && "dashboard-nav-horizontal",
    options?.extra,
    isActive ? "dashboard-nav-active" : "dashboard-nav-idle",
  );

type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type DashboardNavSection = {
  id: "activity" | "workspace" | "account";
  label: string;
  items: DashboardNavItem[];
};

function isSellerOnlyPath(pathname: string): boolean {
  return (
    pathname === "/your-page" ||
    pathname === "/pages" ||
    pathname.startsWith("/pages/")
  );
}

/** `/pages/[slug]` editor — sticky toolbar + preview scroll. */
function isPageEditorWorkspace(pathname: string): boolean {
  return pathname.startsWith("/pages/") && pathname.length > "/pages/".length;
}

function isFullHeightWorkspace(pathname: string): boolean {
  return isPageEditorWorkspace(pathname);
}

function isDashboardNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
  return false;
}

function compactNavSections(
  sections: readonly DashboardNavSection[],
): DashboardNavSection[] {
  return sections.filter((section) => section.items.length > 0);
}

function browseShellNavSections(
  t: ReturnType<typeof useTranslations<"dashboard">>,
  tCommon: ReturnType<typeof useTranslations<"common">>,
  options: Readonly<{
    showProfile: boolean;
    showPages: boolean;
    showEducationNav: boolean;
  }>,
): DashboardNavSection[] {
  const items: DashboardNavItem[] = [
    { href: "/", label: tCommon("nav.home"), icon: Home },
  ];

  if (options.showPages) {
    items.push({
      href: "/pages",
      label: t("layout.pages"),
      icon: Files,
    });
  }

  // Signed-in account links live in the user menu.
  if (!options.showProfile) {
    items.push({ href: "/about", label: tCommon("nav.about"), icon: Info });
    if (options.showEducationNav) {
      items.push({
        href: EDUCATION_NAV_HREF,
        label: t("layout.education"),
        icon: GraduationCap,
      });
    }
    items.push({
      href: "/settings",
      label: t("layout.settings"),
      icon: Settings,
    });
  }

  return compactNavSections([
    {
      id: "activity",
      label: "",
      items,
    },
  ]);
}

function DashboardNavItem({
  item,
  isActive,
  orientation = "vertical",
  onNavigate,
  onEducationClick,
}: Readonly<{
  item: DashboardNavItem;
  isActive: boolean;
  orientation?: "vertical" | "horizontal";
  onNavigate?: () => void;
  onEducationClick?: () => void;
}>) {
  const Icon = item.icon;
  const isEducationItem = item.href === EDUCATION_NAV_HREF;
  const isHorizontal = orientation === "horizontal";

  function handleEducationClick() {
    onEducationClick?.();
    onNavigate?.();
  }

  const navButtonClassName = dashboardNavButtonClass(isActive, {
    orientation,
    extra: isHorizontal
      ? "h-8 shrink-0 justify-center gap-1.5 px-3.5 text-sm"
      : "h-9 w-full min-w-0 justify-start gap-2 overflow-hidden px-3",
  });

  const content = (
    <>
      <Icon
        className="size-5 shrink-0 transition-all duration-200 ease-out"
        strokeWidth={isActive ? 2.5 : 1.75}
        aria-hidden
      />
      <span
        className={cn(
          "truncate transition-colors duration-200 ease-out",
          isActive ? "font-semibold" : "font-normal",
        )}
      >
        {item.label}
      </span>
    </>
  );

  if (isEducationItem) {
    return (
      <Button
        type="button"
        variant="ghost"
        className={navButtonClassName}
        onClick={handleEducationClick}
        data-cy="nav-link"
        data-nav-href={item.href}
      >
        {content}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className={navButtonClassName}
      asChild
      aria-current={isActive ? "page" : undefined}
    >
      <Link
        href={item.href}
        prefetch={false}
        onClick={onNavigate}
        data-cy="nav-link"
        data-nav-href={item.href}
      >
        {content}
      </Link>
    </Button>
  );
}

function DashboardNavSectionBlock({
  section,
  pathname,
  orientation = "vertical",
  onNavigate,
  onEducationClick,
}: Readonly<{
  section: DashboardNavSection;
  pathname: string;
  orientation?: "vertical" | "horizontal";
  onNavigate?: () => void;
  onEducationClick?: () => void;
}>) {
  const router = useRouter();
  const t = useTranslations("dashboard");
  const hasLabel = section.label.trim().length > 0;
  const isHorizontal = orientation === "horizontal";

  if (isHorizontal && section.items.length > 0) {
    const activeItem =
      section.items.find((item) => isDashboardNavActive(pathname, item.href)) ??
      section.items[0];
    const activeValue = activeItem.href;

    return (
      <SegmentedControl
        value={activeValue}
        onChange={(href) => {
          const item = section.items.find((entry) => entry.href === href);
          if (!item) return;

          if (item.href === EDUCATION_NAV_HREF) {
            onEducationClick?.();
            onNavigate?.();
            return;
          }

          router.push(href);
          onNavigate?.();
        }}
        options={section.items.map((item) => {
          const Icon = item.icon;
          return {
            value: item.href,
            ariaLabel: item.label,
            label: (
              <span className="inline-flex max-w-full items-center justify-center gap-1.5">
                <Icon className="size-[1.125rem] shrink-0" aria-hidden />
                <span className="truncate">{item.label}</span>
              </span>
            ),
          };
        })}
        ariaLabel={section.label.trim() || t("layout.menuSheetLabel")}
        className="w-fit max-w-full"
        size="md"
        controlClassName="dashboard-header-segmented-control border border-border/60 bg-muted/50 shadow-none"
      />
    );
  }

  return (
    <div className={isHorizontal ? "contents" : "space-y-2"}>
      {!isHorizontal && hasLabel ? (
        <p className="px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {section.label}
        </p>
      ) : null}
      <div className={isHorizontal ? "dashboard-nav-segment" : "space-y-1"}>
        {section.items.map((item) => {
          const isActive = isDashboardNavActive(pathname, item.href);
          return (
            <DashboardNavItem
              key={item.href}
              item={item}
              isActive={isActive}
              orientation={orientation}
              onNavigate={onNavigate}
              onEducationClick={onEducationClick}
            />
          );
        })}
      </div>
    </div>
  );
}

function DashboardLayoutInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const showOwnerMyPage = hasOwnerNavAccess(user);
  const isBrowseShell = user == null || isBrowseShellUser(user);
  const onHomePage = pathname === "/";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [educationOpen, setEducationOpen] = useState(false);
  const hasHydrated = useHasHydrated();

  useEffect(() => {
    if (sessionLoading) return;

    if (isBrowseShell) {
      if (isSellerOnlyPath(pathname) && !showOwnerMyPage) {
        router.replace("/");
        return;
      }
      if (!user && isProtectedPath(pathname)) {
        router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
        return;
      }
      return;
    }
  }, [
    sessionLoading,
    isBrowseShell,
    pathname,
    router,
    showOwnerMyPage,
    user,
  ]);

  const navSections = useMemo((): DashboardNavSection[] => {
    if (isBrowseShell) {
      return browseShellNavSections(t, tCommon, {
        showProfile: !sessionLoading && user != null,
        showPages: !sessionLoading && showOwnerMyPage,
        showEducationNav: !sessionLoading && user == null,
      });
    }

    const activityItems: DashboardNavItem[] = [
      { href: "/", label: tCommon("nav.home"), icon: Home },
    ];
    const workspaceItems: DashboardNavItem[] = [];

    if (showOwnerMyPage) {
      workspaceItems.push({
        href: "/pages",
        label: t("layout.pages"),
        icon: Files,
      });
    }

    return compactNavSections([
      {
        id: "activity",
        label: t("layout.navSections.activity"),
        items: activityItems,
      },
      {
        id: "workspace",
        label: t("layout.navSections.workspace"),
        items: workspaceItems,
      },
      {
        id: "account",
        label: t("layout.navSections.account"),
        items: [
          {
            href: "/profile",
            label: t("layout.profile"),
            icon: User,
          },
          {
            href: "/settings",
            label: t("layout.settings"),
            icon: Settings,
          },
          { href: "/about", label: tCommon("nav.about"), icon: Info },
        ],
      },
    ]);
  }, [isBrowseShell, showOwnerMyPage, user, sessionLoading, t, tCommon]);

  const closeMobileNav = () => setMobileNavOpen(false);

  const mobileMenuButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative size-8 text-muted-foreground hover:text-foreground [&_svg]:size-5"
      aria-label={t("layout.openMenu")}
    >
      <Menu className="size-5" strokeWidth={2} />
    </Button>
  );

  const mobileNavSheet = hasHydrated ? (
    <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <SheetTrigger asChild>{mobileMenuButton}</SheetTrigger>
      <SheetContent
        className="w-[min(calc(100vw-1.5rem),20rem)] sm:w-[24rem]"
        aria-label={t("layout.menuSheetLabel")}
      >
        <div className="mt-8 flex flex-col gap-4">
          <DashboardSidebarAuth
            onNavigate={closeMobileNav}
            onAfterSignOut={closeMobileNav}
          />
          <div className="flex flex-col gap-2">
            {navSections.map((section) => (
              <DashboardNavSectionBlock
                key={section.id}
                section={section}
                pathname={pathname}
                onNavigate={closeMobileNav}
                onEducationClick={() => setEducationOpen(true)}
              />
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  ) : (
    mobileMenuButton
  );

  const pageContent = (
    <>
      <AccountBannedBanner />
      {children}
    </>
  );

  const mainContentPadding = cn(
    "mx-auto w-full max-w-none",
    isPageEditorWorkspace(pathname)
      ? "flex min-h-0 flex-1 flex-col px-3 pb-4 pt-0 sm:px-4 md:px-5 md:pb-6 md:pt-0 lg:px-6"
      : onHomePage
        ? "flex-1 px-3 pb-4 pt-0 sm:px-4 lg:px-5 lg:pb-6"
        : "flex-1 px-3 py-4 sm:px-4 md:px-5 md:py-6 lg:px-6",
  );

  const stickyShellHeader =
    pathname === "/profile" ||
    pathname === "/about" ||
    pathname === "/privacy" ||
    pathname === "/terms";

  const shellHeader = (
    <header
      data-shell-header=""
      className={cn(
        "shrink-0 border-b border-border bg-card",
        // Home below lg uses a single logo+search bar via HomeMobileChromeProvider.
        onHomePage && "hidden lg:block",
        stickyShellHeader && "sticky top-0 z-30",
      )}
    >
      <div className="mx-auto grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 sm:px-4 md:px-5 lg:px-6">
        <div className="min-w-0 justify-self-start">
          <AppLogo
            showLabel
            className="min-w-0 shrink-0 justify-start"
            iconWrapperClassName="flex size-8 items-center justify-center sm:size-9"
          />
        </div>
        <nav
          className="hidden items-center justify-center gap-2 lg:flex"
          aria-label={t("layout.menuSheetLabel")}
        >
          {navSections.map((section) => (
            <DashboardNavSectionBlock
              key={section.id}
              section={section}
              pathname={pathname}
              orientation="horizontal"
              onEducationClick={() => setEducationOpen(true)}
            />
          ))}
        </nav>
        <div className="col-start-3 flex shrink-0 items-center justify-end gap-2 justify-self-end">
          <div className="hidden lg:block">
            <DashboardSidebarAuth variant="header" />
          </div>
          {/* Home below lg mounts the sheet in the unified search chrome instead. */}
          {onHomePage ? null : <div className="lg:hidden">{mobileNavSheet}</div>}
        </div>
      </div>
    </header>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/30">
      {shellHeader}

      <main
        className={cn(
          "min-w-0 flex-1",
          isFullHeightWorkspace(pathname)
            ? "flex h-[calc(100svh-4rem)] max-h-[calc(100svh-4rem)] min-h-0 flex-col overflow-hidden"
            : "flex min-h-0 flex-col",
        )}
      >
        {onHomePage ? (
          <HomeMobileChromeProvider menuSlot={mobileNavSheet}>
            <div className={mainContentPadding}>{pageContent}</div>
          </HomeMobileChromeProvider>
        ) : (
          <div className={mainContentPadding}>{pageContent}</div>
        )}
        {!isFullHeightWorkspace(pathname) ? (
          <SiteLegalFooter compact className="mt-auto shrink-0" />
        ) : null}
      </main>

      <DashboardEducationDialog
        open={educationOpen}
        onOpenChange={setEducationOpen}
      />
    </div>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardWorkspaceProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </DashboardWorkspaceProvider>
  );
}
