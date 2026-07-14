import { WizardContainer } from "@/components/wizard/wizard-container";

export default function NovoLinkPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b p-6">
        <h1 className="text-xl font-semibold">Criar novo link</h1>
      </header>
      <WizardContainer />
    </div>
  );
}
