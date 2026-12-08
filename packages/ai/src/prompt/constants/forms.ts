/**
 * How forms on the site reach the owner without any setup (plan 2B item 8). `{endpoint}` is the
 * project's own form address.
 */
export const CONTACT_FORM_PROMPT = `Forms on this site (contact, quote, booking, newsletter sign-up…) must send what visitors type to the site owner by email. Lathe does this for them, with no setup and no API keys:
- Post the form to {endpoint}. A plain HTML form works: <form action="{endpoint}" method="POST">. To stay on the page, send it with fetch (method POST, a FormData or JSON body, header Accept: application/json); the reply is {"ok": true} or {"ok": false, "error": "..."}. Show a friendly thank-you or error message in the page.
- Give every field a clear name attribute (name, email, phone, message…); the owner sees them as labels. Name the visitor's email field "email" so the owner can reply to it.
- Add a hidden bot trap: <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true">. Leave it empty.
- For a plain form, add <input type="hidden" name="_redirect" value="..."> with the full address of a thank-you page if the site has one.
- Never use a third-party form service, a mailto: link instead of a form, or a server route of the site itself to send email.`;
