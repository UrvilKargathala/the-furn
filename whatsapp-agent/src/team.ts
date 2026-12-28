// Messages to the team number (OWNER_PHONE; set it to "off" to disable, e.g. when the bot runs on that number itself).
import { config } from "./config.js";
import { windowOpen } from "./db.js";
import { oneLine, sendTemplate, sendText } from "./meta.js";

/** The team number as digits only, or "" when alerts are off */
export const teamPhone = () => config.ownerPhone.replace(/\D/g, "");

/**
 * Inside the team number's 24-hour window the full text is sent; outside it Meta drops free-form messages without
 * an error, so the approved "team_alert" template carries a one-line summary instead (template parameters may not
 * contain line breaks). Failures are logged, never thrown, so a customer's booking is never lost because an alert failed.
 */
export async function alertTeam(body: string): Promise<boolean> {
  const to = teamPhone();
  if (!to) {
    console.log("team alert off (OWNER_PHONE=off):", oneLine(body).slice(0, 120));
    return false;
  }
  try {
    if (await windowOpen(to)) await sendText(to, body);
    else await sendTemplate(to, "team_alert", [oneLine(body)]);
    return true;
  } catch (e) {
    console.error("team alert failed", (e as Error).message);
    return false;
  }
}
