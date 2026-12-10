import { Language } from '@onlook/constants';
import { createTranslator, type useTranslations } from 'next-intl';
import en from '../../messages/en.json';

type Translator = ReturnType<typeof useTranslations<never>>;

const english: Translator = createTranslator({ locale: Language.English, messages: en });
let current: Translator = english;

/** Called by `FriendlyErrors` with the app's active translator; `null` falls back to English. */
export function registerStoreTranslator(t: Translator | null) {
    current = t ?? english;
}

/**
 * The translator for code outside React (MobX stores, helpers), where `useTranslations` can't run:
 * `st()(transKeys.a.b)`. Uses the user's language once the app has mounted, English before that.
 */
export function st(): Translator {
    return current;
}
