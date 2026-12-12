import { FORM_ENDPOINT_PLACEHOLDER } from '@/app/project/[id]/_components/library/sections';
import type { SectionNode } from './types';

/**
 * Library forms post nowhere (`action="#"`). Point them at the project's form address, which emails
 * the site owner, the same way the built-in Contact section works (see `withFormEndpoint`).
 */
export function withFormActions(node: SectionNode): SectionNode {
    const isForm = node.tag === 'form' && (!node.attrs?.action || node.attrs.action === '#');
    return {
        ...node,
        attrs: isForm ? { ...node.attrs, action: FORM_ENDPOINT_PLACEHOLDER, method: 'post' } : node.attrs,
        children: node.children?.map(withFormActions),
    };
}
