"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  formatSubscriptionTierLabel,
  resolveSubscriptionTier,
} from "@/domains/auth/subscription-tier";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useUploadProfileAvatar } from "@/domains/auth/mutations/use-upload-profile-avatar";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import {
  AccountKindPicker,
  type AccountKind,
} from "@/domains/auth/components/account-kind-picker";
import {
  accountKindFromPublicUser,
  resolveUserRoleFromPublicUser,
} from "@/domains/auth/user-role";
import {
  getProfileAvatarUrl,
  getProfileDisplayName,
  getProfileInitials,
} from "@/domains/auth/profile-display";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { cn } from "@/shared/lib/utils";

function DashboardProfileEditor({ user }: Readonly<{ user: PublicUser }>) {
  const t = useTranslations("dashboard.profile");
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadProfileAvatar();
  const tLayout = useTranslations("dashboard.layout");
  const role = resolveUserRoleFromPublicUser(user);
  const canChangeAccountKind = role !== "admin";
  const subscriptionTier = resolveSubscriptionTier(user);
  const subscriptionLabel = formatSubscriptionTierLabel(subscriptionTier, {
    free: tLayout("subscription.free"),
    pro: tLayout("subscription.pro"),
    pro_plus: tLayout("subscription.pro_plus"),
  });

  const [displayName, setDisplayName] = React.useState(() =>
    getProfileDisplayName(user),
  );
  const [accountKind, setAccountKind] = React.useState<AccountKind>(() =>
    accountKindFromPublicUser(user),
  );

  const avatarUrl = getProfileAvatarUrl(user);
  const accountKindDirty =
    canChangeAccountKind && accountKind !== accountKindFromPublicUser(user);

  React.useEffect(() => {
    setAccountKind(accountKindFromPublicUser(user));
  }, [user]);

  function handleSaveNames(e: React.FormEvent) {
    e.preventDefault();
    updateProfile.mutate(
      { name: displayName.trim() },
      {
        onSuccess: () => toast.success(t("saveSuccess")),
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : t("saveError")),
      },
    );
  }

  function handleSaveAccountKind(e: React.FormEvent) {
    e.preventDefault();
    if (!accountKindDirty) return;
    updateProfile.mutate(
      { accountKind },
      {
        onSuccess: () => toast.success(t("accountKindSaveSuccess")),
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : t("saveError")),
      },
    );
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    uploadAvatar.mutate(file, {
      onSuccess: () => toast.success(t("avatarUploadSuccess")),
      onError: (err) =>
        toast.error(err instanceof Error ? err.message : t("avatarUploadError")),
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("avatarTitle")}</CardTitle>
          <CardDescription>{t("avatarDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div
            className={cn(
              "relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted",
              avatarUrl && "border-transparent bg-transparent",
            )}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- user-provided URL from Storage
              <img
                src={avatarUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <span className="text-lg font-heading font-semibold text-foreground">
                {getProfileInitials(user, displayName)}
              </span>
            )}
          </div>
          <div className="space-y-3">
            <div>
              <Label htmlFor="profile-avatar-input" className="cursor-pointer">
                {t("avatarUploadLabel")}
              </Label>
              <Input
                id="profile-avatar-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="mt-1.5 max-w-xs cursor-pointer"
                disabled={uploadAvatar.isPending}
                onChange={handleAvatarChange}
              />
              <p className="mt-1 text-xs text-muted-foreground">{t("avatarHint")}</p>
            </div>
            {uploadAvatar.isPending ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("avatarUploading")}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("accountKindTitle")}</CardTitle>
          <CardDescription>{t("accountKindDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canChangeAccountKind ? (
            <form onSubmit={handleSaveAccountKind} className="space-y-4">
              <AccountKindPicker
                value={accountKind}
                onChange={setAccountKind}
                disabled={updateProfile.isPending}
                name="profileAccountKind"
              />
              <p className="text-sm text-muted-foreground">
                {accountKind === "owner"
                  ? t("accountKindOwnerDescription")
                  : t("accountKindClientDescription")}
              </p>
              <Button
                type="submit"
                variant="outline"
                disabled={!accountKindDirty || updateProfile.isPending}
              >
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    {t("savingAccountKind")}
                  </>
                ) : (
                  t("saveAccountKind")
                )}
              </Button>
            </form>
          ) : (
            <div className="space-y-2">
              <Badge variant="default">{t("roleAdminLabel")}</Badge>
              <p className="text-sm text-muted-foreground">
                {t("roleAdminDescription")}
              </p>
            </div>
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("subscriptionLabel")}</p>
            <Badge variant="outline">{subscriptionLabel}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("namesTitle")}</CardTitle>
          <CardDescription>{t("namesDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveNames} className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name">{t("nameLabel")}</Label>
              <Input
                id="profile-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
                required
                maxLength={120}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">{t("emailLabel")}</Label>
              <Input
                id="profile-email"
                readOnly
                value={user.email ?? ""}
                className="bg-muted/50"
              />
              <p className="text-xs text-muted-foreground">{t("emailHint")}</p>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    {t("saving")}
                  </>
                ) : (
                  t("saveNames")
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}

export function DashboardProfilePageClient() {
  const t = useTranslations("dashboard.profile");
  const { data: user, isLoading, isError, error, refetch } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-sm">
        <p className="font-medium text-destructive">{t("loadError")}</p>
        <p className="mt-1 text-muted-foreground">
          {error instanceof Error ? error.message : t("loadErrorGeneric")}
        </p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => void refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!user) {
    return (
      <p className="text-sm text-muted-foreground">{t("notSignedIn")}</p>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <DashboardProfileEditor key={user.id} user={user} />
    </div>
  );
}
