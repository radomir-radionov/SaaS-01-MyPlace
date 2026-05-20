"use client";

import * as React from "react";

import {
  getProfileAvatarUrl,
  getProfileInitials,
  isUsableAvatarUrl,
} from "@/domains/auth/profile-display";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { cn } from "@/shared/lib/utils";

type ProfileAvatarProps = Readonly<{
  user: PublicUser;
  className?: string;
  initialsClassName?: string;
  title?: string;
  displayName?: string;
  /** Local preview (e.g. object URL) shown instead of the saved avatar until upload completes. */
  previewUrl?: string | null;
}>;

type AvatarLoadState = "failed" | "loaded" | "loading";

function useAvatarLoadState(avatarUrl: string): AvatarLoadState {
  const usable = isUsableAvatarUrl(avatarUrl);
  const [loadedUrl, setLoadedUrl] = React.useState<string | null>(null);
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!usable) return;

    let cancelled = false;
    const img = new window.Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      if (!cancelled) setLoadedUrl(avatarUrl);
    };
    img.onerror = () => {
      if (!cancelled) setFailedUrl(avatarUrl);
    };
    img.src = avatarUrl;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [avatarUrl, usable]);

  if (!usable) return "failed";
  if (failedUrl === avatarUrl) return "failed";
  if (loadedUrl === avatarUrl) return "loaded";
  return "loading";
}

export function ProfileAvatar({
  user,
  className,
  initialsClassName,
  title,
  displayName,
  previewUrl,
}: ProfileAvatarProps) {
  const avatarUrl = getProfileAvatarUrl(user);
  const initials = getProfileInitials(user, displayName);
  const loadState = useAvatarLoadState(avatarUrl);
  const showRemoteImage = !previewUrl && loadState === "loaded";

  return (
    <div
      title={title}
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted",
        (showRemoteImage || previewUrl) && "border-transparent bg-transparent",
        className,
      )}
    >
      <span
        className={cn(
          "text-xs font-semibold text-foreground",
          (showRemoteImage || previewUrl) && "sr-only",
          initialsClassName,
        )}
      >
        {initials}
      </span>
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
        <img
          src={previewUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : showRemoteImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-provided URL (Storage or OAuth)
        <img
          src={avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
    </div>
  );
}
