# Revenue guide

Jigu ships with five ways to earn. All of them are optional and all are configured in `site.config.mjs`. None of them is a promise of income: what a site earns depends on how many people play, where they live and what advertisers pay that month.

The order below is the order in which money can actually arrive. Support links and the print pack pay the day they are switched on. Ads and portals need approval first and pay out on a schedule.

## 1. Support links (live on day one)

```js
support: [
  { label: 'Toss', url: 'https://toss.me/YOUR-ID', locales: ['ko'] },
  { label: 'Ko-fi', url: 'https://ko-fi.com/YOUR-NAME' },
],
```

The first link that fits the page language appears in the footer, on the print page and in the "Solved" dialog, the moment a player is most pleased with the site. A link with `locales` is shown only in those editions, so a domestic transfer link can serve one country while an international link serves the rest.

How fast each kind of link pays:

- **Ko-fi** sends each payment straight to your own PayPal or Stripe account. There is no balance to withdraw and no minimum.
- **Domestic transfer links** (Toss ID, KakaoPay code and similar) move money between bank accounts at once and charge nothing.
- **GitHub Sponsors** charges no fee on sponsorships from personal accounts, but pays out monthly and only after the balance reaches 100 US dollars. Good for the long run, slow for a first payment.

To show the Sponsor button on your repository as well, fill in `.github/FUNDING.yml`.

## 2. The print pack (live on day one)

The print page (`/print/`) gives away today's five pencil puzzles. The pack is the paid version of the same idea: a 62-page PDF book with 100 puzzles and their solutions.

```
PACK_SEED=keep-this-private CHROME=/path/to/chrome node scripts/make-pack.mjs
PACK_LANG=ko PAPER=letter PACK_VOL=2 ...   # other languages, paper sizes and volumes
```

Upload the PDF to a shop that delivers files (a Ko-fi shop item, Gumroad, Payhip, itch.io), then point the site at it:

```js
pack: { url: 'https://ko-fi.com/s/XXXXXXXX', price: '$4' },
```

The print page then offers the pack beside the Print button. The generators are open source, so the pack sells convenience, not secrecy: a buyer gets a laid-out book without running anything. Use a private `PACK_SEED` so the book is not a copy of the free daily puzzles, and a new seed for each volume.

## 3. Direct sponsorship (live on day one)

Set `contactEmail`. The `/sponsor/` page then explains the offer and gives advertisers an address to write to. While no sponsor is booked, a small line on the home page and on each puzzle page links to that page.

When you sell the slot:

```js
sponsor: { name: 'Acme', url: 'https://acme.example', text: 'Tools for curious people', logo: '' },
```

The link is marked `rel="sponsored"`, which search engines expect for paid links. One sponsor at a time keeps the placement valuable and the page calm. Advertisers will ask for traffic figures, so connect an analytics tool before you start outreach.

## 4. Display ads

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

## 5. Game portals

Web game portals pay developers a share of the ad revenue their games earn there. CrazyGames, for example, reviews each submission, publishes it to a limited audience first and enables revenue share after a full launch with its SDK. You keep ownership of the game.

What this needs from you: a portal build of each game with that portal's SDK, without outside links or third-party ads. The embed mode (`?embed=1`) is the starting point, since it already strips the site chrome. Jigu does not include any portal SDK.

## Analytics

```js
analytics: { cloudflare: 'TOKEN', plausible: '', goatcounter: '', ga4: '' },
```

Pick one. Cloudflare Web Analytics, Plausible and GoatCounter work without cookies. GA4 sets cookies, so in Europe it needs consent before it loads. Four events are sent where the tool supports them: `solve`, `share`, `print` and `pack` (a click on the pack offer).

## Search consoles

Paste the verification codes into `verification`, deploy, then submit `sitemap.xml` in Google Search Console, Bing Webmaster Tools and Naver Search Advisor. The sitemap lists every page in every language with its alternates.

## IndexNow

```js
indexNow: 'a-key-you-make-up',
```

With a key set, the build publishes `KEY.txt` and `indexnow.json`, and the deploy workflow posts the page list to IndexNow after each deploy. Bing, Naver, Yandex and Seznam read it; Google does not, so submit the sitemap in Google Search Console as well.

## Sources

- AdSense eligibility: https://support.google.com/adsense/answer/9724
- AdSense approval process and timing: https://developers.google.com/adsense/platforms/direct/approvals
- AdSense ad placement policies, distance between ads and games: https://support.google.com/adsense/answer/1346295
- CrazyGames developer documentation: https://docs.crazygames.com
- GitHub Sponsors fees: https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors
- GitHub Sponsors payout threshold: https://docs.github.com/en/site-policy/github-terms/github-sponsors-additional-terms
- Ko-fi direct payments: https://help.ko-fi.com/hc/en-us/articles/115003980093-How-do-I-get-paid
