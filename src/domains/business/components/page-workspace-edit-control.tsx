"use client";

import type { ButtonHTMLAttributes } from "react";
import { Pencil } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type EditControlSize = "sm" | "md" | "lg";

const editPulseAlwaysClass =
  "animate-edit-pulse motion-reduce:animate-none";
const editPulseOnCardHoverClass =
  "hover:animate-edit-pulse motion-reduce:hover:animate-none";
const editPulseOnParentHoverClass =
  "group-hover:animate-edit-pulse motion-reduce:group-hover:animate-none";

function editPulseOnNamedGroupHoverClass(group: string) {
  return cn(
    "animate-none",
    `group-hover/${group}:animate-edit-pulse`,
    `motion-reduce:group-hover/${group}:animate-none`,
  );
}

const editableWorkspaceRingClasses = cn(
  "hover:ring-2 hover:ring-[hsl(var(--logo-from)/0.45)]",
  "focus-visible:ring-2 focus-visible:ring-[hsl(var(--logo-from)/0.45)]",
  editPulseOnCardHoverClass,
);

/** Hover ring + pulse for editable page sections (include `group` for child edit badges). */
export function editableWorkspaceShellClasses(editable?: boolean) {
  if (!editable) return undefined;

  return cn(
    "group cursor-pointer outline-none ring-offset-2 transition-shadow",
    editableWorkspaceRingClasses,
  );
}

/**
 * Banner hover — inset ring + pulse via overlay (see globals.css); image/gradient
 * children would otherwise cover a box-shadow on the shell.
 */
export function editableWorkspaceBannerShellClasses(editable?: boolean) {
  if (!editable) return undefined;

  return cn("group editable-workspace-banner-shell cursor-pointer");
}

export function editableWorkspaceBannerOverlayClasses() {
  return "editable-workspace-banner-shell__overlay";
}

export function editableWorkspaceBannerMediaClasses() {
  return "editable-workspace-banner-shell__media";
}

/** Ring + pulse for catalogue item cards in the page editor. */
export function editableCatalogueItemShellClasses(
  editable?: boolean,
  isEditing?: boolean,
) {
  if (!editable) return undefined;

  if (isEditing) {
    return cn(
      "outline-none",
      "border-2 border-[hsl(var(--logo-from)/0.65)]",
      "ring-2 ring-inset ring-[hsl(var(--logo-from)/0.2)]",
      editPulseOnCardHoverClass,
    );
  }

  return cn(
    "outline-none transition-[border-color,box-shadow]",
    "hover:border-[hsl(var(--logo-from)/0.4)]",
    editPulseOnCardHoverClass,
    "focus-visible:border-[hsl(var(--logo-from)/0.45)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--logo-from)/0.2)]",
  );
}

function editControlClasses(
  size: EditControlSize,
  pulse: "always" | "hover" | "never",
  hoverGroup?: string,
) {
  const sizeClass =
    size === "sm"
      ? "p-1.5"
      : size === "md"
        ? "p-2"
        : "p-2.5";

  const iconClass =
    size === "sm" ? "size-3" : size === "md" ? "size-3.5" : "size-4";

  return {
    className: cn(
      "inline-flex items-center justify-center rounded-full border border-white/20 bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] font-semibold text-white shadow-[var(--shadow-logo)]",
      "outline-none",
      sizeClass,
      pulse === "always"
        ? editPulseAlwaysClass
        : pulse === "hover"
          ? hoverGroup
            ? editPulseOnNamedGroupHoverClass(hoverGroup)
            : cn("animate-none", editPulseOnParentHoverClass)
          : "animate-none",
    ),
    iconClass,
  };
}

const cornerTopPlacementClass = "absolute right-3 top-3 z-10 sm:right-4 sm:top-4";
const cornerBottomPlacementClass =
  "absolute right-3 bottom-3 z-10 sm:right-4 sm:bottom-4";

type EditCornerPlacement = "corner" | "corner-bottom";

function editCornerPlacementClass(placement: EditCornerPlacement) {
  return placement === "corner-bottom"
    ? cornerBottomPlacementClass
    : cornerTopPlacementClass;
}

type PageWorkspaceEditBadgeProps = Readonly<{
  label?: string;
  size?: EditControlSize;
  className?: string;
  placement?: "inline" | EditCornerPlacement;
}>;

/** Non-interactive edit label (parent handles click). */
export function PageWorkspaceEditBadge({
  label,
  size = "md",
  className,
  placement = "inline",
}: PageWorkspaceEditBadgeProps) {
  if (!label) return null;

  const { className: controlClass, iconClass } = editControlClasses(size, "hover");

  return (
    <span
      className={cn(
        controlClass,
        "pointer-events-none select-none",
        placement !== "inline" && editCornerPlacementClass(placement),
        className,
      )}
      aria-hidden
    >
      <Pencil className={iconClass} aria-hidden />
    </span>
  );
}

type PageWorkspaceEditButtonProps = Readonly<
  {
    label?: string;
    size?: EditControlSize;
    placement?: "inline" | EditCornerPlacement;
    stopPropagation?: boolean;
    pulse?: "always" | "hover" | "never";
    /** When `pulse` is `hover`, scope to `group-hover/<name>` on the card (not page-level `group`). */
    pulseGroup?: string;
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">
>;

/** Standalone edit control with click handler. */
export function PageWorkspaceEditButton({
  label,
  size = "md",
  className,
  placement = "corner",
  stopPropagation = false,
  pulse = "hover",
  pulseGroup,
  onClick,
  type = "button",
  "aria-label": ariaLabel,
  ...props
}: PageWorkspaceEditButtonProps) {
  if (!label) return null;

  const { className: controlClass, iconClass } = editControlClasses(
    size,
    pulse,
    pulseGroup,
  );

  return (
    <button
      type={type}
      onClick={(event) => {
        if (stopPropagation) event.stopPropagation();
        onClick?.(event);
      }}
      className={cn(
        controlClass,
        "cursor-pointer transition-[filter,box-shadow,transform] hover:brightness-[1.04] hover:shadow-[var(--shadow-logo-hover)] active:scale-[0.99]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--logo-from)/0.45)] focus-visible:ring-offset-2 focus-visible:ring-offset-white",
        placement !== "inline" && editCornerPlacementClass(placement),
        className,
      )}
      aria-label={ariaLabel ?? label}
      {...props}
    >
      <Pencil className={iconClass} aria-hidden />
    </button>
  );
}
