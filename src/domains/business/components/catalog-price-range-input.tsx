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
}>;

export function CatalogPriceRangeInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  className,
}: CatalogPriceRangeInputProps) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <Banknote
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-full border-0 bg-neutral-100 pl-9 shadow-none focus-visible:ring-1 focus-visible:ring-ring"
      />
    </div>
  );
}
