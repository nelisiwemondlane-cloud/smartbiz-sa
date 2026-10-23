import { PDFDocument, StandardFonts } from "pdf-lib";

/** Local South African numbers become international WhatsApp recipients. */
export function invoiceWhatsAppUrl(phone: string, text: string): string {
  const raw = phone.trim();
  if (!raw) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  if (!/^[+\d\s().-]+$/.test(raw)) throw new Error("Enter a phone number for WhatsApp, not an email address");
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  if (!/^[1-9]\d{7,14}$/.test(digits)) throw new Error("Enter a valid phone number, including the country code for numbers outside South Africa");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Small, searchable PDF made from invoice data; no screenshots or network needed. */
export async function createInvoicePdf(text: string): Promise<Blob> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("SmartBiz SA invoice");
  pdf.setCreator("SmartBiz SA");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let page = pdf.addPage([595.28, 841.89]);
  let y = 790;
  const printable = (value: string) => Array.from(value).map((char) => {
    try { font.encodeText(char); return char; } catch { return "?"; }
  }).join("");
  for (const raw of text.split("\n")) {
    let line = "";
    const wrapped: string[] = [];
    for (const char of printable(raw)) {
      if (font.widthOfTextAtSize(line + char, 11) > 491) {
        wrapped.push(line);
        line = "";
      }
      line += char;
    }
    wrapped.push(line);
    for (const part of wrapped) {
      if (y < 52) { page = pdf.addPage([595.28, 841.89]); y = 790; }
      page.drawText(part, { x: 52, y, size: 11, font });
      y -= 17;
    }
  }
  const bytes = await pdf.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export async function deliverInvoicePdf(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}