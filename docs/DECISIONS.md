# Decisions

## Voice on the home page: which recogniser each language asks for

Decided 2026-12-25. Code: `lib/i18n/speech.ts`, used by `components/sections/story/AiOrb.tsx`.

The orb's microphone uses the browser's speech recogniser. Chrome's recogniser is Google's speech service, so each language was checked against Google's published Speech-to-Text language lists, read on 2026-12-25:

- V1 (the classic models): https://docs.cloud.google.com/speech-to-text/docs/v1/speech-to-text-supported-languages
- V2 (the Chirp models): https://docs.cloud.google.com/speech-to-text/docs/speech-to-text-supported-languages

A language Google lists keeps its own code. A language Google does not list asks straight away for the nearest language its speakers commonly also speak. A language that only the newer Chirp list has asks for its own code first; if the browser answers `language-not-supported`, the orb retries once with the fallback. Whenever the fallback is listening, a line beside the microphone says so: "Listening in Hindi".

| Language | Asks for | Listed by Google | Fallback | Why this fallback |
|---|---|---|---|---|
| English | en-IN | V1, V2 | none | |
| Hindi | hi-IN | V1, V2 | none | |
| Bengali | bn-IN | V1, V2 | none | |
| Gujarati | gu-IN | V1, V2 | none | |
| Kannada | kn-IN | V1, V2 | none | |
| Malayalam | ml-IN | V1, V2 | none | |
| Marathi | mr-IN | V1, V2 | none | |
| Tamil | ta-IN | V1, V2 | none | |
| Telugu | te-IN | V1, V2 | none | |
| Urdu | ur-IN | V1 (V2 has ur-PK) | none | |
| Nepali | ne-NP | V1, V2 (Nepal only) | hi-IN | Hindi, if ne-NP is refused |
| Punjabi | pa-Guru-IN | V1, V2 | hi-IN | Hindi, if the script-tagged code is refused |
| Assamese | as-IN | V2 only | bn-IN | the closest language, in the same script |
| Odia | or-IN | V2 only | hi-IN | Hindi, widely spoken as a second language in Odisha |
| Sindhi | sd-IN | V2 only | ur-IN | Hindustani speech, written in the page's Perso-Arabic script |
| Bodo | hi-IN | no | hi-IN | Hindi, for the languages written in Devanagari |
| Dogri | hi-IN | no | hi-IN | as above |
| Konkani | hi-IN | no | hi-IN | as above |
| Maithili | hi-IN | no | hi-IN | as above |
| Sanskrit | hi-IN | no | hi-IN | as above |
| Santali | hi-IN | no | hi-IN | Hindi, a second language in every state where Santali is spoken |
| Kashmiri | ur-IN | no | ur-IN | Urdu, the second language of Kashmir, in the same script |
| Manipuri | en-IN | no | en-IN | English, Manipur's other official language and its language of schooling |

## The wait in a "too many requests" message

Decided 2026-12-25. When a form is refused for being used too often, the message names the wait ("Try again in about 4 minutes"). The wait is built in the page's language from three plural entries in the catalogue, `shared.retryAfter.seconds`, `.minutes` and `.hours`, with the number formatted by Intl in Latin digits (`lib/i18n/retry-after.ts`). The rounding stays in `lib/ratelimit.ts` (`retryAfterUnit`), so the words and the `Retry-After` header always give the same number. Every language's four rate-limit messages carry the wait's placeholder.
