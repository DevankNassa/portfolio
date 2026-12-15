// The words and pictures every option shows. Paths are relative to mockups/v6/.
export const ROOT = '../../';

export const me = {
  name: 'Devank Nassa',
  role: 'Product engineer · Delhi',
  line: 'I build whole products.',
  intro:
    "I was a frontend developer for four years. Since the start of 2026 I've built my own products: an iPhone app, a portfolio review tool, a 3D shop page and a daily chemistry game. I'm looking for product engineering work, remote or hybrid from Delhi.",
  email: 'devanknassa@gmail.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/DevankNassa' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/devank-nassa' },
    { label: 'Plain version', href: ROOT + 'plain.html' },
  ],
};

export const projects = [
  {
    id: 'instant-playlist',
    title: 'Instant Playlist',
    kind: 'iPhone app',
    status: 'Live on the App Store since November 2026',
    short: 'Songs you own, mixed with three faders.',
    text: 'An iPhone music player for the songs you already own. Tag your songs, then set the faders to Only, Any or No to build a playlist. Tags are saved in each song file, so they move with it. Built in Flutter. I made the demo video in code with Remotion.',
    pics: [
      { src: ROOT + 'instant-playlist/guide/img/mix.png', w: 836, h: 1744, alt: "Instant Playlist's Mix screen: faders set to road trip only, upbeat and family any, explicit no" },
      { src: ROOT + 'instant-playlist/guide/img/library.png', w: 836, h: 1744, alt: "Instant Playlist's Library screen: a list of songs with their tags" },
    ],
    links: [
      { label: 'Get it on the App Store', href: 'https://apps.apple.com/app/id6827791262' },
      { label: 'Watch the 34-second demo', href: ROOT + 'instant-playlist/guide/instant-playlist-demo.mp4' },
      { label: 'Read the guide', href: ROOT + 'instant-playlist/' },
      { label: 'See the code', href: 'https://github.com/DevankNassa/music_player' },
    ],
    tags: ['iPhone', 'Flutter'],
  },
  {
    id: 'saanjh',
    title: 'Saanjh Homes bundle builder',
    kind: 'Website concept',
    status: 'Concept for a bedding brand, December 2026',
    short: 'Make a bed in 3D, check out with their real cart.',
    text: 'A rebuild of the Build Your Bundle page for Saanjh Homes, a cotton bedding brand. Pick a sheet set and a duvet cover and see them on their bed in a room, in morning light, at dusk and at night. Prices and stock load live from their Shopify store, and checkout opens their real cart. Plain JavaScript and three.js.',
    pics: [{ src: ROOT + 'img/saanjh-builder.jpg', w: 1360, h: 812, alt: 'Bundle builder: a bed with petrol sheets and a blue duvet in a room at dusk' }],
    links: [{ label: 'Make a bed', href: ROOT + 'saanjh/' }],
    tags: ['3D', 'three.js'],
  },
  {
    id: 'kosh',
    title: 'Kosh',
    kind: 'Desktop tool',
    status: 'Independent work. Showcase MVP with a one-click installer, not in production',
    short: 'What a market move does to every client, before it happens.',
    text: "A portfolio review tool for an independent mutual fund distributor. It shows each client's holdings, what market moves and news do to them, and the tax effect of a change before it's made. It imports CAS statements and stores daily AMFI and NSE prices. FastAPI, SQLite and React. Sample clients in the picture, not real data.",
    pics: [{ src: ROOT + 'img/kosh-morning-review.jpg', w: 1360, h: 640, alt: 'Kosh morning review screen with total value, client moves and sample what-if events' }],
    links: [
      { label: 'Download it', href: 'https://github.com/DevankNassa/kosh/releases/latest' },
      { label: 'Read more', href: ROOT + 'kosh.html' },
      { label: 'See the code', href: 'https://github.com/DevankNassa/kosh' },
    ],
    tags: ['Desktop', 'FastAPI'],
  },
  {
    id: 'chemistry',
    title: 'Chemistry Game',
    kind: 'Web game',
    status: 'Playable prototype',
    short: 'Name the salt before you run out of strikes.',
    text: 'A daily, Wordle-style puzzle built on the CBSE Class 12 chemistry practical. Run the tests in order, record what you see, and name the salt before you run out of strikes. React, TypeScript and Vite.',
    pics: [{ src: ROOT + 'img/saltdle-poster.jpg', w: 540, h: 960, alt: 'Saltdle poster: Want to test your salt analysis? Free, no login, CBSE Class 12 practical' }],
    links: [
      { label: "Play today's salt", href: ROOT + 'chemistry-game/' },
      { label: 'Watch the 22-second explainer', href: ROOT + 'img/saltdle-demo.mp4' },
      { label: 'See the code', href: 'https://github.com/DevankNassa/salt-analysis' },
    ],
    tags: ['Game', 'React'],
  },
  {
    id: 'lottery',
    title: 'The Lottery',
    kind: 'Web toys',
    status: 'Playable',
    short: 'Eight machines with odds you were never going to beat.',
    text: 'Eight machines that show odds you were never going to beat: loot boxes, slots, Powerball, booster packs, the silicon lottery inside a CPU, and a job hunt where every application is a ticket. Where real odds are published, the machines use them. Plain HTML, CSS and JavaScript, with d3 for the globe.',
    pics: [{ src: ROOT + 'img/lottery-job-hunt.jpg', w: 1178, h: 640, alt: 'The Job Hunt machine: a tree of application outcomes' }],
    links: [{ label: 'Play the lottery', href: ROOT + 'lottery/' }],
    tags: ['Game', 'd3'],
  },
  {
    id: 'ai-class',
    title: 'Work with me: AI for your business',
    kind: 'Service',
    status: 'A hands-on class and one week of setup, for small businesses in India',
    short: 'A class, then a week of setting it up with your team.',
    text: 'I set AI up for 2–3 jobs your team does every day, then teach you and your staff to use it on your own work, in Hindi or English. In person in Delhi NCR, or on a video call.',
    pics: [],
    links: [{ label: 'See how the week works', href: ROOT + 'ai-class/' }],
    tags: ['Service'],
  },
];

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
