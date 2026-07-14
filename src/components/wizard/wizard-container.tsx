"use client";

import { AnimatePresence, motion } from "framer-motion";

import { StepDestination } from "@/components/wizard/step-destination";
import { StepOptions } from "@/components/wizard/step-options";
import { StepReview } from "@/components/wizard/step-review";
import { StepSlug } from "@/components/wizard/step-slug";
import { useWizardStore, WIZARD_STEPS } from "@/stores/use-wizard-store";

const STEP_LABELS: Record<string, string> = {
  destination: "Destino",
  slug: "Slug",
  options: "Opções avançadas",
  review: "Revisão",
};

export function WizardContainer() {
  const step = useWizardStore((state) => state.step);
  const stepIndex = WIZARD_STEPS.indexOf(step);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6">
      <div className="flex items-center gap-2">
        {WIZARD_STEPS.map((s, index) => (
          <div key={s} className="flex flex-1 flex-col gap-1">
            <div
              className={`h-1 rounded-full ${
                index <= stepIndex ? "bg-primary" : "bg-muted"
              }`}
            />
            <span className="text-xs text-muted-foreground">
              {STEP_LABELS[s]}
            </span>
          </div>
        ))}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
          >
            {step === "destination" && <StepDestination />}
            {step === "slug" && <StepSlug />}
            {step === "options" && <StepOptions />}
            {step === "review" && <StepReview />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
