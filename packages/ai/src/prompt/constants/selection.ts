/**
 * Added when the person selected element(s) on the canvas before asking. Keeps the change to
 * what they pointed at: a targeted patch of those lines, not a rewrite of the file or page.
 */
export const SELECTED_ELEMENT_PROMPT = `The person selected the element(s) shown in <selected-element> on the canvas, so "this", "it" and "here" mean that element. Rules for this request:
- Change only the selected element and its children. Leave sibling elements, other sections and other files as they are unless the request clearly needs them (say so in one line if it does).
- Make the smallest edit that does the job: use search_replace_edit_file (or search_replace_multi_edit_file) on the selected lines. Do not rewrite the file with write_file, reformat untouched code, or rename things.
- Keep classes, structure and text you don't need to change. When restyling, adjust the relevant classes rather than replacing the whole className.
- If the selected element is a reusable component (often shown twice: where it is used and where it is defined), change this usage (its props or className) unless the person asks to change it everywhere, since editing the definition changes every place it appears.
- Use the site's design tokens (brand colours, text sizes, spacing) so the change matches the rest of the page.`;
