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

/** Hover ring + pulse for editable page sections (include `group` for child edit badges). */
export function editableWorkspaceShellClasses(editable?: boolean) {
  if (!editable) return undefined;

  return cn(
    "group cursor-pointer outline-none ring-offset-2 transition-shadow",
    "hover:ring-2 hover:ring-[hsl(var(--logo-from)/0.45)]",
    "focus-visible:ring-2 focus-visible:ring-[hsl(var(--logo-from)/0.45)]",
    editPulseOnCardHoverClass,
  );
}

/** Ring + pulse for catalogue item cards in the page editor. */
export function editableCatalogueItemShellClasses(
  editable?: boolean,
  isEditing?: boolean,
) {
  if (!editable) return undefined;

  if (isEditing) {
    return cn(
      "outline-none ring-offset-2 transition-shadow",
      "border-[hsl(var(--logo-from))] ring-2 ring-[hsl(var(--logo-from)/0.45)]",
      "focus-visible:ring-2 focus-visible:ring-[hsl(var(--logo-from)/0.45)]",
      editPulseAlwaysClass,
    );
  }

  return cn(
    "outline-none ring-offset-2 transition-shadow",
    "hover:border-[hsl(var(--logo-from))] hover:ring-2 hover:ring-[hsl(var(--logo-from)/0.45)]",
    "focus-visible:ring-2 focus-visible:ring-[hsl(var(--logo-from)/0.45)]",
    editPulseOnCardHoverClass,
  );
}

function editControlClasses(
  size: EditControlSize,
  pulse: "always" | "hover",
) {
  const sizeClass =
    size === "sm"
      ? "gap-1 px-2 py-1 text-[10px]"
      : size === "md"
        ? "gap-1.5 px-3.5 py-2 text-xs"
        : "gap-2 px-4 py-2 text-sm";

  const iconClass =
    size === "sm" ? "size-3" : size === "md" ? "size-3.5" : "size-4";

  return {
    className: cn(
      "inline-flex items-center rounded-full border border-white/20 bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] font-semibold text-white shadow-[var(--shadow-logo)]",
      "outline-none",
      sizeClass,
      pulse === "always" ? editPulseAlwaysClass : editPulseOnParentHoverClass,
    ),
    iconClass,
  };
}

const cornerPlacementClass = "absolute right-4 top-4 z-10";

type PageWorkspaceEditBadgeProps = Readonly<{
  label?: string;
  size?: EditControlSize;
  className?: string;
  placement?: "inline" | "corner";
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
        placement === "corner" && cornerPlacementClass,
        className,
      )}
      aria-hidden
    >
      <Pencil className={iconClass} aria-hidden />
      {label}
    </span>
  );
}

type PageWorkspaceEditButtonProps = Readonly<
  {
    label?: string;
    size?: EditControlSize;
    placement?: "inline" | "corner";
    stopPropagation?: boolean;
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">
>;

/** Standalone edit control with click handler. */
export function PageWorkspaceEditButton({
  label,
  size = "md",
  className,
  placement = "corner",
  stopPropagation = false,
  onClick,
  type = "button",
  ...props
}: PageWorkspaceEditButtonProps) {
  if (!label) return null;

  const { className: controlClass, iconClass } = editControlClasses(size, "always");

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
        placement === "corner" && cornerPlacementClass,
        className,
      )}
      {...props}
    >
      <Pencil className={iconClass} aria-hidden />
      {label}
    </button>
  );
}
