// Settings come from environment variables (Coolify). Business facts match the website (confirmed 27 Nov 2026).
const env = (k: string, fallback = "") => process.env[k] ?? fallback;

export const config = {
  port: Number(env("PORT", "8080")),
  databaseUrl: env("DATABASE_URL"),
  meta: {
    graphVersion: env("META_GRAPH_VERSION", "v25.0"),
    phoneNumberId: env("META_PHONE_NUMBER_ID"),
    wabaId: env("META_WABA_ID", "1164397979661619"),
    accessToken: env("META_ACCESS_TOKEN"),
    appSecret: env("META_APP_SECRET"),
    verifyToken: env("META_VERIFY_TOKEN"),
  },
  ownerPhone: env("OWNER_PHONE", "919925618889"),
  anthropicKey: env("ANTHROPIC_API_KEY"),
  slackWebhook: env("SLACK_WEBHOOK_URL"),
  crm: { webhookUrl: env("MODUSYS_WEBHOOK_URL"), webhookSecret: env("THEFURN_WEBHOOK_SECRET") },
  knowledgeUrl: env("KNOWLEDGE_URL", "https://www.thefurn.co/llms-full.txt"),
};

export const business = {
  name: "The Furn",
  phone: "+91 99256 18895",
  // The bot's own number has no team inbox: people reach the team on the business number
  teamChat: "https://wa.me/919925618895",
  studio: "220, 219 Sumerru Business Corner, near Park Inn by Radisson Blue, Pal Gam, Surat, Gujarat 394510",
  maps: "https://maps.app.goo.gl/4Uj64GrYCCQEvjfF9",
  hours: "Monday to Saturday, 10 AM to 7 PM (Sunday closed)",
  website: "https://www.thefurn.co",
};

// Booking rules: Mon–Sat, three slots, same for site and studio visits, up to 14 days ahead
export const booking = {
  daysAhead: 14,
  slots: [
    { id: "s1", label: "10 AM – 1 PM", startHour: 10 },
    { id: "s2", label: "2 PM – 5 PM", startHour: 14 },
    { id: "s3", label: "5 PM – 7 PM", startHour: 17 },
  ],
  services: [
    { id: "kitchen", label: "Modular kitchen" },
    { id: "wardrobe", label: "Wardrobes" },
    { id: "tv", label: "TV unit / living" },
    { id: "bedroom", label: "Bedroom furniture" },
    { id: "office", label: "Office furniture" },
    { id: "home", label: "Complete home" },
    { id: "other", label: "Something else" },
  ],
  // Same ranges and tiers as the website contact form (titles kept within WhatsApp's 24-character limit)
  budgets: [
    { id: "3-5", label: "₹3 – 5 lakh", tier: "Essential" },
    { id: "5-10", label: "₹5 – 10 lakh", tier: "Standard" },
    { id: "10-20", label: "₹10 – 20 lakh", tier: "Premium" },
    { id: "20-50", label: "₹20 – 50 lakh", tier: "Signature" },
    { id: "50-100", label: "₹50 lakh – 1 crore", tier: "Luxury" },
    { id: "100+", label: "₹1 crore and above", tier: "Ultra" },
    { id: "unlimited", label: "No fixed budget", tier: "Ultra" },
    { id: "unsure", label: "Not sure yet", tier: "Not given" },
  ],
};

// Hours a team reply keeps the bot quiet in that chat
export const TEAM_PAUSE_HOURS = 12;
