// Everything you are likely to change lives in this file.
// Run `npm run build` after editing. Empty values switch a feature off.

export default {
  name: 'Jigu',

  // Public address, no trailing slash, e.g. 'https://jigu.games'.
  // The GitHub Pages workflow fills this in automatically (SITE_URL).
  siteUrl: process.env.SITE_URL || '',

  // Your own domain. Writes the CNAME file GitHub Pages needs.
  // Ad networks such as AdSense only approve sites on a domain you own.
  customDomain: '',

  // The date of puzzle #1. Earlier dates show the date instead of a number.
  epoch: '2026-12-01',

  // Shown in the footer ("Source code", "Improve this translation").
  repo: 'https://github.com/happybluebird/jigu',

  // Shown on the sponsor page. Offers from advertisers arrive here.
  contactEmail: '',

  defaultLocale: 'en',
  locales: ['en', 'ko', 'ja', 'zh-hans', 'zh-hant', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'tr', 'ar', 'hi', 'id', 'vi'],

  monetization: {
    // 1. Display ads. Fill in after AdSense approves the site.
    //    client: 'ca-pub-0000000000000000', slots: { home: '1234567890', game: '0987654321' }
    adsense: { client: '', slots: { home: '', game: '' }, auto: false },

    // 2. Direct sponsorship. While `sponsor` is null, the slot invites
    //    advertisers to the sponsor page. Set openSlot to false to hide it.
    //    sponsor: { name: 'Acme', url: 'https://acme.example', text: 'Tools for curious people', logo: '' }
    openSlot: true,
    sponsor: null,

    // 3. Support links (footer, print page and the "Solved" dialog). The first
    //    link that fits the page language is shown. Add `locales` to show a link
    //    only in some editions, for example a domestic transfer link:
    //    [{ label: 'Toss', url: 'https://toss.me/YOUR-ID', locales: ['ko'] },
    //     { label: 'Ko-fi', url: 'https://ko-fi.com/YOUR-NAME' }]
    support: [],

    // 4. Paid print pack: the PDF made by `node scripts/make-pack.mjs`.
    //    Put the shop page here and the print page starts to offer it.
    //    pack: { url: 'https://ko-fi.com/s/XXXXXXXX', price: '$4' }
    //    A list with `locales` works too, as for the support links above.
    pack: { url: '', price: '' },
  },

  // Pick at most one. Cloudflare, Plausible and GoatCounter use no cookies.
  analytics: { cloudflare: '', plausible: '', goatcounter: '', ga4: '' },

  // Search console verification codes (the content="" value of each meta tag).
  verification: { google: '', bing: '', naver: '' },

  // IndexNow key: 8 to 128 letters and digits you make up. When set, each deploy tells
  // Bing, Naver, Yandex and Seznam which pages exist, with no account needed.
  // The key is public by design (the build publishes it as KEY.txt). Empty switches it off.
  indexNow: '4ef03f44bddd02684ea6a86b7665d5f3',
};
