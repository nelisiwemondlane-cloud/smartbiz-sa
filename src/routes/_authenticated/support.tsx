import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, LifeBuoy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/_authenticated/support")({
  head: () => ({
    meta: [
      { title: "Help & Support — BizMind SA" },
      { name: "description", content: "Get help with BizMind SA: answers to common questions and direct WhatsApp support." },
      { property: "og:title", content: "Help & Support — BizMind SA" },
      { property: "og:description", content: "Answers to common questions and direct WhatsApp support for BizMind SA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Support,
});

const SUPPORT_PHONE = "27606897098";

const faqs = [
  {
    q: "Why is my data showing as offline?",
    a: "BizMind SA saves your records securely to your account in the cloud. If your internet connection drops, the app may show older figures until it can reconnect. Your records are never lost — once you're back online, everything syncs and your totals update automatically.",
  },
  {
    q: "How do I check my subscription status?",
    a: "Open Settings from your Dashboard and look at the Subscription section. You'll see your current plan (Free or Pro), its status, and your renewal date. You can also tap 'Upgrade to Pro' there to compare plans.",
  },
  {
    q: "How do I back up my store records?",
    a: "Your sales, expenses, inventory and invoices are stored safely in your BizMind SA account, so they're already backed up for you — sign in on any phone to see them. For extra peace of mind, you can download invoice PDFs (Pro) and keep them on your phone or share them to WhatsApp.",
  },
];

function useOnlineStatus() {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);
  return online;
}

function Support() {
  const online = useOnlineStatus();
  const message = `Hi BizMind Support! I need help with my app. [Status: ${online ? "Online" : "Offline"}]`;
  const whatsappUrl = `https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(message)}`;

  return (
    <main className="px-4 pb-6 pt-8">
      <Button asChild variant="ghost" className="mb-4">
        <Link to="/settings">
          <ArrowLeft /> Settings
        </Link>
      </Button>

      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
          <LifeBuoy className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold">Help &amp; Support</h1>
          <p className="text-sm text-muted-foreground">We're here to help you grow.</p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-card px-4 shadow-card">
        <h2 className="pt-4 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Common questions
        </h2>
        <Accordion type="single" collapsible>
          {faqs.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`} className={i === faqs.length - 1 ? "border-b-0" : undefined}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Still stuck?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Chat to us directly on WhatsApp and we'll sort it out together.
        </p>
        <Button asChild size="lg" variant="whatsapp" className="mt-4 w-full">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> Chat on WhatsApp
          </a>
        </Button>
        <p className="mt-3 text-center text-xs text-muted-foreground">+27 60 689 7098</p>
      </section>
    </main>
  );
}
