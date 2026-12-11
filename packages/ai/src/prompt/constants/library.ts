/**
 * Building from the library (HyperUI and others) instead of from a blank page. The pieces are
 * plain HTML and Tailwind; `search_library` and `get_library_block` are read-only.
 */
export const LIBRARY_PROMPT = `Build from the library, not from a blank page:
- Before you build a new section, page or UI block for a website or web app (header, hero, features, pricing, FAQ, testimonials, team, contact form, footer, sidebar, table, modal, dashboard…), call search_library, then get_library_block for the one or two best matches. They are professionally designed and already responsive and accessible.
- The library has many different layouts for each kind of section. Choose the one that fits this person's content and tone, and use different layouts for different sections so the page doesn't look like every other site.
- A piece is a starting point: replace its placeholder text, links, logos and images with the person's own content, drop parts that don't fit, change its layout where that helps, and keep it on the site's brand (tokens, fonts, corner radius). Never paste one in unchanged.
- If nothing fits, build it yourself. The library is for websites and web apps only, not mobile (Expo) apps.
- Pieces are plain markup and Tailwind classes: don't install packages for them.`;
