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

    // 3. Support links (footer and the "Solved" dialog). The first one is featured.
    //    [{ label: 'GitHub Sponsors', url: 'https://github.com/sponsors/YOUR-NAME' }]
    support: [],
  },

  // Pick at most one. Cloudflare, Plausible and GoatCounter use no cookies.
  analytics: { cloudflare: '', plausible: '', goatcounter: '', ga4: '' },

  // Search console verification codes (the content="" value of each meta tag).
  verification: { google: '', bing: '', naver: '' },
};
