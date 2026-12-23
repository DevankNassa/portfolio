// Words shared by the three mockups. Same facts as the live page, with Instant Playlist 1.1.
window.ME={mail:'devanknassa@gmail.com',about:"I was a frontend developer for four years. Since the start of 2026 I've built my own products, from an iPhone app to a 3D shop page. I'm looking for product engineering work, remote or hybrid from Delhi."};
window.WORK=[
{id:'playlist',name:'Instant Playlist',what:'iPhone music player',status:'Live on the App Store. Version 1.1 came out in December 2026.',
 text:"For the songs you already own. Tag them, then set the faders to Only, Any or No and it builds the playlist. Tags are saved inside each song file, so they move with it.",
 made:'Flutter, Apple Music, Siri',links:[['Get it on the App Store','https://apps.apple.com/app/id6827791262'],['Watch the demo','../../instant-playlist/guide/instant-playlist-demo.mp4'],['See the code','https://github.com/DevankNassa/music_player']]},
{id:'saanjh',name:'Saanjh Homes bundle builder',what:'3D shop page',status:'A concept for a bedding brand, December 2026.',
 text:"Pick a sheet set and a duvet cover and see them on the bed, in morning light, at dusk and at night. Prices and stock come from the shop's own store, and checkout opens their real cart.",
 made:'JavaScript, three.js, Shopify',links:[['Make a bed','../../saanjh/']]},
{id:'kosh',name:'Kosh',what:'Portfolio review tool',status:'Working showcase with one-click installers. Not in production.',
 text:"For an independent mutual fund distributor. It shows what a market move or a piece of news does to each client, and the tax effect of a change before it's made. The clients in the picture are samples.",
 made:'FastAPI, SQLite, React',links:[['Download it','https://github.com/DevankNassa/kosh/releases/latest'],['Read more','../../kosh.html'],['See the code','https://github.com/DevankNassa/kosh']]},
{id:'saltdle',name:'Saltdle',what:'Daily chemistry puzzle',status:'Playable prototype.',
 text:"A daily puzzle built on the CBSE Class 12 chemistry practical. Run the tests in order, record what you see, and name the salt before you run out of strikes.",
 made:'React, TypeScript, Vite',links:[["Play today's salt",'https://devanknassa.github.io/salt-analysis/'],['Watch the explainer','../../img/saltdle-demo.mp4'],['See the code','https://github.com/DevankNassa/salt-analysis']]},
{id:'lottery',name:'The Lottery',what:'Eight unwinnable machines',status:'Playable.',
 text:"Loot boxes, slots, Powerball, booster packs, the silicon lottery inside a CPU, and a job hunt where every application is a ticket. Where real odds are published, the machines use them.",
 made:'HTML, CSS, JavaScript, d3',links:[['Play the lottery','../../lottery/']]}];
window.linksHTML=p=>p.links.map(l=>`<a href="${l[1]}">${l[0]}</a>`).join('');
