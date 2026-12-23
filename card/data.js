export const QR = '11111110111001110111001111111,10000010110001001010101000001,10111010000010001010101011101,10111010110000110100101011101,10111010011000101101001011101,10000010001111011101101000001,11111110101010101010101111111,00000000111000011110000000000,10110111011001010111001001011,00000100111111110011111110001,11101110000111001100110110110,11000100111100001011101110001,10101011001010110100000001100,00010101010110101111001100111,01001010001111011101011110111,11001001001010101011100110010,01011011101000111011110011010,01010001110000101000010101110,10000010010011111000100100100,00111000000001100101101000100,01110111101001101100111111100,00000000111110011110100011111,11111110110110110011101011010,10000010111111110010100011001,10111010001110001010111110101,10111010100101000000010011010,10111010110110000110100100101,10000010010010010110110101010,11111110111000000111110001010'.split(','); // https://www.devank.dev/card/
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
// The line on the back. They come up in this order; ?say=3 in the address starts from the third.
export const LINES = [
  ['“Somebody', 'should', 'build that.”', 'Hi. I’m', 'somebody.'],
  ['If it’s broken,', 'boring, or', 'doesn’t exist', 'yet, write', 'to me.'],
  ['Still running', 'the business', 'on one big', 'spreadsheet?', 'Write to me.'],
  ['You’ve explained', 'it three times.', 'Tell me once.', 'I’ll build it.'],
  ['Got an idea', 'that’s been in', 'your notes app', 'for a year?', 'Send it to me.'],
];
