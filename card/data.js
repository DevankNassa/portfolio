export const QR = '1111111010010010001111111,1000001011001010001000001,1011101010110110001011101,1011101001111111101011101,1011101010000110101011101,1000001001001110001000001,1111111010101010101111111,0000000001010110000000000,1001111111011011110010111,0010110101110011010111110,0100101101101001001101001,0001110110010001000101111,0110101101110001001000001,1001010000001111110010010,1110011101000111011011111,1000110001101000010101101,1001111000011101111110110,0000000010010010100010110,1111111011101000101010001,1000001010010111100010000,1011101010010101111110011,1011101011001110101000011,1011101000010100010011111,1000001001011100000110111,1111111011111100110001001'.split(','); // https://www.devank.dev
// x, y, size and turn are where each sticker sits on the card. The card is 5.5 wide and 8.5 tall.
export const STICKERS = [
  { id: 'playlist', kind: 'holo', x: -1.36, y: 0.62, s: 2.55, r: 0.12, name: 'Instant Playlist', finish: 'Holographic foil',
    text: 'An iPhone music player for songs you already own. Tag them once, then slide three switches to build a playlist.', link: 'https://apps.apple.com/app/id6827791262', go: 'See it on the App Store' },
  { id: 'saltdle', kind: 'glitter', x: 1.38, y: 0.68, s: 2.5, r: -0.09, name: 'Saltdle', finish: 'Glitter vinyl',
    text: 'A daily chemistry puzzle. Work out the mystery salt before the Anti-Chemist does.', link: '../chemistry-game/', go: 'Play today’s salt' },
  { id: 'kosh', kind: 'gold', x: -1.48, y: -2.02, s: 2.3, r: -0.09, name: 'Kosh', finish: 'Struck gold foil',
    text: 'A review tool for mutual fund distributors. It shows what moved a client’s money, and what a change would cost in tax before they make it.', link: 'https://github.com/DevankNassa/kosh', go: 'See the code' },
  { id: 'lottery', kind: 'lens', x: 1.5, y: -1.93, s: 2.3, r: 0.07, name: 'The Lottery', finish: 'Lenticular print. Tilt it to win.',
    text: 'Eight machines that show the real odds, from loot boxes to getting hired.', link: '../lottery/', go: 'Check the odds' },
  { id: 'saanjh', kind: 'patch', x: 0.02, y: -0.98, s: 2.05, r: -0.04, name: 'Saanjh Homes', finish: 'Embroidered patch',
    text: 'A bedding shop where you make the bed in 3D before you buy it, in morning light, at dusk or at night. A concept, wired to the shop’s live prices.', link: '../saanjh/', go: 'Make a bed' },
];
export const VCARD = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Nassa;Devank;;;', 'FN:Devank Nassa', 'TITLE:Product engineer',
  'EMAIL;TYPE=INTERNET:devanknassa@gmail.com', 'URL:https://www.devank.dev', 'ADR;TYPE=HOME:;;;Delhi;;;India',
  'X-SOCIALPROFILE;TYPE=github:https://github.com/DevankNassa', 'X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/devank-nassa', 'END:VCARD', ''].join('\r\n');
