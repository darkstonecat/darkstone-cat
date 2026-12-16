import {getRequestConfig} from 'next-intl/server';
 
export default getRequestConfig(async ({requestLocale, locale: explicitLocale}) => {
  // An explicit locale (`getTranslations({ locale })`) skips `requestLocale`: reading it
  // without `setRequestLocale` falls back to a request header and makes the page dynamic.
  // Otherwise this is the `[locale]` segment, set by `setRequestLocale` on static pages.
  let locale = explicitLocale ?? (await requestLocale);
 
  // Ensure that a valid locale is used
  if (!locale || !['ca', 'es', 'en'].includes(locale)) {
    locale = 'ca';
  }
 
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});
