import { formatZAR } from "@/lib/currency";

function niceDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

/** A polite payment reminder the owner can edit before sending. */
export function reminderMessage(input: { clientName: string; number: string; total: number; dueOn: string | null; businessName?: string | undefined; overdue: boolean }): string {
  const hello = input.clientName ? `Hi ${input.clientName.split(" ")[0]},` : "Hi,";
  const due = input.dueOn ? (input.overdue ? ` which was due on ${niceDate(input.dueOn)}` : ` which is due on ${niceDate(input.dueOn)}`) : "";
  const from = input.businessName ? `\n\nThank you,\n${input.businessName}` : "\n\nThank you!";
  return `${hello} I hope you're well. This is a friendly reminder about invoice ${input.number} for ${formatZAR(input.total)}${due}. If you've already paid, please ignore this message. Let me know if you have any questions.${from}`;
}
