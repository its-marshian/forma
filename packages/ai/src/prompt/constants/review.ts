/**
 * When to look at the result. The review_design tool returns screenshots and automatic checks;
 * the model critiques them against the design benchmark's rubric and fixes what it finds.
 */
export const DESIGN_REVIEW_PROMPT = `Check your work visually:
- After you build pages or make changes the person will see (layout, colours, type, new sections), call review_design once the changes have been saved and the preview has had a moment to update. It shows you screenshots of the live screens on desktop and phone, plus automatic checks.
- Fix what it finds: every real issue it lists, then anything in the screenshots that looks unprofessional (uneven spacing, weak hierarchy, poor contrast, cramped or broken phone layout, filler text).
- Review again only if you changed something, and at most twice per request, so the person isn't kept waiting.
- Skip the review for changes nobody can see (refactors, config, copy fixes the person dictated word for word).`;
