// 福笑いの顔（4つ）。台の絵と、置く部品。部品の絵は、置く場所を (0,0) として描く。
(function (g) {
  'use strict';
  const K = '#4a3524', S = 'stroke="' + K + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const p = (name, x, y, svg) => ({ name, x, y, svg });
  const twin = (a, x, y, f) => [p('左の' + a, 150 - x, y, f(-1)), p('右の' + a, 150 + x, y, f(1))];
  const flip = (k, s) => '<g transform="scale(' + k + ' 1)">' + s + '</g>';
  g.FukuFaces = [
    { id: 'okame', name: 'おかめ', bg: '#ffc9c0',
      base: '<path d="M150 20q-120-8-118 130 0 120 118 150 118-30 118-150 2-138-118-130Z" fill="#3b2b26" ' + S + '/><circle cx="150" cy="24" r="18" fill="#3b2b26" ' + S + '/>' +
        '<path d="M150 62q-46 6-84 52-26 74 10 126 32 44 74 44t74-44q36-52 10-126-38-46-84-52Z" fill="#fff6e6" ' + S + '/><path d="M110 46q40 16 80 0" fill="none" stroke="#e0483b" stroke-width="7" stroke-linecap="round"/>',
      parts: [
        ...twin('まゆ', 34, 104, () => '<ellipse rx="13" ry="8" fill="#6d5347"/>'),
        ...twin('目', 42, 150, k => flip(k, '<path d="M-22 6Q0-16 22 6" fill="none" ' + S.replace('"4"', '"6"') + '/>')),
        ...twin('ほっぺ', 64, 196, () => '<circle r="19" fill="#ff9d94"/>'),
        p('鼻', 150, 188, '<path d="M-13 8q-4-12 6-14 0-10 7-10t7 10q10 2 6 14-13 8-26 0Z" fill="#ffe3c9" ' + S + '/>'),
        p('口', 150, 236, '<path d="M-18-2q8-12 18-5 10-7 18 5-8 16-18 16t-18-16Z" fill="#e0483b" ' + S + '/><path d="M-18-2q18 8 36 0" fill="none" ' + S.replace('"4"', '"3"') + '/>'),
      ] },
    { id: 'hyottoko', name: 'ひょっとこ', bg: '#bfe0f5',
      base: '<path d="M246 96l40-20-4 34 12 22-44-8Z" fill="#fffdf6" ' + S + '/><path d="M150 48q-96 4-98 116 0 122 98 128 98-6 98-128-2-112-98-116Z" fill="#ffd9ae" ' + S + '/>' +
        '<path d="M50 134q-8-100 100-106 108 6 100 106-100-40-200 0Z" fill="#fffdf6" ' + S + '/><g fill="#4f8fd0"><circle cx="92" cy="86" r="8"/><circle cx="130" cy="66" r="8"/><circle cx="170" cy="86" r="8"/><circle cx="208" cy="70" r="8"/><circle cx="150" cy="106" r="7"/><circle cx="222" cy="106" r="7"/><circle cx="76" cy="114" r="6"/></g>',
      parts: [
        ...twin('まゆ', 46, 138, k => flip(k, '<path d="M-22 6Q-4-16 22-6 12 4-2 2-14 4-22 6Z" fill="' + K + '"/>')),
        p('左の目', 104, 170, '<circle r="17" fill="#fffdf6" ' + S + '/><circle cx="5" r="7" fill="' + K + '"/>'),
        p('右の目', 196, 170, '<circle r="17" fill="#fffdf6" ' + S + '/><circle cx="-5" r="7" fill="' + K + '"/>'),
        p('鼻', 150, 196, '<path d="M-17 8q-6-14 6-16 2-12 11-12t11 12q12 2 6 16-17 10-34 0Z" fill="#ff9d7a" ' + S + '/>'),
        p('口', 160, 246, '<path d="M-26-12Q4-12 22-18q12 2 12 16T22 14Q0 12-26 14-34 0-26-12Z" fill="#ff8a76" ' + S + '/><ellipse cx="24" cy="-2" rx="8" ry="13" fill="#8c2b22" ' + S + '/>'),
        p('ほくろ', 100, 226, '<circle r="7" fill="' + K + '"/>'),
      ] },
    { id: 'neko', name: 'ねこ', bg: '#c9ecb4',
      base: '<path d="M62 120L52 22 126 60ZM238 120L248 22 174 60Z" fill="#f6b765" ' + S + '/><path d="M74 92L70 50 104 68ZM226 92L230 50 196 68Z" fill="#ff9d94"/><ellipse cx="150" cy="170" rx="118" ry="112" fill="#f6b765" ' + S + '/>' +
        '<path d="M150 62v34M126 66l6 26M174 66l-6 26" ' + S.replace('"4"', '"8"').replace(K, '#c9812f') + '/><ellipse cx="150" cy="222" rx="54" ry="40" fill="#fff6e6"/>',
      parts: [
        ...twin('目', 52, 156, k => flip(k, '<ellipse rx="19" ry="22" fill="#fffdf6" ' + S + '/><ellipse rx="8" ry="16" fill="' + K + '"/><circle cx="4" cy="-7" r="4" fill="#fff"/>')),
        p('鼻', 150, 198, '<path d="M-14-7h28L0 10Z" fill="#ff8f86" ' + S + '/>'),
        p('口', 150, 226, '<path d="M-26 0q12 16 26 0 14 16 26 0M0-12V0" fill="none" ' + S + '/>'),
        ...twin('ひげ', 104, 208, k => flip(k, '<path d="M-26-12L30-18M-26 2H32M-26 16L30 22" fill="none" ' + S + '/>')),
        p('すず', 150, 284, '<circle r="19" fill="#ffd23f" ' + S + '/><path d="M-19-2h38M0 5v12" fill="none" ' + S + '/><circle cy="6" r="4" fill="' + K + '"/>'),
      ] },
    { id: 'daruma', name: 'だるま', bg: '#ffe6a3',
      base: '<path d="M150 18q124 0 124 140 0 142-124 142T26 158Q26 18 150 18Z" fill="#e8483b" ' + S + '/><path d="M150 70q92-10 92 70 0 96-92 96t-92-96q0-80 92-70Z" fill="#fff0d6" ' + S + '/><path d="M84 262q66 34 132 0M108 282q42 14 84 0" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>',
      parts: [
        ...twin('まゆ', 46, 104, k => flip(k, '<path d="M-28 12Q-16-20 32-14 26 2 8 4-12 4-28 12Z" fill="' + K + '"/>')),
        ...twin('目', 40, 146, k => flip(k, '<circle r="23" fill="#fffdf6" ' + S + '/><circle cx="-4" r="10" fill="' + K + '"/>')),
        p('鼻', 150, 170, '<path d="M-14 8q-4-12 6-14 2-8 8-8t8 8q10 2 6 14-14 8-28 0Z" fill="#ffc79a" ' + S + '/>'),
        ...twin('ひげ', 42, 194, k => flip(k, '<path d="M-24-8q20-10 40-2 20 4 22-14 8 34-20 36-30 0-42-20Z" fill="' + K + '"/>')),
        p('口', 150, 214, '<path d="M-24-4Q0 6 24-4 16 12 0 12T-24-4Z" fill="#e0483b" ' + S + '/>'),
      ] },
  ];
})(window);
