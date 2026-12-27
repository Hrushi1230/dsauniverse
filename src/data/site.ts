/** Where the site is published. Link previews need full addresses, not paths. */
export const SITE_URL = "https://dsauniverse-one.vercel.app";

/** The picture shown when a link is shared. Drawn by `docs/og-image.html`. */
export const PREVIEW_IMAGE = {
  url: `${SITE_URL}/og-image.png`,
  width: 1200,
  height: 630,
  alt: "Algora. See the algorithm think. A search walking down a binary tree to find 60.",
} as const;

/**
 * The one address people can write to. It is shown on the contact, privacy and
 * terms pages. While it is `null` those pages say plainly that there is no
 * address yet, instead of showing one nobody reads.
 */
export const CONTACT_EMAIL: string | null = null;

/** The sentence used wherever the site tells people how to get in touch. */
export function contactSentence(email: string | null = CONTACT_EMAIL): string {
  return email
    ? `Write to [${email}](mailto:${email}).`
    : "Algora does not have a public contact address yet. One will be published on the [contact page](/contact).";
}
