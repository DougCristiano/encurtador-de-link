import { create } from "zustand";

export type WizardStep = "destination" | "slug" | "options" | "review";

export const WIZARD_STEPS: WizardStep[] = [
  "destination",
  "slug",
  "options",
  "review",
];

type WizardState = {
  step: WizardStep;
  destinationUrl: string;
  slug: string;
  expiresAt: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  password: string;
  setStep: (step: WizardStep) => void;
  goNext: () => void;
  goBack: () => void;
  setDestinationUrl: (value: string) => void;
  setSlug: (value: string) => void;
  setExpiresAt: (value: string) => void;
  setUtmSource: (value: string) => void;
  setUtmMedium: (value: string) => void;
  setUtmCampaign: (value: string) => void;
  setPassword: (value: string) => void;
  reset: () => void;
};

const initialState = {
  step: "destination" as WizardStep,
  destinationUrl: "",
  slug: "",
  expiresAt: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
  password: "",
};

export const useWizardStore = create<WizardState>((set, get) => ({
  ...initialState,
  setStep: (step) => set({ step }),
  goNext: () => {
    const currentIndex = WIZARD_STEPS.indexOf(get().step);
    const next = WIZARD_STEPS[currentIndex + 1];
    if (next) set({ step: next });
  },
  goBack: () => {
    const currentIndex = WIZARD_STEPS.indexOf(get().step);
    const previous = WIZARD_STEPS[currentIndex - 1];
    if (previous) set({ step: previous });
  },
  setDestinationUrl: (destinationUrl) => set({ destinationUrl }),
  setSlug: (slug) => set({ slug }),
  setExpiresAt: (expiresAt) => set({ expiresAt }),
  setUtmSource: (utmSource) => set({ utmSource }),
  setUtmMedium: (utmMedium) => set({ utmMedium }),
  setUtmCampaign: (utmCampaign) => set({ utmCampaign }),
  setPassword: (password) => set({ password }),
  reset: () => set(initialState),
}));
