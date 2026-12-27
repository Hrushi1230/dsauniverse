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
