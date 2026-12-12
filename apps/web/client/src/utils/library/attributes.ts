/**
 * Attribute names the library stores are the JSX names (what gets written to code); previews need
 * the HTML names back. Shared by the converter and the serializers.
 */
export const JSX_FROM_HTML: Record<string, string> = {
    class: 'className',
    for: 'htmlFor',
    tabindex: 'tabIndex',
    colspan: 'colSpan',
    rowspan: 'rowSpan',
    autocomplete: 'autoComplete',
    autofocus: 'autoFocus',
    datetime: 'dateTime',
    maxlength: 'maxLength',
    minlength: 'minLength',
    readonly: 'readOnly',
    srcset: 'srcSet',
    popovertarget: 'popoverTarget',
    'stroke-linecap': 'strokeLinecap',
    'stroke-linejoin': 'strokeLinejoin',
    'stroke-width': 'strokeWidth',
    'stroke-miterlimit': 'strokeMiterlimit',
    'stroke-dasharray': 'strokeDasharray',
    'stroke-dashoffset': 'strokeDashoffset',
    'fill-rule': 'fillRule',
    'clip-rule': 'clipRule',
    'fill-opacity': 'fillOpacity',
    'stroke-opacity': 'strokeOpacity',
    'clip-path': 'clipPath',
};

export const HTML_FROM_JSX: Record<string, string> = {
    ...Object.fromEntries(Object.entries(JSX_FROM_HTML).map(([html, jsx]) => [jsx, html])),
    defaultChecked: 'checked',
    defaultValue: 'value',
};

/** Attributes that are on or off: the library stores them as "true". */
export const BOOLEAN_ATTRIBUTES = new Set([
    'checked',
    'defaultChecked',
    'disabled',
    'required',
    'readOnly',
    'multiple',
    'open',
    'hidden',
    'autoFocus',
]);

export const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
