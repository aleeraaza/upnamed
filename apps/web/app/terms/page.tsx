import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Terms | Upnamed" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <p className="m-0 rounded-lg border bg-muted p-4 text-foreground">
        [DRAFT: terms of service must be written and reviewed before launch.]
      </p>
      <p className="m-0">
        Upnamed reports what AI engines said in response to our questions at the time we asked. AI
        answers change, and nobody can guarantee that an AI engine will recommend a business.
      </p>
    </LegalPage>
  );
}
