"use client";

import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/shared/lib/utils";

type CompareRowKey =
  | "pages"
  | "services"
  | "products"
  | "publicPage"
  | "overview"
  | "follow"
  | "notifications"
  | "support";

const ROW_KEYS: CompareRowKey[] = [
  "pages",
  "services",
  "products",
  "publicPage",
  "overview",
  "follow",
  "notifications",
  "support",
];

type TextCell = Readonly<{ kind: "text"; value: string }>;
type BoolCell = Readonly<{ kind: "bool"; included: boolean }>;

function CompareCell({ cell }: Readonly<{ cell: TextCell | BoolCell }>) {
  const t = useTranslations("pricing.compare");

  if (cell.kind === "text") {
    return <span className="text-sm font-medium text-foreground">{cell.value}</span>;
  }

  return cell.included ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
      <Check className="size-4 shrink-0 text-price" strokeWidth={2.5} aria-hidden />
      <span className="sr-only">{t("included")}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
      <X className="size-4 shrink-0" strokeWidth={2} aria-hidden />
      <span className="sr-only">{t("notIncluded")}</span>
    </span>
  );
}

function rowCells(key: CompareRowKey): { free: TextCell | BoolCell; pro: TextCell | BoolCell } {
  switch (key) {
    case "pages":
    case "services":
    case "products":
    case "support":
      return {
        free: { kind: "text", value: "" },
        pro: { kind: "text", value: "" },
      };
    case "publicPage":
    case "follow":
    case "notifications":
      return {
        free: { kind: "bool", included: true },
        pro: { kind: "bool", included: true },
      };
    case "overview":
      return {
        free: { kind: "bool", included: false },
        pro: { kind: "bool", included: true },
      };
  }
}

export function PricingComparisonTable() {
  const t = useTranslations("pricing.compare");

  return (
    <div className="mx-auto mt-12 max-w-4xl">
      <h2 className="mb-6 text-center text-xl font-bold tracking-tight md:text-2xl">
        {t("title")}
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th scope="col" className="px-4 py-3 text-sm font-semibold md:px-6">
                {t("featureColumn")}
              </th>
              <th scope="col" className="px-4 py-3 text-center text-sm font-semibold md:px-6">
                {t("freeColumn")}
              </th>
              <th scope="col" className="px-4 py-3 text-center text-sm font-semibold md:px-6">
                {t("proColumn")}
              </th>
            </tr>
          </thead>
          <tbody>
            {ROW_KEYS.map((key) => {
              const cells = rowCells(key);
              const freeValue =
                key === "pages" ||
                key === "services" ||
                key === "products" ||
                key === "support"
                  ? t(`rows.${key}.free`)
                  : null;
              const proValue =
                key === "pages" ||
                key === "services" ||
                key === "products" ||
                key === "support"
                  ? t(`rows.${key}.pro`)
                  : null;

              return (
                <tr
                  key={key}
                  className={cn("border-b border-border last:border-b-0")}
                >
                  <th
                    scope="row"
                    className="px-4 py-3.5 text-sm font-normal text-foreground md:px-6"
                  >
                    {t(`rows.${key}.label`)}
                  </th>
                  <td className="px-4 py-3.5 text-center md:px-6">
                    {freeValue != null ? (
                      <CompareCell cell={{ kind: "text", value: freeValue }} />
                    ) : (
                      <div className="flex justify-center">
                        <CompareCell cell={cells.free} />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-center md:px-6">
                    {proValue != null ? (
                      <CompareCell cell={{ kind: "text", value: proValue }} />
                    ) : (
                      <div className="flex justify-center">
                        <CompareCell cell={cells.pro} />
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
