import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import {
  ArrowLeft, BarChart3, CalendarDays, Check, Clipboard, LoaderCircle,
  FileText, Megaphone, Plus, Rocket, Send, Sparkles, Target, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { businessQuery } from "@/lib/invoices";
import { transactionsQuery } from "@/lib/transactions";
import { formatZAR } from "@/lib/currency";
import {
  addMarketingAsset,
  campaignMetrics,
  MARKETING_FORMATS,
  MARKETING_LANGUAGES,
  MARKETING_PLATFORMS,
  MARKETING_TONES,
  marketingGenerationSchema,
  readMarketingAssets,
  removeMarketingAsset,
  writeMarketingAssets,
  type MarketingArea,
  type MarketingAsset,
  type MarketingFormat,
  type MarketingGenerationInput,
  type MarketingLanguage,
  type MarketingPlatform,
  type MarketingTone,
} from "@/lib/marketing";
import { generateMarketingCopy } from "@/lib/marketing.functions";
import { supabase } from "@/integrations/supabase/client";
import { rangeReport } from "@/lib/reports";

type MarketingTab = "dashboard" | "content" | "ads" | "calendar" | "strategy" | "performance";

const areas: { value: MarketingTab; label: string; icon: typeof Sparkles }[] = [
  { value: "dashboard", label: "Overview", icon: BarChart3 },
  { value: "content", label: "Content", icon: FileText },
  { value: "ads", label: "Ads", icon: Megaphone },
  { value: "calendar", label: "Calendar", icon: CalendarDays },
  { value: "strategy", label: "Strategy", icon: Target },
  { value: "performance", label: "Performance", icon: Rocket },
];

const initialGeneration: MarketingGenerationInput = {
  platform: "Facebook",
  format: "caption",
  productOrService: "",
  objective: "",
  audience: "",
  offer: "",
  businessCategory: "",
  tone: "Friendly",
  language: "English",
};

function localToday() {
  return format(new Date(), "yyyy-MM-dd");
}

function displayDate(value: string | null) {
  if (!value) return "No date set";
  const date = value.includes("T") ? new Date(value) : new Date(`${value}T00:00:00`);
  return date.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

function makeAsset(area: MarketingArea, fields: Omit<MarketingAsset, "id" | "area" | "createdAt">): MarketingAsset {
  return { ...fields, id: crypto.randomUUID(), area, createdAt: new Date().toISOString() };
}

export function MarketingWorkspace({ userId }: { userId: string }) {
  const [assets, setAssets] = useState<MarketingAsset[]>([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<MarketingTab>("dashboard");
  const business = useQuery(businessQuery);
  const transactions = useQuery(transactionsQuery);
  const products = useQuery({
    queryKey: ["marketing-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("inventory_items").select("product_name").order("product_name").limit(100);
      if (error) throw error;
      return (data ?? []).map((row) => row.product_name).filter(Boolean);
    },
  });

  useEffect(() => {
    setAssets(readMarketingAssets(window.localStorage, userId));
    setReady(true);
  }, [userId]);

  function persist(assetList: MarketingAsset[]) {
    if (!ready) return;
    try {
      writeMarketingAssets(window.localStorage, userId, assetList);
      setAssets(assetList);
      return true;
    } catch {
      toast.error("This device could not save the marketing record. Free up storage and try again.");
      return false;
    }
  }

  function saveAsset(asset: MarketingAsset) {
    if (persist(addMarketingAsset(assets, asset))) toast.success("Saved on this device");
  }

  function deleteAsset(id: string) {
    if (typeof window !== "undefined" && window.confirm("Delete this saved marketing record?")) {
      if (persist(removeMarketingAsset(assets, id))) toast.success("Marketing record deleted");
    }
  }

  const today = localToday();
  const upcoming = assets
    .filter((asset) => asset.area === "calendar" && asset.scheduledFor && asset.scheduledFor >= today)
    .sort((a, b) => (a.scheduledFor ?? "").localeCompare(b.scheduledFor ?? ""));
  const recentDrafts = assets.filter((asset) => asset.area === "content").slice(0, 3);
  const campaignRecords = assets.filter((asset) => asset.area === "campaign");
  const businessName = business.data?.trading_name?.trim();
  const month = format(new Date(), "yyyy-MM");
  const salesReport = rangeReport(transactions.data ?? [], `${month}-01`, `${month}-31`);

  return (
    <main className="px-4 pb-8 pt-8">
      <Button asChild variant="ghost" className="mb-4"><Link to="/dashboard"><ArrowLeft /> Dashboard</Link></Button>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><Sparkles className="h-5 w-5" /></div>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold">Marketing Assistant</h1>
          <p className="mt-1 text-sm text-muted-foreground">{businessName || "BizMind SA"}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">Saved on this device for your signed-in account; drafts and calendar entries do not sync across devices.</p>

      <Tabs value={tab} onValueChange={(value) => {
        const selected = areas.find((area) => area.value === value);
        if (selected) setTab(selected.value);
      }} className="mt-5">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1">
          {areas.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="flex h-14 flex-col gap-1 px-1 text-[11px]">
              <Icon className="h-4 w-4" />{label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="dashboard" forceMount className="mt-5 space-y-5">
          <section aria-label="Marketing overview">
            <div className="grid grid-cols-2 gap-3">
              <OverviewStat icon={<FileText />} label="Saved drafts" value={String(assets.filter((asset) => asset.area === "content").length)} />
              <OverviewStat icon={<CalendarDays />} label="Upcoming" value={String(upcoming.length)} />
              <OverviewStat icon={<Send />} label="Sales this month" value={transactions.isPending ? "…" : formatZAR(salesReport.sales)} />
              <OverviewStat icon={<Target />} label="Profit this month" value={transactions.isPending ? "…" : formatZAR(salesReport.profit)} />
            </div>
            {transactions.isError && <p role="alert" className="mt-3 text-sm text-muted-foreground">Sales summary unavailable. Your records have not changed.</p>}
            <p className="mt-3 text-xs text-muted-foreground">Sales and profit come from your BizMind records; they are not attributed to individual campaigns.</p>
          </section>

          <section className="border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold">Upcoming calendar</h2><Button variant="ghost" size="sm" onClick={() => setTab("calendar")}>View calendar</Button></div>
            {upcoming.length ? <AssetList assets={upcoming.slice(0, 3)} onDelete={deleteAsset} showDate /> : <p className="text-sm text-muted-foreground">No upcoming marketing entries.</p>}
          </section>

          <section className="border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold">Recent drafts</h2><Button variant="ghost" size="sm" onClick={() => setTab("content")}>Open content</Button></div>
            {recentDrafts.length ? <AssetList assets={recentDrafts} onDelete={deleteAsset} /> : <p className="text-sm text-muted-foreground">No saved content yet.</p>}
          </section>
        </TabsContent>

        <TabsContent value="content" forceMount className="mt-5">
          <GenerationPanel mode="content" products={products.data ?? []} onSave={saveAsset} />
        </TabsContent>

        <TabsContent value="ads" forceMount className="mt-5">
          <GenerationPanel mode="ads" products={products.data ?? []} onSave={saveAsset} />
        </TabsContent>

        <TabsContent value="calendar" forceMount className="mt-5">
          <CalendarPanel assets={assets} onSave={saveAsset} onDelete={deleteAsset} />
        </TabsContent>

        <TabsContent value="strategy" forceMount className="mt-5">
          <StrategyPanel assets={assets} onSave={saveAsset} onDelete={deleteAsset} />
        </TabsContent>

        <TabsContent value="performance" forceMount className="mt-5">
          <PerformancePanel assets={campaignRecords} report={salesReport} transactionsPending={transactions.isPending} onSave={saveAsset} onDelete={deleteAsset} />
        </TabsContent>
      </Tabs>

      {!ready && <p className="mt-4 text-sm text-muted-foreground">Loading your marketing records…</p>}
    </main>
  );
}

function OverviewStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-border bg-card p-3">
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
    <p className="mt-1 truncate font-display text-base font-bold">{value}</p>
  </div>;
}

function GenerationPanel({ mode, products, onSave }: { mode: "content" | "ads"; products: string[]; onSave: (asset: MarketingAsset) => void }) {
  const generate = useServerFn(generateMarketingCopy);
  const [form, setForm] = useState<MarketingGenerationInput>({ ...initialGeneration, format: mode === "ads" ? "ad headlines" : "caption" });
  const [result, setResult] = useState("");
  const mutation = useMutation({
    mutationFn: () => generate({ data: marketingGenerationSchema.parse(form) }),
    onSuccess: (value) => setResult(value.text),
    onError: (error: Error) => toast.error(error.message || "Marketing copy could not be generated."),
  });

  function updatePlatform(value: string) {
    const option = MARKETING_PLATFORMS.find((entry) => entry === value);
    if (option) setForm((current) => ({ ...current, platform: option }));
  }
  function updateFormat(value: string) {
    const option = MARKETING_FORMATS.find((entry) => entry === value);
    if (option) setForm((current) => ({ ...current, format: option }));
  }
  function updateTone(value: string) {
    const option = MARKETING_TONES.find((entry) => entry === value);
    if (option) setForm((current) => ({ ...current, tone: option }));
  }
  function updateLanguage(value: string) {
    const option = MARKETING_LANGUAGES.find((entry) => entry === value);
    if (option) setForm((current) => ({ ...current, language: option }));
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(result);
      toast.success("Marketing copy copied");
    } catch {
      toast.error("Could not copy this text on your device.");
    }
  }

  return <div className="space-y-5">
    <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Platform" id={`${mode}-platform`}>
          <Select value={form.platform} onValueChange={updatePlatform}>
            <SelectTrigger id={`${mode}-platform`}><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_PLATFORMS.map((platform) => <SelectItem key={platform} value={platform}>{platform}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Content type" id={`${mode}-format`}>
          <Select value={form.format} onValueChange={updateFormat}>
            <SelectTrigger id={`${mode}-format`}><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_FORMATS.map((format) => <SelectItem key={format} value={format}>{format}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Product or service" id={`${mode}-product`}>
        <Input id={`${mode}-product`} list={`${mode}-products`} maxLength={160} required value={form.productOrService} onChange={(event) => setForm((current) => ({ ...current, productOrService: event.target.value }))} placeholder="e.g. Fresh vetkoek" />
        <datalist id={`${mode}-products`}>{products.map((product) => <option key={product} value={product} />)}</datalist>
      </Field>

      <Field label="Business type (optional)" id={`${mode}-category`}>
        <Input id={`${mode}-category`} maxLength={100} value={form.businessCategory} onChange={(event) => setForm((current) => ({ ...current, businessCategory: event.target.value }))} placeholder="e.g. Home bakery" />
      </Field>

      <Field label="Marketing objective" id={`${mode}-objective`}>
        <Input id={`${mode}-objective`} maxLength={240} required value={form.objective} onChange={(event) => setForm((current) => ({ ...current, objective: event.target.value }))} placeholder="e.g. Bring more customers to my stall" />
      </Field>

      <Field label="Target audience" id={`${mode}-audience`}>
        <Input id={`${mode}-audience`} maxLength={180} required value={form.audience} onChange={(event) => setForm((current) => ({ ...current, audience: event.target.value }))} placeholder="e.g. People near the Saturday market" />
      </Field>

      <Field label="Promotion or offer (optional)" id={`${mode}-offer`}>
        <Input id={`${mode}-offer`} maxLength={180} value={form.offer} onChange={(event) => setForm((current) => ({ ...current, offer: event.target.value }))} placeholder="Only if you have a real offer" />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Tone" id={`${mode}-tone`}>
          <Select value={form.tone} onValueChange={updateTone}>
            <SelectTrigger id={`${mode}-tone`}><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_TONES.map((tone) => <SelectItem key={tone} value={tone}>{tone}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Language" id={`${mode}-language`}>
          <Select value={form.language} onValueChange={updateLanguage}>
            <SelectTrigger id={`${mode}-language`}><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_LANGUAGES.map((language) => <SelectItem key={language} value={language}>{language}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? <><LoaderCircle className="motion-safe:animate-spin" /> Writing…</> : <><Sparkles /> Generate copy</>}
      </Button>
    </form>

    {mutation.isError && <p role="alert" className="text-sm text-expense">{mutation.error.message}</p>}
    {result && <section aria-label="Generated copy" className="border-t border-border pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-semibold">Generated copy</h2>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => void copyResult()}><Clipboard className="h-4 w-4" /> Copy</Button>
          <Button type="button" size="sm" onClick={() => onSave(makeAsset("content", {
            title: `${form.productOrService.trim()} · ${form.format}`,
            body: result,
            platform: form.platform,
            scheduledFor: null,
            details: { format: form.format, objective: form.objective, audience: form.audience, language: form.language },
          }))}><Check className="h-4 w-4" /> Save draft</Button>
        </div>
      </div>
      <div className="whitespace-pre-wrap rounded-xl border border-border bg-card p-4 text-sm leading-6">{result}</div>
    </section>}
  </div>;
}

function CalendarPanel({ assets, onSave, onDelete }: { assets: MarketingAsset[]; onSave: (asset: MarketingAsset) => void; onDelete: (id: string) => void }) {
  const drafts = assets.filter((asset) => asset.area === "content");
  const upcoming = assets.filter((asset) => asset.area === "calendar" && asset.scheduledFor && asset.scheduledFor >= localToday()).sort((a, b) => (a.scheduledFor ?? "").localeCompare(b.scheduledFor ?? ""));
  const past = assets.filter((asset) => asset.area === "calendar" && asset.scheduledFor && asset.scheduledFor < localToday()).sort((a, b) => (b.scheduledFor ?? "").localeCompare(a.scheduledFor ?? ""));
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<MarketingPlatform>("Facebook");
  const [scheduledFor, setScheduledFor] = useState(localToday());
  const [body, setBody] = useState("");
  const [savedDraft, setSavedDraft] = useState("");

  function chooseDraft(id: string) {
    setSavedDraft(id);
    const selected = drafts.find((draft) => draft.id === id);
    if (!selected) return;
    setTitle(selected.title);
    setBody(selected.body);
    const selectedPlatform = MARKETING_PLATFORMS.find((value) => value === selected.platform);
    if (selectedPlatform) setPlatform(selectedPlatform);
  }

  return <div className="space-y-6">
    <form className="space-y-4 border-b border-border pb-5" onSubmit={(event) => {
      event.preventDefault();
      onSave(makeAsset("calendar", { title: title.trim(), body: body.trim(), platform, scheduledFor, details: { sourceDraft: savedDraft || null } }));
      setTitle(""); setBody(""); setSavedDraft("");
    }}>
      <h2 className="font-display font-semibold">Add calendar entry</h2>
      {drafts.length > 0 && <Field label="Start from a saved draft" id="calendar-draft">
        <Select value={savedDraft} onValueChange={chooseDraft}>
          <SelectTrigger id="calendar-draft"><SelectValue placeholder="Choose a saved draft" /></SelectTrigger>
          <SelectContent>{drafts.map((draft) => <SelectItem key={draft.id} value={draft.id}>{draft.title}</SelectItem>)}</SelectContent>
        </Select>
      </Field>}
      <Field label="Entry title" id="calendar-title"><Input id="calendar-title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Saturday market special" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Platform" id="calendar-platform">
          <Select value={platform} onValueChange={(value) => { const match = MARKETING_PLATFORMS.find((item) => item === value); if (match) setPlatform(match); }}>
            <SelectTrigger id="calendar-platform"><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_PLATFORMS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Date" id="calendar-date"><Input id="calendar-date" type="date" min={localToday()} required value={scheduledFor} onChange={(event) => setScheduledFor(event.target.value)} /></Field>
      </div>
      <Field label="Post or campaign notes" id="calendar-copy"><Textarea id="calendar-copy" rows={4} maxLength={4000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Add the copy or notes you want to use." /></Field>
      <Button type="submit" className="w-full"><Plus /> Add to calendar</Button>
    </form>

    <section><h2 className="mb-3 font-display font-semibold">Upcoming</h2>{upcoming.length ? <AssetList assets={upcoming} onDelete={onDelete} showDate /> : <p className="text-sm text-muted-foreground">No upcoming entries.</p>}</section>
    {past.length > 0 && <section className="border-t border-border pt-4"><h2 className="mb-3 font-display font-semibold">Past entries</h2><AssetList assets={past.slice(0, 8)} onDelete={onDelete} showDate /></section>}
  </div>;
}

function StrategyPanel({ assets, onSave, onDelete }: { assets: MarketingAsset[]; onSave: (asset: MarketingAsset) => void; onDelete: (id: string) => void }) {
  const strategies = assets.filter((asset) => asset.area === "strategy");
  const [goal, setGoal] = useState("");
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState<MarketingPlatform>("Facebook");
  const [reviewDate, setReviewDate] = useState("");
  const [actions, setActions] = useState("");

  return <div className="space-y-6">
    <form className="space-y-4 border-b border-border pb-5" onSubmit={(event) => {
      event.preventDefault();
      onSave(makeAsset("strategy", {
        title: goal.trim(),
        body: actions.trim(),
        platform,
        scheduledFor: reviewDate || null,
        details: { audience: audience.trim(), reviewDate: reviewDate || null },
      }));
      setGoal(""); setAudience(""); setReviewDate(""); setActions("");
    }}>
      <h2 className="font-display font-semibold">Marketing plan</h2>
      <Field label="Goal" id="strategy-goal"><Input id="strategy-goal" required maxLength={160} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="e.g. Get more repeat orders" /></Field>
      <Field label="Target audience" id="strategy-audience"><Input id="strategy-audience" required maxLength={180} value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="Who are you trying to reach?" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Main platform" id="strategy-platform">
          <Select value={platform} onValueChange={(value) => { const match = MARKETING_PLATFORMS.find((item) => item === value); if (match) setPlatform(match); }}>
            <SelectTrigger id="strategy-platform"><SelectValue /></SelectTrigger>
            <SelectContent>{MARKETING_PLATFORMS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Review date" id="strategy-review"><Input id="strategy-review" type="date" min={localToday()} value={reviewDate} onChange={(event) => setReviewDate(event.target.value)} /></Field>
      </div>
      <Field label="Actions and notes" id="strategy-actions"><Textarea id="strategy-actions" rows={5} maxLength={4000} value={actions} onChange={(event) => setActions(event.target.value)} placeholder="Write the actions you want to take." /></Field>
      <Button type="submit" className="w-full"><Check /> Save plan</Button>
    </form>
    <section><h2 className="mb-3 font-display font-semibold">Saved plans</h2>{strategies.length ? <AssetList assets={strategies} onDelete={onDelete} showDate /> : <p className="text-sm text-muted-foreground">No marketing plans saved.</p>}</section>
  </div>;
}

function PerformancePanel({ assets, report, transactionsPending, onSave, onDelete }: {
  assets: MarketingAsset[];
  report: ReturnType<typeof rangeReport>;
  transactionsPending: boolean;
  onSave: (asset: MarketingAsset) => void;
  onDelete: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<MarketingPlatform>("Facebook");
  const [spend, setSpend] = useState("");
  const [reach, setReach] = useState("");
  const [clicks, setClicks] = useState("");
  const [inquiries, setInquiries] = useState("");
  const [attributedSales, setAttributedSales] = useState("");

  function numberOrZero(value: string) {
    const result = Number(value);
    return Number.isFinite(result) && result >= 0 ? result : 0;
  }

  return <div className="space-y-6">
    <section>
      <h2 className="font-display font-semibold">BizMind sales records · {format(new Date(), "MMMM yyyy")}</h2>
      <dl className="mt-3 divide-y divide-border border-y border-border">
        <SummaryLine label="Sales received" value={transactionsPending ? "…" : formatZAR(report.sales)} />
        <SummaryLine label="Expenses" value={transactionsPending ? "…" : formatZAR(report.expenses)} />
        <SummaryLine label="Estimated profit" value={transactionsPending ? "…" : formatZAR(report.profit)} />
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">These amounts come from your sales and expense records; BizMind does not attribute them to a specific campaign.</p>
    </section>

    <form className="space-y-4 border-t border-border pt-5" onSubmit={(event) => {
      event.preventDefault();
      onSave(makeAsset("campaign", {
        title: title.trim(), body: "", platform, scheduledFor: null,
        details: {
          spend: numberOrZero(spend), reach: numberOrZero(reach), clicks: numberOrZero(clicks),
          inquiries: numberOrZero(inquiries), attributedSales: numberOrZero(attributedSales),
        },
      }));
      setTitle(""); setSpend(""); setReach(""); setClicks(""); setInquiries(""); setAttributedSales("");
    }}>
      <h2 className="font-display font-semibold">Record campaign results</h2>
      <p className="text-xs text-muted-foreground">Enter figures from your platform report. BizMind does not import them automatically.</p>
      <Field label="Campaign name" id="campaign-title"><Input id="campaign-title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. December market promotion" /></Field>
      <Field label="Platform" id="campaign-platform">
        <Select value={platform} onValueChange={(value) => { const match = MARKETING_PLATFORMS.find((item) => item === value); if (match) setPlatform(match); }}>
          <SelectTrigger id="campaign-platform"><SelectValue /></SelectTrigger>
          <SelectContent>{MARKETING_PLATFORMS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <NumberField id="campaign-spend" label="Spend (R)" value={spend} setValue={setSpend} />
        <NumberField id="campaign-reach" label="Reach" value={reach} setValue={setReach} />
        <NumberField id="campaign-clicks" label="Clicks" value={clicks} setValue={setClicks} />
        <NumberField id="campaign-inquiries" label="Inquiries" value={inquiries} setValue={setInquiries} />
      </div>
      <NumberField id="campaign-sales" label="Sales you attribute to this campaign (R)" value={attributedSales} setValue={setAttributedSales} />
      <Button type="submit" className="w-full"><Plus /> Save campaign results</Button>
    </form>

    <section className="border-t border-border pt-5">
      <h2 className="mb-3 font-display font-semibold">Saved campaign results</h2>
      {assets.length ? <ul className="space-y-3">{assets.map((asset) => {
        const metrics = campaignMetrics(asset.details);
        return <li key={asset.id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="break-words font-semibold">{asset.title}</h3><p className="text-xs text-muted-foreground">{asset.platform}</p></div>
            <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${asset.title}`} onClick={() => onDelete(asset.id)}><Trash2 /></Button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <SummaryLine label="Spend" value={formatZAR(numberOrZero(String(asset.details.spend ?? 0)))} />
            <SummaryLine label="Reach" value={formatCount(asset.details.reach)} />
            <SummaryLine label="Clicks" value={formatCount(asset.details.clicks)} />
            <SummaryLine label="Inquiries" value={formatCount(asset.details.inquiries)} />
            <SummaryLine label="Cost per inquiry" value={metrics.costPerInquiry === null ? "—" : formatZAR(metrics.costPerInquiry)} />
            <SummaryLine label="Click-through rate" value={metrics.clickThroughRate === null ? "—" : `${metrics.clickThroughRate.toFixed(1)}%`} />
            <SummaryLine label="Attributed sales" value={formatZAR(numberOrZero(String(asset.details.attributedSales ?? 0)))} />
            <SummaryLine label="Return on ad spend" value={metrics.returnOnAdSpend === null ? "—" : `${metrics.returnOnAdSpend.toFixed(2)}×`} />
          </dl>
        </li>;
      })}</ul> : <p className="text-sm text-muted-foreground">No campaign results recorded.</p>}
    </section>
  </div>;
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-1.5"><Label htmlFor={id}>{label}</Label>{children}</div>;
}

function NumberField({ id, label, value, setValue }: { id: string; label: string; value: string; setValue: (value: string) => void }) {
  return <Field label={label} id={id}><Input id={id} type="number" min="0" step="any" inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0" /></Field>;
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return <div className="flex min-w-0 items-center justify-between gap-2 py-2"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="shrink-0 text-sm font-semibold">{value}</dd></div>;
}

function formatCount(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? new Intl.NumberFormat("en-ZA").format(number) : "0";
}

function AssetList({ assets, onDelete, showDate = false }: { assets: MarketingAsset[]; onDelete: (id: string) => void; showDate?: boolean }) {
  return <ul className="divide-y divide-border border-y border-border">
    {assets.map((asset) => <li key={asset.id} className="flex min-w-0 items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold">{asset.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{asset.platform}{showDate ? ` · ${displayDate(asset.scheduledFor)}` : ` · ${displayDate(asset.createdAt)}`}</p>
        {asset.body && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{asset.body}</p>}
      </div>
      <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${asset.title}`} onClick={() => onDelete(asset.id)}><Trash2 /></Button>
    </li>)}
  </ul>;
}