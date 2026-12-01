"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Header actions on the result page: copy the share link, jump to the email gate. */
export function ResultActions({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
          setCopied(true);
          toast.success("Share link copied");
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check /> : <Link2 />}
        {copied ? "Copied" : "Copy share link"}
      </Button>
      <Button
        asChild
        variant="secondary"
        className="bg-foreground text-background hover:bg-foreground/85"
      >
        <a href="#unlock">Get full report</a>
      </Button>
    </div>
  );
}
