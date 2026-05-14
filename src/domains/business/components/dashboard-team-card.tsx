"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { fetchAPI } from "@/domains/business/queries/api-client";
import type { BusinessMemberRow } from "@/domains/business/schemas";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Badge } from "@/shared/components/ui/badge";

type MembersResponse = { members: BusinessMemberRow[] };

export function DashboardTeamCard() {
  const t = useTranslations("dashboard.team");
  const { firstAdminBusiness, canAdminSomewhere, refetch: refetchMine } =
    useDashboardWorkspace();
  const businessId = firstAdminBusiness?.businessId;
  const [members, setMembers] = useState<BusinessMemberRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [busy, setBusy] = useState(false);

  const loadMembers = useCallback(async () => {
    if (businessId == null) return;
    setLoadError(null);
    try {
      const res = await fetchAPI<MembersResponse>(
        `/businesses/${businessId}/members`,
      );
      setMembers(res.members);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("loadFailed"));
    }
  }, [businessId, t]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  if (!canAdminSomewhere || businessId == null || firstAdminBusiness == null) {
    return null;
  }

  async function handleAdd() {
    if (!userId.trim()) return;
    setBusy(true);
    try {
      await fetchAPI(`/businesses/${businessId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId: userId.trim() }),
      });
      setUserId("");
      await loadMembers();
      void refetchMine();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("addFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(targetUserId: string) {
    if (!confirm(t("confirmRemove"))) return;
    setBusy(true);
    try {
      await fetchAPI(`/businesses/${businessId}/members/${targetUserId}`, {
        method: "DELETE",
      });
      await loadMembers();
      void refetchMine();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("removeFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t("description", { name: firstAdminBusiness.name })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {loadError ? (
          <p className="text-sm text-destructive" role="alert">
            {loadError}
          </p>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="team-member-user-id">{t("userIdLabel")}</Label>
          <Input
            id="team-member-user-id"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            className="font-mono text-sm"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">{t("inviteUsesSignupChoice")}</p>
        </div>

        <Button type="button" onClick={() => void handleAdd()} disabled={busy}>
          {t("addMember")}
        </Button>

        <div>
          <h3 className="text-sm font-medium mb-2">{t("membersHeading")}</h3>
          <ul className="divide-y rounded-lg border text-sm">
            {members.map((m) => (
              <li
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="font-mono text-xs break-all">{m.userId}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="secondary">{t(`roles.${m.role}`)}</Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={busy}
                    onClick={() => void handleRemove(m.userId)}
                  >
                    {t("remove")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
