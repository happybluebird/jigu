# Revenue guide

Jigu ships with four ways to earn. All of them are optional and all are configured in `site.config.mjs`. None of them is a promise of income: what a site earns depends on how many people play, where they live and what advertisers pay that month.

## 1. Support links (live on day one)

```js
support: [{ label: 'GitHub Sponsors', url: 'https://github.com/sponsors/YOUR-NAME' }],
```

The first link appears in the footer and in the "Solved" dialog, the moment a player is most pleased with the site. GitHub Sponsors charges no fee on sponsorships from personal accounts. Ko-fi, Buy Me a Coffee, PayPal and similar links work the same way.

To show the Sponsor button on your repository as well, fill in `.github/FUNDING.yml`.

## 2. Direct sponsorship (live on day one)

Set `contactEmail`. The `/sponsor/` page then explains the offer and gives advertisers an address to write to. While no sponsor is booked, a small line on the home page and on each puzzle page links to that page.

When you sell the slot:

```js
sponsor: { name: 'Acme', url: 'https://acme.example', text: 'Tools for curious people', logo: '' },
```

The link is marked `rel="sponsored"`, which search engines expect for paid links. One sponsor at a time keeps the placement valuable and the page calm. Advertisers will ask for traffic figures, so connect an analytics tool before you start outreach.

## 3. Display ads

```js
adsense: { client: 'ca-pub-0000000000000000', slots: { home: '1234567890', game: '0987654321' }, auto: false },
```

What to know before applying to Google AdSense:

- You need a domain you own. Sites on shared subdomains such as `github.io` are not approved.
- Review usually takes a few days and can take two to four weeks.
- Reviewers look for original content. The localized rules, tips and strategy guides on every puzzle page are there for players first, and they also give reviewers something to read.
- The build writes `ads.txt` once `client` is set. It must be reachable at the root of your domain.
- For visitors in the EEA, the UK and Switzerland, Google requires a certified consent message. Turn on Google's own message under *Privacy & messaging* in AdSense. Jigu ships no cookie banner of its own.

Placement is deliberate. Ad slots sit at the end of the page, at least 150 pixels below the board, because ads next to a game invite accidental clicks. Google's policy recommends that distance for exactly this reason, and accidental clicks get accounts suspended. Leave `auto` off unless you have checked where Auto ads land on a phone.

Other networks can use the same slots: replace the AdSense block in `src/js/site.js`.

## 4. Game portals

Web game portals pay developers a share of the ad revenue their games earn there. CrazyGames, for example, reviews each submission, publishes it to a limited audience first and enables revenue share after a full launch with its SDK. You keep ownership of the game.

What this needs from you: a portal build of each game with that portal's SDK, without outside links or third-party ads. The embed mode (`?embed=1`) is the starting point, since it already strips the site chrome. Jigu does not include any portal SDK.

## Analytics

```js
analytics: { cloudflare: 'TOKEN', plausible: '', goatcounter: '', ga4: '' },
```

Pick one. Cloudflare Web Analytics, Plausible and GoatCounter work without cookies. GA4 sets cookies, so in Europe it needs consent before it loads. Two events are sent where the tool supports them: `solve` and `share`.

## Search consoles

Paste the verification codes into `verification`, deploy, then submit `sitemap.xml` in Google Search Console, Bing Webmaster Tools and Naver Search Advisor. The sitemap lists every page in every language with its alternates.

## Sources

- AdSense eligibility: https://support.google.com/adsense/answer/9724
- AdSense approval process and timing: https://developers.google.com/adsense/platforms/direct/approvals
- AdSense ad placement policies, distance between ads and games: https://support.google.com/adsense/answer/1346295
- CrazyGames developer documentation: https://docs.crazygames.com
- GitHub Sponsors fees: https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors
