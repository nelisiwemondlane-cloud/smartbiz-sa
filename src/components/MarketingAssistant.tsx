import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MarketingAssistant() {
  return <section className="mt-5 px-4">
    <Button asChild variant="outline" className="h-auto min-h-14 w-full justify-start py-3">
      <Link to="/marketing" className="flex min-w-0 items-center gap-3 text-left">
        <Sparkles className="h-5 w-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Marketing Assistant <span className="text-xs text-muted-foreground">· Pro</span></span>
          <span className="block text-xs text-muted-foreground">Open workspace</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>
    </Button>
  </section>;
}


