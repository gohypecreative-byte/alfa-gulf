export const DEPARTMENT_CONTACTS = [
  { label: "IT Department", email: "Sales.it@alfa-gulf.com" },
  { label: "Construction Department", email: "Sales@alfa-gulf.com" },
  { label: "Trading & General Queries", email: "info@alfa-gulf.com" },
] as const;

export const GENERAL_INQUIRY_EMAIL = "info@alfa-gulf.com";
export const COMPANY_PROFILE_URL = process.env.NEXT_PUBLIC_COMPANY_PROFILE_URL?.trim();
const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER?.replace(/[\s()+-]/g, "");
export const WHATSAPP_URL = whatsappNumber && /^[1-9]\d{7,14}$/.test(whatsappNumber)
  ? `https://wa.me/${whatsappNumber}`
  : undefined;
