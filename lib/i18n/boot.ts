import { LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY, PREFIXED_LOCALES } from "@/lib/i18n/locales";

/**
 * Runs before first paint, as the English site layout's first element (so never in the studio, and
 * never on a language page, whose `<html lang>` is rendered by its own root layout).
 *
 * On an English address, a reader who chose another language in the picker is sent to the same page
 * in that language — the remembered choice, with no prompt. Any served language: the list is
 * `PREFIXED_LOCALES`, so a code stored for a language that is not (or no longer) served is ignored. Nothing is stored unless the reader picked a
 * language, so a crawler, a first visit and anyone who chose English are never redirected. Search
 * results and file links are left alone.
 *
 * A reader whose choice is in the `cxa_language` cookie as well never gets this far: next.config.ts
 * redirects their request before the page is sent. This catches a choice kept only in `localStorage`
 * (made before the cookie was written, or with cookies refused), and writes the cookie as it goes.
 */
export const LANGUAGE_BOOT_SCRIPT = `(function(){try{
var l=${JSON.stringify(PREFIXED_LOCALES)};var p=location.pathname;var s=p.split("/")[1]||"";
if(l.indexOf(s)>=0)return;
var c=null;try{c=window.localStorage.getItem(${JSON.stringify(LANGUAGE_STORAGE_KEY)});}catch(e){}
if(!c||l.indexOf(c)<0)return;
if(/^\\/(search|newsletter\\/(confirm|unsubscribe|media))(\\/|$)/.test(p)||/\\.[a-z0-9]{2,5}$/i.test(p))return;
try{document.cookie=${JSON.stringify(`${LANGUAGE_COOKIE}=`)}+c+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");}catch(e){}
location.replace("/"+c+(p==="/"?"":p)+location.search+location.hash);
}catch(e){}})();`;
