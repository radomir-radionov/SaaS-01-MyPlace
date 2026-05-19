"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { ProfileSubscriptionCard } from "@/domains/auth/components/profile-subscription-card";
import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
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
import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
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

const AVATAR_INPUT_ID = "profile-avatar-input";

function DashboardProfileEditor({ user }: Readonly<{ user: PublicUser }>) {
  const t = useTranslations("dashboard.profile");
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadProfileAvatar();
  const role = resolveUserRoleFromPublicUser(user);
  const canChangeAccountKind = role !== "admin";
  const subscriptionTier = resolveSubscriptionTier(user);

  const [displayName, setDisplayName] = React.useState(() =>
    getProfileDisplayName(user),
  );
  const serverAccountKind = accountKindFromPublicUser(user);
  const [accountKindDraft, setAccountKindDraft] = React.useState<AccountKind | null>(
    null,
  );
  const accountKind = accountKindDraft ?? serverAccountKind;

  const [plansOpen, setPlansOpen] = React.useState(false);
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = React.useState<File | null>(null);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const avatarPreviewUrl = React.useMemo(() => {
    if (!pendingAvatarFile) return null;
    return URL.createObjectURL(pendingAvatarFile);
  }, [pendingAvatarFile]);

  React.useEffect(() => {
    if (!avatarPreviewUrl) return;
    return () => URL.revokeObjectURL(avatarPreviewUrl);
  }, [avatarPreviewUrl]);

  const trimmedDisplayName = displayName.trim();
  const nameDirty = trimmedDisplayName !== getProfileDisplayName(user);
  const accountKindDirty =
    canChangeAccountKind && accountKind !== serverAccountKind;
  const avatarDirty = pendingAvatarFile !== null;
  const profileDirty = nameDirty || accountKindDirty || avatarDirty;

  function handlePlansOpenChange(open: boolean) {
    setPlansOpen(open);
    if (!open) setPendingTier(null);
  }

  function handleSelectPlanTier(tier: SubscriptionTier) {
    if (tier === subscriptionTier) return;
    setPendingTier(tier);
    updateProfile.mutate(
      { subscriptionTier: tier },
      {
        onSuccess: () => {
          toast.success(t("plans.saveSuccess"));
          setPlansOpen(false);
          setPendingTier(null);
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("saveError"));
          setPendingTier(null);
        },
      },
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!trimmedDisplayName) {
      toast.error(t("nameRequired"));
      return;
    }
    if (!profileDirty) return;

    setIsSavingProfile(true);
    try {
      if (pendingAvatarFile) {
        await uploadAvatar.mutateAsync(pendingAvatarFile);
        setPendingAvatarFile(null);
      }
      if (nameDirty || accountKindDirty) {
        const payload: { name?: string; accountKind?: AccountKind } = {};
        if (nameDirty) payload.name = trimmedDisplayName;
        if (accountKindDirty) payload.accountKind = accountKind;
        await updateProfile.mutateAsync(payload);
      }
      toast.success(t("saveSuccess"));
      setAccountKindDraft(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("saveError"));
    } finally {
      setIsSavingProfile(false);
    }
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      setPendingAvatarFile(null);
      return;
    }
    setPendingAvatarFile(file);
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("singleSectionTitle")}</CardTitle>
          <CardDescription>{t("singleSectionDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-10">
          <form onSubmit={handleSaveProfile} className="space-y-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="flex shrink-0 flex-col items-center sm:items-start">
                <ProfileAvatar
                  user={user}
                  displayName={displayName}
                  previewUrl={avatarPreviewUrl}
                  className="size-20 sm:size-24"
                  initialsClassName="text-lg font-heading font-semibold"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  disabled={isSavingProfile}
                  onClick={() => document.getElementById(AVATAR_INPUT_ID)?.click()}
                >
                  {t("avatarUploadLabel")}
                </Button>
                <Input
                  id={AVATAR_INPUT_ID}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={isSavingProfile}
                  onChange={handleAvatarChange}
                />
                <p className="mt-1.5 max-w-[12rem] text-center text-xs text-muted-foreground sm:text-left">
                  {t("avatarDescription")}
                </p>
              </div>

              <div className="min-w-0 flex-1 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">{t("nameLabel")}</Label>
                  <Input
                    id="profile-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    autoComplete="name"
                    required
                    maxLength={120}
                    disabled={isSavingProfile}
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
              </div>
            </div>

            <div className="space-y-4 border-t pt-10">
              <div>
                <h2 className="text-sm font-semibold leading-none">{t("accountKindTitle")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{t("accountKindDescription")}</p>
              </div>
              {canChangeAccountKind ? (
                <div className="space-y-4">
                  <AccountKindPicker
                    value={accountKind}
                    onChange={setAccountKindDraft}
                    disabled={isSavingProfile}
                    name="profileAccountKind"
                    hideLegend
                  />
                  <p className="text-sm text-muted-foreground">
                    {accountKind === "owner"
                      ? t("accountKindOwnerDescription")
                      : t("accountKindClientDescription")}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Badge variant="default">{t("roleAdminLabel")}</Badge>
                  <p className="text-sm text-muted-foreground">{t("roleAdminDescription")}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t pt-8">
              <Button type="submit" disabled={!profileDirty || isSavingProfile}>
                {isSavingProfile ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    {t("saving")}
                  </>
                ) : (
                  t("saveChanges")
                )}
              </Button>
            </div>
          </form>

          <ProfileSubscriptionCard
            tier={subscriptionTier}
            onChangePlan={() => setPlansOpen(true)}
          />
        </CardContent>
      </Card>

      <ProfileSubscriptionPlansDialog
        open={plansOpen}
        onOpenChange={handlePlansOpenChange}
        currentTier={subscriptionTier}
        onSelectTier={handleSelectPlanTier}
        isPending={Boolean(pendingTier) && updateProfile.isPending}
        pendingTier={pendingTier}
      />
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
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <DashboardProfileEditor key={user.id} user={user} />
    </div>
  );
}
