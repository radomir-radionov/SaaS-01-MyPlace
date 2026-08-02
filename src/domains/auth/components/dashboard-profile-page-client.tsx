"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Camera, Loader2 } from "lucide-react";

import { useDeleteAccount } from "@/domains/auth/mutations/use-delete-account";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useUploadProfileAvatar } from "@/domains/auth/mutations/use-upload-profile-avatar";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import type { PublicUser } from "@/domains/auth/types/public-user";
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
  popupDialogFooterActionsClass,
  popupDialogHeaderClass,
  popupDialogMessageClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const AVATAR_INPUT_ID = "profile-avatar-input";
const PROFILE_FORM_ID = "profile-settings-form";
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

function SaveProfileButton({
  profileDirty,
  disabled,
  isSaving,
  savingLabel,
  idleLabel,
}: Readonly<{
  profileDirty: boolean;
  disabled: boolean;
  isSaving: boolean;
  savingLabel: string;
  idleLabel: string;
}>) {
  return (
    <Button
      type="submit"
      form={PROFILE_FORM_ID}
      variant={profileDirty ? "gradient" : "outline"}
      disabled={!profileDirty || disabled}
      className={cn(
        "relative shrink-0 overflow-hidden font-semibold",
        !profileDirty && "contact-submit-btn-idle",
      )}
    >
      {!profileDirty ? (
        <span className="contact-submit-btn-fog" aria-hidden />
      ) : null}
      <span className="contact-submit-btn-label relative z-[1] inline-flex items-center whitespace-nowrap">
        {isSaving ? (
          <>
            <Loader2 className="mr-2 size-4 shrink-0 animate-spin" aria-hidden />
            {savingLabel}
          </>
        ) : (
          idleLabel
        )}
      </span>
    </Button>
  );
}

function DashboardProfileEditor({ user }: Readonly<{ user: PublicUser }>) {
  const t = useTranslations("dashboard.profile");
  const router = useRouter();
  const deleteAccount = useDeleteAccount();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadProfileAvatar();
  const initialDisplayName = React.useMemo(() => getProfileDisplayName(user), [user]);

  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [savedDisplayName, setSavedDisplayName] = React.useState(initialDisplayName);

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
  const nameDirty = trimmedDisplayName !== savedDisplayName;
  const avatarDirty = pendingAvatarFile !== null;
  const profileDirty = nameDirty || avatarDirty;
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
      if (nameDirty) {
        await updateProfile.mutateAsync({ name: trimmedDisplayName });
      }
      toast.success(t("saveSuccess"));
      setDisplayName(trimmedDisplayName);
      setSavedDisplayName(trimmedDisplayName);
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
    <div className="w-full space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle>{t("identityTitle")}</CardTitle>
            <CardDescription>{t("identityDescription")}</CardDescription>
          </div>
          <div className="hidden sm:block">
            <SaveProfileButton
              profileDirty={profileDirty}
              disabled={profileControlsDisabled}
              isSaving={isSavingProfile}
              savingLabel={t("saving")}
              idleLabel={t("saveChanges")}
            />
          </div>
        </CardHeader>
        <CardContent>
          <form
            id={PROFILE_FORM_ID}
            onSubmit={handleSaveProfile}
            className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10"
          >
            <div className="flex shrink-0 flex-col items-start gap-3">
              <div className="relative">
                <ProfileAvatar
                  user={user}
                  displayName={displayName}
                  previewUrl={avatarPreviewUrl}
                  className={cn(
                    "size-20 sm:size-24",
                    avatarDirty && "ring-2 ring-primary/40 ring-offset-2 ring-offset-background",
                  )}
                  initialsClassName="text-lg font-heading font-semibold"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  disabled={profileControlsDisabled}
                  className="absolute -bottom-1 -right-1 size-8 rounded-full border shadow-sm"
                  aria-label={t("avatarUploadLabel")}
                  onClick={() => document.getElementById(AVATAR_INPUT_ID)?.click()}
                >
                  <Camera className="size-3.5" aria-hidden />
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
              <p className="max-w-[11rem] text-xs text-muted-foreground">{t("avatarHint")}</p>
            </div>

            <div className="min-w-0 w-full max-w-md flex-1 space-y-4">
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
              <div className="sm:hidden">
                <SaveProfileButton
                  profileDirty={profileDirty}
                  disabled={profileControlsDisabled}
                  isSaving={isSavingProfile}
                  savingLabel={t("saving")}
                  idleLabel={t("saveChanges")}
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-destructive/25">
        <CardHeader>
          <CardTitle className="text-destructive">{t("dangerZoneTitle")}</CardTitle>
          <CardDescription>{t("dangerZoneDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog
            open={deleteDialogOpen}
            onOpenChange={handleDeleteDialogOpenChange}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground"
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
              </DialogHeader>
              <DialogDescription className={popupDialogMessageClass}>
                {t("deleteDialogDescription")}
              </DialogDescription>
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
              <DialogFooter
                className={cn(popupDialogFooterClass, popupDialogFooterActionsClass)}
              >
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
        </CardContent>
      </Card>
    </div>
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
    <div className="w-full">
      <DashboardProfileEditor
        key={`${user.id}:${getProfileDisplayName(user)}`}
        user={user}
      />
    </div>
  );
}

function DashboardProfilePageSkeleton() {
  return (
    <div aria-busy="true" className="w-full space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </div>
          <Skeleton className="hidden h-10 w-32 rounded-md sm:block" />
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10">
            <Skeleton className="size-20 rounded-full sm:size-24" />
            <div className="min-w-0 w-full max-w-md flex-1 space-y-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-9 w-32 rounded-md" />
        </CardContent>
      </Card>
    </div>
  );
}
