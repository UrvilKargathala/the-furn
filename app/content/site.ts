// Site-wide settings: media host, contact details, nav links, headline stats and form options.
// Change contact details or stats here and every page updates.

// Production serves videos from media.thefurn.co; `next dev` plays the local copy in public/media (symlink to ~/the-furn-media)
export const MEDIA = process.env.NEXT_PUBLIC_MEDIA_BASE ?? (process.env.NODE_ENV === "development" ? "/media" : "https://media.thefurn.co");
// Unsplash placeholder ids still used in a few places; local paths pass straight through
export const img = (id: string, w = 1600) => id.startsWith("/") ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const SITE_URL = "https://www.thefurn.co";

const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/thefurn.co/",
  pinterest: "https://in.pinterest.com/thefurnprojects/",
  linkedin: "https://www.linkedin.com/company/the-furn-projects/",
  googleProfile: "https://maps.app.goo.gl/4Uj64GrYCCQEvjfF9",
} as const;

// Business facts used by page metadata, structured data (schema.org) and llms.txt
export const BUSINESS = {
  name: "THE FURN",
  legalName: "THE FURN PROJECTS LLP",
  // Other names people and Google use: the logo form, and the name on the Google Business Profile
  alternateName: ["THE FURN", "THE FURN PROJECTS", "The Furn Modular Furniture"],
  tagline: "Tailored modular furniture in Surat",
  description: "THE FURN is a modular furniture provider in Surat, Gujarat. Design and execution. Experience since 2004. THE FURN PROJECTS LLP established 2021. We design modular kitchens, wardrobes, TV units, bedroom furniture, office furniture and furniture for the whole home, guide clients to premium, durable hardware, and manage execution. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our team, made to measure. Delivery is 45 days from design sign-off to handover. The studio is in Pal Gam, Surat. Walk-ins are welcome. We serve Surat, Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune.",
  founded: "2021", // THE FURN PROJECTS LLP
  experienceSince: "2004",
  street: "220, 219 Sumerru Business Corner, near Park Inn by Radisson Blue, Pal Gam",
  city: "Surat",
  region: "Gujarat",
  postalCode: "394510",
  country: "IN",
  // Exact studio pin, from the Google Business Profile
  geo: { lat: 21.1870885, lng: 72.7858475 },
  // Public link to the Google Business Profile (Maps listing with reviews)
  googleProfile: SOCIAL_LINKS.googleProfile,
  social: [SOCIAL_LINKS.instagram, SOCIAL_LINKS.pinterest, SOCIAL_LINKS.linkedin, SOCIAL_LINKS.googleProfile],
};

const ADDRESS = `${BUSINESS.street}, ${BUSINESS.city}, ${BUSINESS.region} ${BUSINESS.postalCode}`;

export const CONTACT = {
  phone: { label: "+91 99256 18895", href: "tel:+919925618895" },
  // "WhatsApp us" buttons open the team's chat on 99256 18895
  whatsapp: "https://wa.me/919925618895?text=" + encodeURIComponent("Hi THE FURN, I'd like to visit the studio to see more."),
  // "Book a visit on WhatsApp" opens the booking bot (+91 72268 98889), which takes the visit and sends it to the CRM
  whatsappBooking: "https://wa.me/917226898889?text=" + encodeURIComponent("Hi, I'd like to book a visit."),
  email: "info@thefurn.co",
  address: ADDRESS,
  // "Open in Google Maps" opens the business listing itself (address, hours, reviews)
  maps: BUSINESS.googleProfile,
  instagram: { label: "@thefurn.co", href: SOCIAL_LINKS.instagram },
  pinterest: SOCIAL_LINKS.pinterest,
  linkedin: SOCIAL_LINKS.linkedin,
  hours: "Monday to Saturday, 10 am to 7 pm",
  closed: "Closed on Sundays",
  walkIns: "Walk-ins welcome",
};

// Headline numbers shown on the Home, Services and Studio pages
export const STATS = {
  years: 20, // experience since 2004; THE FURN PROJECTS LLP established 2021 (BUSINESS.founded)
  homes: 250,
  cities: ["Surat", "Mumbai", "Navi Mumbai", "Ahmedabad", "Hyderabad", "Pune"],
  warrantyYears: 15,
};

export const links = [["Home", "/"], ["Services", "/services"], ["Works", "/works"], ["Studio", "/studio"], ["Process", "/process"], ["Blog", "/blog"], ["Contact us", "/contact"]];

// Contact form: budget ranges (from 1 lakh up to unlimited). The tier tells us what kind of customer is enquiring.
export const budgets = [
  { v: "3-5", t: "₹3 – 5 lakh", tier: "Essential" },
  { v: "5-10", t: "₹5 – 10 lakh", tier: "Standard" },
  { v: "10-20", t: "₹10 – 20 lakh", tier: "Premium" },
  { v: "20-50", t: "₹20 – 50 lakh", tier: "Signature" },
  { v: "50-100", t: "₹50 lakh – 1 crore", tier: "Luxury" },
  { v: "100+", t: "₹1 crore and above", tier: "Ultra" },
  { v: "unlimited", t: "Unlimited / no fixed budget", tier: "Ultra" },
];
// Contact form: what a vendor / supplier / partner offers (vendor enquiries skip service and budget)
export const supplyTypes = ["Plywood & boards", "Laminates & veneers", "Hardware & fittings", "Glass & mirrors", "Lighting", "Stone & tiles", "Paint & finishes", "Contractor / labour", "Other"];
export const enquiryTypes = ["Modular kitchen", "Wardrobes", "Living room & TV unit", "Bedroom furniture", "Office furniture", "Complete interior", "Other"];
