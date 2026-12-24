import { LANGUAGE_STORAGE_KEY, PREFIXED_LOCALES } from "@/lib/i18n/locales";

/**
 * Runs before first paint, as the English site layout's first element (so never in the studio, and
 * never on a language page, whose `<html lang>` is rendered by its own root layout).
 *
 * On an English address, a reader who chose another language in the switcher is sent to the same page
 * in that language — the remembered choice, with no prompt. Any served language: the list is
 * `PREFIXED_LOCALES`, so a code stored for a language that is not (or no longer) served is ignored. Nothing is stored unless the reader picked a
 * language, so a crawler, a first visit and anyone who chose English are never redirected. Search
 * results and file links are left alone.
 */
export const LANGUAGE_BOOT_SCRIPT = `(function(){try{
var l=${JSON.stringify(PREFIXED_LOCALES)};var p=location.pathname;var s=p.split("/")[1]||"";
if(l.indexOf(s)>=0)return;
var c=null;try{c=window.localStorage.getItem(${JSON.stringify(LANGUAGE_STORAGE_KEY)});}catch(e){}
if(!c||l.indexOf(c)<0)return;
if(/^\\/(search|newsletter\\/(confirm|unsubscribe|media))(\\/|$)/.test(p)||/\\.[a-z0-9]{2,5}$/i.test(p))return;
location.replace("/"+c+(p==="/"?"":p)+location.search+location.hash);
}catch(e){}})();`;
