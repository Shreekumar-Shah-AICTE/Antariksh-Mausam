/** The three copy dictionaries, one per supported language. */
import type { Language } from '../../shared/config/languages.js';
import { en, type Copy } from './en.js';
import { gu } from './gu.js';
import { hi } from './hi.js';

export type { Copy };

export const COPY: Readonly<Record<Language, Copy>> = { en, hi, gu };
