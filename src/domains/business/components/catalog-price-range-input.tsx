"use client";

import { Banknote } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { cn } from "@/shared/lib/utils";

type CatalogPriceRangeInputProps = Readonly<{
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  variant?: "pill" | "menu";
}>;

export function CatalogPriceRangeInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  className,
  variant = "pill",
}: CatalogPriceRangeInputProps) {
  const isMenu = variant === "menu";

  return (
    <div className={cn("relative min-w-0", className)}>
      <Label
        htmlFor={id}
        className={isMenu ? "text-xs font-medium text-muted-foreground" : "sr-only"}
      >
        {label}
      </Label>
      {isMenu ? null : (
        <Banknote
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      )}
      <Input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full shadow-none focus-visible:ring-1 focus-visible:ring-ring",
          isMenu
            ? "mt-1.5 h-9 rounded-md border border-input bg-background px-3 text-sm"
            : "h-9 rounded-full border-0 bg-neutral-100 pl-9 pr-3 text-sm",
        )}
      />
    </div>
  );
}
