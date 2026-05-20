"use client";

import { ShoppingCart } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";

export type BusinessSelectionBarProps = {
  count: number;
  onCheckout: () => void;
};

export function BusinessSelectionBar({
  count,
  onCheckout,
}: BusinessSelectionBarProps) {
  const t = useTranslations("business");

  return (
    <AnimatePresence>
      {count > 0 ? (
        <motion.div
          id="business-selection-bar"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          className="fixed inset-x-0 bottom-8 z-50 flex justify-center px-6 scroll-mt-24"
        >
          <div className="flex w-full max-w-app justify-center">
          <div className="flex w-full max-w-sm items-center justify-between rounded-2xl bg-brand-primary p-4 text-white shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <ShoppingCart className="h-5 w-5 text-white" />
              </div>
              <p className="text-sm font-semibold">
                {t("selection.items", { count })}
              </p>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="h-10 rounded-xl bg-white px-6 font-bold text-brand-primary transition-colors hover:bg-neutral-100"
            >
              {t("selection.checkout")}
            </button>
          </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
