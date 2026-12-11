/** Draft templates. Output is only ever a draft; a human approves and sends. */

export type DraftContext = { tradingName: string; area?: string | null; sector?: string | null; sender: string };

const name = (c: DraftContext) => c.tradingName.trim() || "there";

export const DRAFT_TEMPLATES = {
  whatsapp_intro: (c: DraftContext) =>
    `Hello ${name(c)}, this is ${c.sender} from Convergeo, a Zambian online marketplace for products (shop at vergeo5.com). ` +
    `We are inviting a small group of Lusaka shops to sell on Convergeo. Customers pay with MTN or Airtel Mobile Money and the payment is held by Convergeo until the order is completed. ` +
    `May I tell you more? Reply STOP and I will not message you again.`,
  whatsapp_send_info: (c: DraftContext) =>
    `Hello ${name(c)}, thank you for your time. As promised, here is a short summary of how selling on Convergeo works: you list your products, customers order and pay by Mobile Money, and you are paid once the order is completed. ` +
    `I can visit ${c.area ? `you in ${c.area}` : "your shop"} to help you list your first products. When suits you? Reply STOP to opt out.`,
  whatsapp_visit: (c: DraftContext) =>
    `Hello ${name(c)}, confirming our visit. Please let me know if the time needs to change. ${c.sender}, Convergeo. Reply STOP to opt out.`,
  whatsapp_callback: (c: DraftContext) =>
    `Hello ${name(c)}, ${c.sender} from Convergeo. I tried to reach you about selling your products on Convergeo. When is a good time to call? Reply STOP to opt out.`,
  email_intro_subject: (c: DraftContext) => `Selling ${c.sector ?? "your products"} on Convergeo`,
  email_intro_body: (c: DraftContext) =>
    `Hello ${name(c)},\n\n${c.sender} from Convergeo here. Convergeo is a Zambian online marketplace for products (vergeo5.com). ` +
    `We are inviting a small group of Lusaka shops to sell on it. Customers pay with MTN or Airtel Mobile Money, and the payment is held by Convergeo until the order is completed.\n\n` +
    `If you would like to know more, just reply to this email.\n\nRegards,\n${c.sender}\nConvergeo`,
} as const;

export const UNSUBSCRIBE_TEXT_LINE = "If you do not want to hear from us again, unsubscribe here:";

/** Append the mandatory unsubscribe footer to an email body. */
export function withUnsubscribeFooter(body: string, unsubscribeUrl: string): string {
  return `${body}\n\n--\n${UNSUBSCRIBE_TEXT_LINE} ${unsubscribeUrl}`;
}

/** Headers required on every prospect email. */
export function unsubscribeHeaders(unsubscribeUrl: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${unsubscribeUrl}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** Editing an approved draft invalidates the approval. */
export function stateAfterEdit(_prev: "draft" | "approved" | "used" | "rejected"): "draft" {
  return "draft";
}

export type TemplateKey = "whatsapp_intro" | "whatsapp_send_info" | "whatsapp_visit" | "whatsapp_callback" | "email_intro";
export const TEMPLATE_KEYS: readonly TemplateKey[] = ["whatsapp_intro", "whatsapp_send_info", "whatsapp_visit", "whatsapp_callback", "email_intro"];

export function renderTemplate(key: TemplateKey, c: DraftContext): { channel: "whatsapp" | "email"; subject: string | null; body: string } {
  if (key === "email_intro") return { channel: "email", subject: DRAFT_TEMPLATES.email_intro_subject(c), body: DRAFT_TEMPLATES.email_intro_body(c) };
  return { channel: "whatsapp", subject: null, body: DRAFT_TEMPLATES[key](c) };
}
