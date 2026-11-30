import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Privacy | Upnamed" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <p className="m-0 rounded-[10px] border border-line bg-white p-4">
        [DRAFT: the full privacy policy must be written and reviewed before launch.]
      </p>
      <p className="m-0">What the free audit stores today:</p>
      <ul className="m-0 flex flex-col gap-2 pl-6">
        <li>The business details you type into the form.</li>
        <li>The AI answers and the results we compute from them.</li>
        <li>A one-way hash of your IP address, used only to limit free audits per day.</li>
        <li>Your email, only if you ask for the full report and tick the consent box.</li>
      </ul>
    </LegalPage>
  );
}
