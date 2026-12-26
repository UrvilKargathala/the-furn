import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BUSINESS,
  CONTACT,
  SOCIAL_LINKS,
  STATS,
  formatCityList,
  formatCredentials,
  formatStudioHours,
  formatWarranty,
} from "../app/content/site";
import { homeFaqs, studioFacts, studioFaqs, trustStrip } from "../app/content/facts";

describe("site content social links", () => {
  it("exports named social links and derives BUSINESS.social and CONTACT links from them", () => {
    assert.deepEqual(BUSINESS.social, [
      SOCIAL_LINKS.instagram,
      SOCIAL_LINKS.pinterest,
      SOCIAL_LINKS.linkedin,
      SOCIAL_LINKS.googleProfile,
    ]);
    assert.equal(BUSINESS.googleProfile, SOCIAL_LINKS.googleProfile);
    assert.equal(CONTACT.instagram.href, SOCIAL_LINKS.instagram);
    assert.equal(CONTACT.pinterest, SOCIAL_LINKS.pinterest);
    assert.equal(CONTACT.linkedin, SOCIAL_LINKS.linkedin);
  });
});

describe("site content display helpers", () => {
  it("formats city lists with and without excluded hub or final conjunction", () => {
    assert.equal(
      formatCityList(),
      "Surat, Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune",
    );
    assert.equal(
      formatCityList({ exclude: BUSINESS.city }),
      "Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune",
    );
    assert.equal(
      formatCityList({ exclude: BUSINESS.city, conjunction: null }),
      "Mumbai, Navi Mumbai, Ahmedabad, Hyderabad, Pune",
    );
  });

  it("formats long and short warranty phrases from STATS.warrantyYears", () => {
    assert.equal(formatWarranty(), `${STATS.warrantyYears}-year`);
    assert.equal(formatWarranty("long"), "15-year");
    assert.equal(formatWarranty("short"), "15 yr");
  });

  it("formats studio hours for metadata, hero, info table, confirmation, and FAQs", () => {
    assert.equal(
      formatStudioHours(),
      "Monday to Saturday, 10 am to 7 pm. Closed on Sundays.",
    );
    assert.equal(
      formatStudioHours({ closed: false }),
      "Monday to Saturday, 10 am to 7 pm.",
    );
    assert.equal(
      formatStudioHours({ walkIns: "prefix", closed: false }),
      "Walk-ins welcome, Monday to Saturday, 10 am to 7 pm.",
    );
    assert.equal(
      formatStudioHours({ walkIns: "prefix", closed: "compact" }),
      "Walk-ins welcome, Monday to Saturday, 10 am to 7 pm. Closed Sundays.",
    );
    assert.equal(
      formatStudioHours({ walkIns: "suffix" }),
      "Monday to Saturday, 10 am to 7 pm. Closed on Sundays. Walk-ins welcome.",
    );
    assert.equal(
      formatStudioHours({ walkIns: "sentence", closed: "sentence" }),
      "Walk-ins are welcome Monday to Saturday, 10 am to 7 pm. The studio is closed on Sundays.",
    );
  });

  it("formats company credentials in all supported styles", () => {
    assert.equal(
      formatCredentials(),
      "Experience since 2004. THE FURN PROJECTS LLP established 2021.",
    );
    assert.equal(
      formatCredentials("compact"),
      "2004 · THE FURN PROJECTS LLP established 2021",
    );
    assert.equal(
      formatCredentials("clause"),
      "Experience since 2004; THE FURN PROJECTS LLP was established in 2021.",
    );
    assert.equal(
      formatCredentials("short"),
      "Since 2004. THE FURN PROJECTS LLP established 2021.",
    );
  });
});

describe("facts module formatted copy parity", () => {
  it("preserves exact production copy in homeFaqs, studioFacts, studioFaqs, and trustStrip", () => {
    const whatWeDo = homeFaqs.find((f) => f.q === "What does THE FURN do?");
    assert.ok(
      whatWeDo?.a.includes(
        "Experience since 2004; THE FURN PROJECTS LLP was established in 2021. Our studio is in Pal Gam, Surat, and we also serve Mumbai, Navi Mumbai, Ahmedabad, Hyderabad, Pune.",
      ),
    );

    const hoursFact = studioFacts.find(([k]) => k === "Hours");
    assert.equal(hoursFact?.[1], "Monday to Saturday, 10 am to 7 pm. Closed on Sundays.");

    const citiesFact = studioFacts.find(([k]) => k === "Cities we work in");
    assert.equal(
      citiesFact?.[1],
      "Surat, our home base, and Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune.",
    );

    const experienceFact = studioFacts.find(([k]) => k === "Experience");
    assert.equal(
      experienceFact?.[1],
      "Since 2004. THE FURN PROJECTS LLP established 2021. 250+ homes delivered.",
    );

    const walkInFaq = studioFaqs.find((f) => f.q === "Can I walk in without calling first?");
    assert.equal(
      walkInFaq?.a,
      "Yes. Walk-ins are welcome Monday to Saturday, 10 am to 7 pm. The studio is closed on Sundays. If you would like us to have your details ready, call or WhatsApp +91 99256 18895 before you come.",
    );

    const citiesFaq = studioFaqs.find((f) => f.q === "Which cities do you work in?");
    assert.equal(
      citiesFaq?.a,
      "Our studio is in Pal Gam, Surat, our home base. We also work in Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune.",
    );

    assert.deepEqual(trustStrip, [
      "20+ years of experience",
      "250+ homes",
      "15-year hardware warranty",
      "45-day delivery",
    ]);
  });
});
