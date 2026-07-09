"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { useDeleteAccount } from "@/domains/auth/mutations/use-delete-account";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useRouter } from "@/shared/i18n/navigation";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const AVATAR_INPUT_ID = "profile-avatar-input";
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function avatarFileError(
  file: File,
): "invalidType" | "tooLarge" | null {
  const mime = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!AVATAR_MIME_TYPES.has(mime)) return "invalidType";
  if (file.size > AVATAR_MAX_BYTES) return "tooLarge";
  return null;
}

function DashboardProfileEditor({ user }: Readonly<{ user: PublicUser }>) {
  const t = useTranslations("dashboard.profile");
  const router = useRouter();
  const deleteAccount = useDeleteAccount();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadProfileAvatar();
  const role = resolveUserRoleFromPublicUser(user);
  const canChangeAccountKind = role !== "admin";
  const initialDisplayName = React.useMemo(() => getProfileDisplayName(user), [user]);

  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const serverAccountKind = accountKindFromPublicUser(user);
  const [accountKindDraft, setAccountKindDraft] = React.useState<AccountKind | null>(
    null,
  );
  const [savedSnapshot, setSavedSnapshot] = React.useState<{
    displayName: string;
    accountKind: AccountKind;
  }>({
    displayName: initialDisplayName,
    accountKind: serverAccountKind,
  });
  const accountKind = accountKindDraft ?? serverAccountKind;

  const [pendingAvatarFile, setPendingAvatarFile] = React.useState<File | null>(null);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = React.useState("");

  const avatarPreviewUrl = React.useMemo(() => {
    if (!pendingAvatarFile) return null;
    return URL.createObjectURL(pendingAvatarFile);
  }, [pendingAvatarFile]);

  React.useEffect(() => {
    if (!avatarPreviewUrl) return;
    return () => URL.revokeObjectURL(avatarPreviewUrl);
  }, [avatarPreviewUrl]);

  const trimmedDisplayName = displayName.trim();
  const nameDirty = trimmedDisplayName !== savedSnapshot.displayName;
  const accountKindDirty =
    canChangeAccountKind && accountKind !== savedSnapshot.accountKind;
  const avatarDirty = pendingAvatarFile !== null;
  const profileDirty = nameDirty || accountKindDirty || avatarDirty;
  const deleteConfirmationTarget = user.email ?? "DELETE";
  const deleteConfirmed = deleteConfirmation.trim() === deleteConfirmationTarget;
  const isDeletingAccount = deleteAccount.isPending;
  const profileControlsDisabled = isSavingProfile || isDeletingAccount;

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
      setDisplayName(trimmedDisplayName);
      setSavedSnapshot({
        displayName: trimmedDisplayName,
        accountKind,
      });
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
    const error = avatarFileError(file);
    if (error === "invalidType") {
      toast.error(t("avatarInvalidType"));
      return;
    }
    if (error === "tooLarge") {
      toast.error(t("avatarTooLarge"));
      return;
    }
    setPendingAvatarFile(file);
  }

  function handleDeleteDialogOpenChange(open: boolean) {
    if (isDeletingAccount) return;
    setDeleteDialogOpen(open);
    if (!open) {
      setDeleteConfirmation("");
    }
  }

  async function handleDeleteAccount() {
    if (!deleteConfirmed || isDeletingAccount) return;

    try {
      await deleteAccount.mutateAsync();
      toast.success(t("deleteSuccess"));
      setDeleteDialogOpen(false);
      router.replace("/");
      // Bust RSC/ISR home catalog so deleted owned pages disappear without a hard reload.
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("deleteError"));
    }
  }

  return (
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
                  disabled={profileControlsDisabled}
                  onClick={() => document.getElementById(AVATAR_INPUT_ID)?.click()}
                >
                  {t("avatarUploadLabel")}
                </Button>
                <Input
                  id={AVATAR_INPUT_ID}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={profileControlsDisabled}
                  onChange={handleAvatarChange}
                />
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
                    disabled={profileControlsDisabled}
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
                    disabled={profileControlsDisabled}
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
              <Button
                type="submit"
                variant={profileDirty ? "gradient" : "outline"}
                disabled={!profileDirty || profileControlsDisabled}
                className={cn(
                  "relative overflow-hidden font-semibold",
                  !profileDirty && "contact-submit-btn-idle",
                )}
              >
                {!profileDirty ? (
                  <span className="contact-submit-btn-fog" aria-hidden />
                ) : null}
                <span className="contact-submit-btn-label relative z-[1] inline-flex items-center whitespace-nowrap">
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="mr-2 size-4 shrink-0 animate-spin" aria-hidden />
                      {t("saving")}
                    </>
                  ) : (
                    t("saveChanges")
                  )}
                </span>
              </Button>
            </div>
          </form>

          <div className="space-y-4 border-t pt-8">
            <div>
              <h2 className="text-sm font-semibold leading-none text-destructive">
                {t("dangerZoneTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("dangerZoneDescription")}
              </p>
            </div>
            <Dialog
              open={deleteDialogOpen}
              onOpenChange={handleDeleteDialogOpenChange}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="hover:border-destructive hover:bg-destructive hover:text-destructive-foreground"
                disabled={profileControlsDisabled}
                onClick={() => setDeleteDialogOpen(true)}
              >
                {t("deleteAccount")}
              </Button>
              <DialogContent className={cn("max-w-md rounded-xl", popupDialogContentClass)}>
                <DialogHeader className={popupDialogHeaderClass}>
                  <DialogTitleRow>
                    <DialogTitle>{t("deleteDialogTitle")}</DialogTitle>
                  </DialogTitleRow>
                  <DialogDescription>
                    {t("deleteDialogDescription")}
                  </DialogDescription>
                </DialogHeader>
                <div className={popupDialogBodyClass}>
                  <div className="space-y-4 pb-4">
                  <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                    <li>{t("deleteConsequenceProfile")}</li>
                    <li>{t("deleteConsequenceOwnerPages")}</li>
                  </ul>
                  <div className="space-y-2">
                    <Label htmlFor="delete-account-confirmation">
                      {t("deleteConfirmationLabel", {
                        value: deleteConfirmationTarget,
                      })}
                    </Label>
                    <Input
                      id="delete-account-confirmation"
                      value={deleteConfirmation}
                      onChange={(e) => setDeleteConfirmation(e.target.value)}
                      placeholder={deleteConfirmationTarget}
                      autoComplete="off"
                      disabled={isDeletingAccount}
                    />
                  </div>
                  </div>
                </div>
                <DialogFooter className={cn(popupDialogFooterClass, "sm:gap-2")}>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isDeletingAccount}
                    onClick={() => handleDeleteDialogOpenChange(false)}
                  >
                    {t("deleteCancel")}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!deleteConfirmed || isDeletingAccount}
                    onClick={() => void handleDeleteAccount()}
                  >
                    {isDeletingAccount ? (
                      <span className="inline-flex items-center whitespace-nowrap">
                        <Loader2 className="mr-2 size-4 shrink-0 animate-spin" aria-hidden />
                        {t("deletingAccount")}
                      </span>
                    ) : (
                      t("deleteAccount")
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
    </Card>
  );
}

export function DashboardProfilePageClient() {
  const t = useTranslations("dashboard.profile");
  const { data: user, isLoading, isError, error, refetch } = useCurrentUser();

  if (isLoading) {
    return <DashboardProfilePageSkeleton />;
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
    <div className="w-full space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <DashboardProfileEditor
        key={`${user.id}:${getProfileDisplayName(user)}:${accountKindFromPublicUser(user)}`}
        user={user}
      />
    </div>
  );
}

function DashboardProfilePageSkeleton() {
  return (
    <div aria-busy="true" className="w-full space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-40 rounded-md" />
            </div>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-36 rounded-md" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
