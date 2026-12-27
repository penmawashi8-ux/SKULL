"""ゲームのアイコン（public/icons/*.svg）を書き出す。

実行: python3 scripts/make-icons.py  →  npm run icons:build

もとは光沢のある濃色のコインだった（放射グラデーション・ぼかし影・発光）。
サイト全体を紙の色に作り直したので、アイコンだけが前の作りで残っていた。

決まりごと（サイトの他の部分と同じ）:
  丸い札。地は淡い色、縁は 4px のこげ茶、影はぼかさず右下へ 3px
  グラデーション・ぼかし・発光は使わない
  線は 5〜6px（viewBox 120 のとき）。角と端は丸
  絵の要素は3つまで。ハブでは 40px で並ぶので、それ以下だと潰れる

色は hub/public/play/lib/theme-b.css と同じ考え方で、
地は淡く、絵はこげ茶を主にして、ゲームごとの色を1色だけ差す。
"""
import pathlib, sys

INK = '#4a3524'
CARD = '#fffaf0'
POP = '#ffd277'

# ゲームごとの「地の色」と「差し色」。差し色は紙の上で読める濃さにしてある
THEME = {
    'surakarta': ('#d3e6ea', '#2f6b7a'),
    'fanorona': ('#f3ddc4', '#9a4f24'),
    'asalto': ('#d9e3cf', '#4f6b35'),
    'threemorris': ('#e4dcf0', '#5f4a8c'),
    'ludo': ('#fbe3c0', '#b5472a'),
    'sevenbridge': ('#cde6f1', '#256b8f'),
    'poker': ('#cdeadb', '#1f5f4a'),
    'whist': ('#e3daf3', '#5a3f8a'),
    'oichokabu': ('#f3d9dc', '#a3243b'),
    'chinchiro': ('#f3dfc2', '#7a4a1c'),
    'nim': ('#dfe8cf', '#4a5d3a'),
    'foxhounds': ('#f6dcc4', '#a8501f'),
    'owari': ('#f0dcc0', '#7a4a1e'),
    'dots': ('#d3e4f2', '#2b5d8a'),
    'gunjin': ('#dbe6cc', '#3f5a3a'),
    'ohhell': ('#f4d9cf', '#8a3b2e'),
    'durak': ('#d2e2ee', '#234e70'),
    'sixtysix': ('#ecd6ec', '#6a2f6b'),
    'roppyakken': ('#d5e3ee', '#2c5478'),
    'bomb':       ('#f6d5cd', '#c0392f'),
    'pig-tail':   ('#f9dce9', '#c0477e'),
    'keiba':      ('#dcecd6', '#2f7f3c'),
    'page-one':   ('#d5e3f7', '#2f6aca'),
    'coup':       ('#ebdef7', '#7b4fc0'),
    'shinkei':    ('#d3e9ee', '#1f7886'),
    'reversi':    ('#d9ebda', '#1d7c40'),
    'gomoku':     ('#f0ddc1', '#9a6a0c'),
    'marubatsu':  ('#dcecd6', '#2f7f3c'),
    'daifugo':    ('#f1dff3', '#8b45b5'),
    'babanuki':   ('#e8e0f6', '#6b4fc0'),
    'sevens':     ('#d5e3f7', '#2f6aca'),
    'sugoroku':   ('#fce5c4', '#c05220'),
    'poko-light': ('#ffe9bb', '#9a6a0c'),
    'solitaire':  ('#d6eae3', '#1d7a58'),
    'freecell':   ('#dee4f7', '#3b5bb5'),
    'spider':     ('#ecd9f0', '#8b45b5'),
    'sudoku':     ('#d5e3f7', '#2f6aca'),
    'mine':       ('#d3e9ee', '#1f7886'),
    '2048':       ('#f7ddc6', '#b4541f'),
    '15puzzle':   ('#e6ebc9', '#64752a'),
    'picross':    ('#ecdcc4', '#8b5e34'),
    'pyramid':    ('#f3dfc6', '#a6592f'),
    'tripeaks':   ('#d6e8ec', '#2f6f7f'),
    'blackjack':  ('#d6e8dc', '#1d6b4a'),
    'yacht':      ('#f0dcec', '#8a4b7d'),
    'hitblow':    ('#dee4f7', '#3b5bb5'),
    'mancala':    ('#f6e8d2', '#a9701a'),
    'morris':     ('#e2e7d6', '#4e6133'),
    'connect4':   ('#d8dbe6', '#363a66'),
    'hex':        ('#d0dcda', '#1d6660'),
    'obake':      ('#cfdfe4', '#4f93cf'),
    'blokus':     ('#ded6ef', '#4a3a85'),
    'backgammon':  ('#f0d5d2', '#7d2430'),
    'kabe':  ('#ecdcc6', '#7a4b2a'),
    'kaisen':  ('#cddff0', '#1d4e79'),
    'shimabiraki':  ('#cfe6ea', '#1f6680'),
    'machinami':  ('#f3dcc8', '#9c4a1f'),
    'minishogi':  ('#f0dfb8', '#7a4a12'),
    'koikoi':     ('#f3d9dc', '#a3243b'),
    'chaturanga': ('#f3dcc0', '#8a4b2a'),
    'brazilian': ('#d3e8d6', '#1f6b4f'),
    'tablut': ('#d5e0ec', '#3d5a80'),
    'chinesecheckers': ('#ead8ef', '#7b3f8c'),
    'dominoes': ('#dbe2ea', '#44546a'),
    'minibridge': ('#cfe5df', '#1f5d57'),
    'twotenjack': ('#f4d5d6', '#8c3b4a'),
    'goninkan': ('#cfe1f0', '#2f5f8a'),
    'casino': ('#f6e1bd', '#a0641f'),
    'crazyeights': ('#fbd9c6', '#b0452f'),
    'ur': ('#f3dcb4', '#7a4a1c'),
    'baghchal': ('#f9dfbd', '#a8541c'),
    'musashi': ('#e2dcf2', '#5b4a8c'),
    'janggi': ('#d5ebdc', '#2f7a5b'),
    'makruk': ('#f8dfc2', '#b0561f'),
    'daut': ('#f6d3dc', '#8c2f4a'),
    'fiftyone': ('#cfe6ef', '#2c6a86'),
    'pinochle': ('#e3e8c4', '#4a5a1f'),
    'hanaawase': ('#f3d9dc', '#a3243b'),
    'liarsdice': ('#f0dfc4', '#6a4b2a'),
    'xiangqi': ('#f4d3c9', '#9c2f2a'),
    'jungle': ('#d2e8d3', '#2f6b4a'),
    'renju': ('#d9dfee', '#3b4a6b'),
    'konane': ('#f6d9c5', '#b8562f'),
    'pachisi': ('#f6dcc0', '#a5402f'),
    'napoleon': ('#e2d6ee', '#5b3b7a'),
    'euchre': ('#cfe3ec', '#2c5f7c'),
    'cribbage': ('#f0ddc0', '#7a4a1f'),
    'gofish': ('#c9e6ee', '#1d6f8a'),
    'dobon': ('#f8d8c4', '#b5472a'),
    'chess': ('#e2ebcf', '#4f6b3a'),
    'shogi': ('#f3e2c4', '#8a5a1f'),
    'checkers': ('#f4d6c8', '#a5402f'),
    'go9': ('#d5dced', '#3b4a6b'),
    'hasami': ('#cfe6e2', '#2f6f73'),
    'tenohira': ('#f6d7e1', '#a13d63'),
    'hearts': ('#f7d5da', '#b3324a'),
    'spades': ('#d3deee', '#2f4f7f'),
    'ginrummy': ('#cde6da', '#1f6b52'),
    'speed': ('#fbdcc4', '#c4541d'),
}


def card(x, y, w=22, h=30, rot=0, fill=CARD, body=''):
    """札を1枚。中身は札の左上を原点にした座標で書く。"""
    t = f' transform="rotate({rot} {x + w / 2} {y + h / 2})"' if rot else ''
    return (f'<g{t}><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3.5" '
            f'fill="{fill}" stroke="{INK}" stroke-width="3.5"/>'
            f'<g transform="translate({x} {y})">{body}</g></g>')


def txt(x, y, s, size=13, fill=INK, weight=900):
    return (f'<text x="{x}" y="{y}" font-family="Zen Maru Gothic, Hiragino Kaku Gothic ProN, sans-serif" '
            f'font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="middle">{s}</text>')


CLUB = ('<path d="M6.2-6.500a3.100 3.100 0 0 0-2.700 4.700A3.200 3.200 0 1 0 5.300 3C5.300 5 4.600 5.900 4 6.600h4.400C7.800 5.900 7.100 5 7.100 3a3.200 3.200 0 1 0 1.800-4.800A3.100 3.100 0 0 0 6.200-6.500Z"/>')
HEART = ('<path d="M0 -3.1c0-2.1 1.7-3.6 3.5-3.6 1.1 0 2.1.5 2.7 1.3.6-.8 1.6-1.3 2.7-1.3'
         'C10.7-6.7 12.4-5.2 12.4-3.1 12.4 1 6.2 5 6.2 5S0 1 0-3.1Z"/>')
SPADE = ('<path d="M6.2-6.5S0-2.2 0 1.4C0 3.3 1.5 4.6 3.2 4.6c1.2 0 2.2-.7 2.6-1.6'
         'C5.6 4.6 5 5.8 4 6.6h4.4C7.4 5.8 6.8 4.6 6.6 3 7 3.9 8 4.6 9.2 4.6'
         'c1.7 0 3.2-1.3 3.2-3.2C12.4-2.2 6.2-6.5 6.2-6.5Z"/>')


def suit(path, x, y, scale, fill):
    return f'<g transform="translate({x} {y}) scale({scale})" fill="{fill}">{path}</g>'


# ── 絵柄 ────────────────────────────────────────────────────────────────
# いずれも 120×120 の中、丸い札（中心 60,60 / 半径 52）の内側に収める。

def bg_of(gid):
    return THEME[gid][0]


def draw(gid, accent):
    CLIP = f'clip-path="url(#c-{gid})"'
    A = accent
    if gid == 'bomb':
        # 丸い爆弾と導火線。火花は線で3本
        return (
            f'<path d="M66 36c3-6 9-9 14-7" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
            f'<circle cx="58" cy="70" r="24" fill="{INK}"/>'
            f'<rect x="60" y="40" width="13" height="10" rx="2.5" fill="{INK}" transform="rotate(28 66 45)"/>'
            f'<circle cx="50" cy="62" r="5" fill="{CARD}" opacity="0.85"/>'
            f'<g stroke="{A}" stroke-width="4.5" stroke-linecap="round">'
            f'<path d="M84 25v-7"/><path d="M90 31l6-4"/><path d="M78 31l-5-4"/></g>')

    if gid == 'pig-tail':
        # ぶたの顔。耳・鼻・目だけ
        return (
            f'<path d="M34 44l6 14" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>'
            f'<path d="M86 44l-6 14" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>'
            f'<circle cx="60" cy="64" r="28" fill="{A}" stroke="{INK}" stroke-width="4"/>'
            f'<ellipse cx="60" cy="70" rx="13" ry="10" fill="{CARD}" stroke="{INK}" stroke-width="3.5"/>'
            f'<circle cx="56" cy="70" r="2.6" fill="{INK}"/><circle cx="64" cy="70" r="2.6" fill="{INK}"/>'
            f'<circle cx="49" cy="55" r="3.4" fill="{INK}"/><circle cx="71" cy="55" r="3.4" fill="{INK}"/>')

    if gid == 'keiba':
        # 馬の横顔（左向き）。面で塗ったシルエット。
        #
        # 線だけで描いた絵（gamekeiba のアイコン）は、大きく出せば馬に見えるが、
        # ハブで並ぶ 40px では線がからまって何か分からなくなる。
        # 面で塗って、形そのもので見せる。
        #
        # チェスのナイトと見分けるために入れてあるもの:
        #   首を札の下で切る（駒のような平らな台座を作らない）
        #   たてがみを差し色で首の後ろに置く
        #   面がく（鼻の帯）と口の切れ込み。駒に馬具も口も無い
        head = ('M30 57C35 47 46 40 60 33C67 29 74 27 80 29C91 33 98 46 101 64'
                'L112 112 60 112C59 101 60 93 64 87C57 83 47 79 37 75'
                'C31 72 27 68 27 63C27 60 28 58 30 57Z')
        ear = 'M69 34 78 17 91 31Z'
        # たてがみは耳の後ろから。耳に重ねると耳が緑に欠ける
        mane = 'M83 32C92 37 98 48 101 64L112 112 94 112 87 64C85 48 84 36 83 32Z'
        return (
            f'<g {CLIP}>'
            f'<path d="{ear}" fill="{INK}"/>'
            f'<path d="{head}" fill="{INK}"/>'
            f'<path d="{mane}" fill="{A}"/>'
            # 口の切れ込みと目。地の色で抜く
            f'<path d="M30 63 44 68" stroke="{bg_of(gid)}" stroke-width="4.5" stroke-linecap="round"/>'
            f'<circle cx="63" cy="46" r="3.8" fill="{bg_of(gid)}"/>'
            '</g>')

    if gid == 'page-one':
        # 札を2枚。手前の1枚にハート
        return (card(38, 40, 26, 36, rot=-12)
                + card(58, 44, 26, 36, rot=10, body=suit(HEART, 6.5, 20, 1.5, '#c0392f')))

    if gid == 'coup':
        # 王冠
        return (
            f'<path d="M30 78h60l5-38-18 13-17-25-17 25-18-13Z" fill="{A}" '
            f'stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<path d="M32 86h56" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
            f'<circle cx="60" cy="60" r="4" fill="{CARD}"/>')

    if gid == 'shinkei':
        # 神経衰弱。伏せ札とめくった札
        back = (f'<rect x="4" y="4" width="18" height="28" rx="2.5" fill="{A}"/>')
        return (card(32, 40, 26, 36, rot=-10, body=back)
                + card(60, 44, 26, 36, rot=9, body=txt(13, 25, '7', 20, A)))

    if gid == 'reversi':
        # 盤と石。白黒が分かることが第一
        g = ''.join(f'<path d="M{28 + i * 21} 30v60" stroke="{INK}" stroke-width="2.5"/>' for i in range(1, 3))
        g += ''.join(f'<path d="M28 {30 + i * 20}h64" stroke="{INK}" stroke-width="2.5"/>' for i in range(1, 3))
        return (f'<rect x="28" y="30" width="64" height="60" rx="4" fill="{A}" '
                f'stroke="{INK}" stroke-width="4"/>' + g
                + f'<circle cx="43" cy="45" r="9" fill="{INK}"/>'
                + f'<circle cx="77" cy="45" r="9" fill="{CARD}" stroke="{INK}" stroke-width="3"/>'
                + f'<circle cx="43" cy="75" r="9" fill="{CARD}" stroke="{INK}" stroke-width="3"/>'
                + f'<circle cx="77" cy="75" r="9" fill="{INK}"/>')

    if gid == 'gomoku':
        # 碁盤の線は3本ずつ。石は斜めに3つ並べる。
        # 40pxで並ぶので、線を増やすとただの網目に潰れる
        lines = ''.join(f'<path d="M{42 + i * 18} 34v52" stroke="{INK}" stroke-width="2.8"/>'
                        for i in range(3))
        lines += ''.join(f'<path d="M34 {42 + i * 18}h52" stroke="{INK}" stroke-width="2.8"/>'
                         for i in range(3))
        stones = ''.join(f'<circle cx="{42 + i * 18}" cy="{42 + i * 18}" r="9" fill="{INK}"/>'
                         for i in range(3))
        stones += (f'<circle cx="78" cy="42" r="9" fill="{CARD}" stroke="{INK}" stroke-width="3"/>')
        return (f'<rect x="28" y="28" width="64" height="64" rx="5" fill="{A}" '
                f'stroke="{INK}" stroke-width="4"/>' + lines + stones)

    if gid == 'marubatsu':
        # 3×3。印は2つだけにする。5つ置くと40pxで線と混ざって潰れる。
        # 線は x=50,70 / y=50,70 なので、マスの中心は 40/60/80
        lines = (f'<path d="M50 26v68M70 26v68M26 50h68M26 70h68" stroke="{INK}" '
                 f'stroke-width="5" stroke-linecap="round"/>')
        maru = f'<circle cx="39" cy="39" r="8" fill="none" stroke="{A}" stroke-width="5.5"/>'
        batsu = (f'<path d="M51 51l18 18M69 51l-18 18" stroke="{INK}" '
                 f'stroke-width="6" stroke-linecap="round"/>')
        return lines + maru + batsu

    if gid == 'daifugo':
        # 王冠つきの札3枚（いちばん強い人が大富豪）
        return (card(28, 48, 25, 34, rot=-16)
                + card(48, 44, 25, 34)
                + card(68, 48, 25, 34, rot=16)
                + f'<path d="M44 36h32l3-16-9 6-10-12-10 12-9-6Z" fill="{POP}" '
                  f'stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>')

    if gid == 'babanuki':
        # 伏せ札と、引いてはいけない1枚。道化の顔は40pxで潰れるので、
        # 「どれがババか分からない」を「？」1文字で出す
        return (card(28, 40, 30, 40, rot=-13, fill=A)
                + card(58, 42, 30, 40, rot=8, body=txt(15, 29, '?', 26, A)))

    if gid == 'sevens':
        # 7と、左右に伸びる並び
        return (f'<path d="M26 60h68" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
                + f'<path d="M32 54l-7 6 7 6M88 54l7 6-7 6" fill="none" stroke="{INK}" '
                  f'stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
                + card(46, 36, 28, 38, body=txt(14, 27, '7', 22, A)))

    if gid == 'sugoroku':
        # さいころと、進むマス
        pip = lambda x, y: f'<circle cx="{x}" cy="{y}" r="3.2" fill="{INK}"/>'
        return (f'<rect x="30" y="68" width="18" height="18" rx="3" fill="{A}" stroke="{INK}" stroke-width="3.5"/>'
                f'<rect x="52" y="68" width="18" height="18" rx="3" fill="{CARD}" stroke="{INK}" stroke-width="3.5"/>'
                f'<rect x="74" y="68" width="18" height="18" rx="3" fill="{POP}" stroke="{INK}" stroke-width="3.5"/>'
                f'<rect x="40" y="26" width="40" height="40" rx="7" fill="{CARD}" stroke="{INK}" stroke-width="4"/>'
                + pip(51, 37) + pip(69, 37) + pip(60, 46) + pip(51, 55) + pip(69, 55))

    if gid == 'poko-light':
        # 電球。点いている合図は上の3本線だけにする（光彩は使わない）
        return (f'<path d="M60 26c-11 0-20 9-20 20 0 8 5 12 7 16h26c2-4 7-8 7-16 0-11-9-20-20-20Z" '
                f'fill="{POP}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
                f'<path d="M50 70h20M52 78h16" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
                f'<path d="M60 86h0" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
                f'<g stroke="{A}" stroke-width="4.5" stroke-linecap="round">'
                f'<path d="M60 14v-2"/><path d="M30 28l-2-2"/><path d="M90 28l2-2"/></g>')

    if gid == 'solitaire':
        # 組み上げた札。2枚だけにして大きく出す（3枚だと40pxで潰れる）
        return (card(28, 36, 32, 44, rot=-10, body=txt(16, 30, 'A', 24, A))
                + card(58, 44, 32, 44, rot=10, body=suit(SPADE, 16, 28, 1.9, INK)))

    if gid == 'freecell':
        # 上に空き枠、下に札。フリーセルの「よけておく場所」が要点。
        # 枠は4つあるが、40pxでは2つに減らさないと点線が消える
        cells = ''.join(f'<rect x="{32 + i * 30}" y="28" width="24" height="30" rx="3.5" fill="none" '
                        f'stroke="{INK}" stroke-width="3.5" stroke-dasharray="6 5"/>' for i in range(2))
        return (cells + f'<path d="M44 62v6M76 62v6" stroke="{INK}" stroke-width="3.5" '
                f'stroke-linecap="round"/>'
                + card(44, 68, 32, 24, body=txt(16, 18, 'A', 17, A)))

    if gid == 'sudoku':
        # 3×3の枠と数字をいくつか。9×9をそのまま描くと40pxで網目に潰れるので、
        # ブロック1つぶんを大きく出す。
        # 枠は 28〜92（64px）。線は3等分の 49.3 と 70.7、
        # マスの中心は 38.7 / 60 / 81.3、文字の下端はその +7。
        lines = (f'<path d="M28 49.3h64M28 70.7h64M49.3 28v64M70.7 28v64" '
                 f'stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>')
        return (f'<rect x="28" y="28" width="64" height="64" rx="5" fill="{CARD}" '
                f'stroke="{INK}" stroke-width="4"/>' + lines
                + txt(38.7, 46, '5', 17, A)
                + txt(81.3, 46, '7', 17, INK)
                + txt(60, 67, '3', 17, INK)
                + txt(38.7, 88, '1', 17, INK))

    if gid == 'mine':
        # 2×2の盤。マスの中心は 44 と 76。
        # 左上に地雷（とげ4本＋丸）、右下に数字。要素は枠・地雷・数字の3つ。
        lines = (f'<path d="M28 60h64M60 28v64" stroke="{INK}" '
                 f'stroke-width="3.5" stroke-linecap="round"/>')
        spikes = (f'<path d="M44 32.5v23M32.5 44h23M35.9 35.9l16.2 16.2'
                  f'M52.1 35.9 35.9 52.1" stroke="{INK}" stroke-width="3.5" '
                  f'stroke-linecap="round"/>')
        return (f'<rect x="28" y="28" width="64" height="64" rx="5" fill="{CARD}" '
                f'stroke="{INK}" stroke-width="4"/>' + lines + spikes
                + f'<circle cx="44" cy="44" r="8.5" fill="{INK}"/>'
                + txt(76, 83, '3', 19, A))

    if gid == '2048':
        # 2×2 のタイル。数が大きいほど濃くなる様子を4枚で見せる。
        # 枠は 28〜92。1枚 30px、すき間 4px。
        out = ''
        tiles = ((28, 28, CARD, '2', INK), (62, 28, '#f0c48a', '4', INK),
                 (28, 62, A, '8', '#fffaf0'), (62, 62, '#e6d4ae', '', INK))
        for x, y, bg, n, fg in tiles:
            out += (f'<rect x="{x}" y="{y}" width="30" height="30" rx="6" fill="{bg}" '
                    f'stroke="{INK}" stroke-width="3"/>')
            if n:
                out += txt(x + 15, y + 21, n, 17, fg)
        return out

    if gid == '15puzzle':
        # 2×2 の札。右下だけ空きマスにして、スライドパズルだと分かるようにする。
        # 枠は 28〜92。1枚 30px、すき間 4px。
        out = (f'<rect x="24" y="24" width="72" height="72" rx="9" fill="{INK}" '
               f'opacity="0.18"/>')
        for x, y, n in ((28, 28, '1'), (62, 28, '2'), (28, 62, '3')):
            out += (f'<rect x="{x}" y="{y}" width="30" height="30" rx="6" fill="{CARD}" '
                    f'stroke="{INK}" stroke-width="3"/>')
            out += txt(x + 15, y + 21, n, 17, INK)
        # 空きマスと、そこへ動く向きの矢印
        out += (f'<rect x="62" y="62" width="30" height="30" rx="6" fill="{A}" '
                f'stroke="{INK}" stroke-width="3"/>')
        out += (f'<path d="M70 77h14M78 71l6 6-6 6" stroke="{CARD}" stroke-width="3.5" '
                f'fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        return out

    if gid == 'picross':
        # 4×4 のマス目に、ひし形に塗ったところ。塗る前と塗ったあとが
        # 1枚で分かるように、半分だけ塗ってある。
        art = ('#..#',
               '.##.',
               '.##.',
               '#..#')
        out = (f'<rect x="30" y="30" width="60" height="60" rx="4" fill="{CARD}" '
               f'stroke="{INK}" stroke-width="3.5"/>')
        for y, row in enumerate(art):
            for x, c in enumerate(row):
                if c == '#':
                    out += (f'<rect x="{30 + x * 15}" y="{30 + y * 15}" width="15" height="15" '
                            f'fill="{A}"/>')
        for k in (1, 2, 3):
            out += (f'<path d="M30 {30 + k * 15}h60M{30 + k * 15} 30v60" stroke="{INK}" '
                    f'stroke-width="2" opacity="0.65"/>')
        out += (f'<rect x="30" y="30" width="60" height="60" rx="4" fill="none" '
                f'stroke="{INK}" stroke-width="3.5"/>')
        return out

    if gid == 'pyramid':
        # 札を3段に積んだ山。下の段ほど枚数が多い。
        # 1枚 18×24、段の間は 20px ずらして少し重ねる。
        out = ''
        for r in range(3):
            n = r + 1
            w = n * 18 + (n - 1) * 3
            x0 = 60 - w / 2
            for i in range(n):
                x = x0 + i * 21
                y = 32 + r * 20
                fill = A if (r == 2 and i == 1) else CARD
                out += (f'<rect x="{x}" y="{y}" width="18" height="24" rx="3" fill="{fill}" '
                        f'stroke="{INK}" stroke-width="2.5"/>')
        # 一番下の真ん中の札に「13」の気配を出す（点2つ）
        out += (f'<circle cx="60" cy="80" r="2.6" fill="{CARD}"/>'
                f'<circle cx="60" cy="88" r="2.6" fill="{CARD}"/>')
        return out

    if gid == 'tripeaks':
        # 3つの峰。上に3枚、下に4枚を少し重ねて置く。
        out = ''
        for x in (32, 52, 72):
            out += (f'<rect x="{x}" y="30" width="16" height="22" rx="3" fill="{CARD}" '
                    f'stroke="{INK}" stroke-width="2.5"/>')
        for i, x in enumerate((22, 42, 62, 82)):
            fill = A if i == 1 else CARD
            out += (f'<rect x="{x}" y="50" width="16" height="22" rx="3" fill="{fill}" '
                    f'stroke="{INK}" stroke-width="2.5"/>')
        # 一番下のめくり札
        out += (f'<rect x="52" y="74" width="16" height="22" rx="3" fill="{CARD}" '
                f'stroke="{INK}" stroke-width="2.5"/>')
        return out

    if gid == 'blackjack':
        # A とこの絵札で21。2枚を少し傾けて重ねる。
        out = card(32, 36, 30, 42, rot=-10,
                   body=txt(15, 26, 'A', 19, INK))
        out += card(58, 42, 30, 42, rot=10,
                    body=txt(15, 26, 'K', 19, A))
        return out

    if gid == 'yacht':
        # サイコロ2個。5の目と、差し色で塗った1の目。
        def die(x, y, size, pips, bg):
            o = (f'<rect x="{x}" y="{y}" width="{size}" height="{size}" rx="7" fill="{bg}" '
                 f'stroke="{INK}" stroke-width="3"/>')
            dot = INK if bg != A else CARD
            step = size / 4
            for px, py in pips:
                o += (f'<circle cx="{x + step * px}" cy="{y + step * py}" r="{size * 0.09}" '
                      f'fill="{dot}"/>')
            return o
        five = ((1, 1), (3, 1), (2, 2), (1, 3), (3, 3))
        out = die(26, 30, 38, five, CARD)
        out += die(56, 52, 38, ((2, 2),), A)
        return out

    if gid == 'hitblow':
        # 数字の枠が4つ。当たった1つだけ差し色で、ほかは伏せた「?」。
        out = ''
        for i, ch in enumerate(('7', '?', '?', '?')):
            x = 24 + i * 19
            fill = A if i == 0 else CARD
            fg = CARD if i == 0 else INK
            out += (f'<rect x="{x}" y="42" width="17" height="24" rx="3.5" fill="{fill}" '
                    f'stroke="{INK}" stroke-width="2.5"/>')
            out += txt(x + 8.5, 60, ch, 15, fg)
        return out

    if gid == 'mancala':
        # 横長の盤、両はしのゴール、2段の穴。
        # 40px では穴の数は数えられないので、段が2つあることだけが伝わればいい
        out = (f'<rect x="20" y="38" width="80" height="44" rx="14" fill="{A}" '
               f'stroke="{INK}" stroke-width="4"/>')
        for cx in (31, 89):
            out += (f'<ellipse cx="{cx}" cy="60" rx="6.5" ry="13" fill="{CARD}" '
                    f'stroke="{INK}" stroke-width="3"/>')
        for row, cy in enumerate((50, 70)):
            for i, cx in enumerate((48, 60, 72)):
                out += (f'<circle cx="{cx}" cy="{cy}" r="6.5" fill="{CARD}" '
                        f'stroke="{INK}" stroke-width="3"/>')
                if (row + i) % 2 == 0:
                    out += f'<circle cx="{cx}" cy="{cy}" r="2.6" fill="{INK}"/>'
        return out

    if gid == 'morris':
        # 二重の四角と4本の橋。本物は三重だが、40px では線がつぶれるので2重にする。
        # 上の辺に3つ並べて「ミル」が出来ているところを見せる。
        out = ''
        for a, b in ((32, 88), (51, 69)):
            out += (f'<rect x="{a}" y="{a}" width="{b - a}" height="{b - a}" '
                    f'fill="none" stroke="{INK}" stroke-width="3.5"/>')
        for x1, y1, x2, y2 in ((60, 32, 60, 51), (88, 60, 69, 60), (60, 88, 60, 69), (32, 60, 51, 60)):
            out += f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{INK}" stroke-width="3.5"/>'
        for cx, cy in ((32, 32), (60, 32), (88, 32)):          # そろったミル
            out += f'<circle cx="{cx}" cy="{cy}" r="7.8" fill="{A}" stroke="{INK}" stroke-width="3"/>'
        for cx, cy in ((32, 88), (69, 69)):                     # 相手の駒
            out += f'<circle cx="{cx}" cy="{cy}" r="7.8" fill="{CARD}" stroke="{INK}" stroke-width="3"/>'
        return out

    if gid == 'hex':
        # 3×3 のひし形。ななめ一列がつながっているところを見せる。
        # 本物は 11×11 だが、40px ではマスがつぶれるので 3×3 にしてある。
        import math
        R, out = 11.5, ''
        w = math.sqrt(3) * R
        x0 = (120 - w * 4) / 2 + w / 2              # 横は w*(3 + 1) ぶん
        y0 = (120 - (1.5 * R * 2 + 2 * R)) / 2 + R  # 縦は 1.5R*2 + 2R ぶん
        for r in range(3):
            for c in range(3):
                cx, cy = x0 + w * (c + r / 2), y0 + 1.5 * R * r
                pts = ' '.join(
                    f'{cx + w / 2 * dx:.1f},{cy + R * dy:.1f}'
                    for dx, dy in ((0, -1), (1, -0.5), (1, 0.5), (0, 1), (-1, 0.5), (-1, -0.5)))
                fill = A if r + c == 2 else CARD          # ななめ一列だけ自分の色
                out += f'<polygon points="{pts}" fill="{fill}" stroke="{INK}" stroke-width="3"/>'
        return out

    if gid == 'obake':
        # 色のちがう2体が重なって立っている。手前は正体が見えず、うしろに赤がのぞく。
        def ghost(x, y, k, fill, horn):
            p = f'M{x} {y + 46 * k}V{y + 20 * k}a{20 * k} {20 * k} 0 0 1 {40 * k} 0v{26 * k}l{-10 * k} {-6 * k}l{-10 * k} {6 * k}l{-10 * k} {-6 * k}z'
            o = ''
            if horn:
                o += (f'<path d="M{x + 5 * k} {y + 9 * k}l{-3 * k} {-13 * k}l{12 * k} {6 * k}z'
                      f'M{x + 35 * k} {y + 9 * k}l{3 * k} {-13 * k}l{-12 * k} {6 * k}z" fill="{fill}" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>')
            o += f'<path d="{p}" fill="{fill}" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
            for e in (13, 27):
                o += f'<circle cx="{x + e * k}" cy="{y + 21 * k}" r="{3.4 * k}" fill="{INK}"/>'
            return o
        return ghost(56, 30, 1, '#d9604c', True) + ghost(24, 40, 1.08, CARD, False)

    if gid == 'blokus':
        # ピース2個が「かど」だけでふれている形。これがこのゲームの全部。
        # 4×4ぶんの升目に、2×2のかたまりと L字 を斜めに置く。
        u, out = 17, ''
        x0 = (120 - u * 4) / 2
        y0 = x0
        def blk(cells, fill):
            o = ''
            for r, c in cells:
                o += (f'<rect x="{x0 + c * u:.1f}" y="{y0 + r * u:.1f}" '
                      f'width="{u}" height="{u}" rx="2.6" '
                      f'fill="{fill}" stroke="{INK}" stroke-width="3"/>')
            return o
        out += blk([(0, 0), (0, 1), (1, 0), (1, 1)], A)
        out += blk([(2, 2), (2, 3), (3, 2)], CARD)
        return out

    if gid == 'connect4':
        # 穴のあいた板。下の段に4つそろっていて、上からもう1枚落ちてくるところ。
        # 段をもっと増やすと 40px で穴がつぶれるので、2段だけにしてある。
        out = (f'<rect x="30" y="46" width="60" height="46" rx="6" '
               f'fill="none" stroke="{INK}" stroke-width="3.5"/>')
        for cx in (41, 53, 65, 77):
            out += (f'<circle cx="{cx}" cy="60" r="7.4" fill="{CARD}" '
                    f'stroke="{INK}" stroke-width="3"/>')
        for cx in (41, 53, 65, 77):
            out += (f'<circle cx="{cx}" cy="79" r="7.4" fill="{A}" '
                    f'stroke="{INK}" stroke-width="3"/>')
        out += f'<circle cx="53" cy="33" r="7.4" fill="{A}" stroke="{INK}" stroke-width="3"/>'
        return out

    if gid == 'spider':
        # 札を縦に重ねた列。列は2つだけにして、1枚ずつの幅を広く取る。
        # スパイダーはスペードの遊びなので、見えている札にスペードを置く
        out = ''
        for i, n in enumerate((3, 2)):
            x = 32 + i * 32
            top = 82 - n * 13
            out += (f'<rect x="{x}" y="{top}" width="26" height="{n * 13 + 8}" rx="3.5" '
                    f'fill="{CARD}" stroke="{INK}" stroke-width="3.5"/>')
            for k in range(1, n):
                y = top + k * 13
                out += f'<path d="M{x} {y}h26" stroke="{INK}" stroke-width="3"/>'
            out += suit(SPADE, x + 13, top + n * 13 + 1, 1.25, A)
        return out

    if gid == 'backgammon':
        # 三角のならぶ盤に、赤と白の駒
        out = f'<rect x="25" y="27" width="70" height="66" rx="5" fill="#ecd3a4" stroke="{INK}" stroke-width="3.4"/>'
        for i in range(4):
            x = 28 + i * 16
            out += f'<path d="M{x} 29.5h16l-8 26Z" fill="{("#7d2430", CARD)[i % 2]}" stroke="{INK}" stroke-width="1.8"/><path d="M{x} 90.5h16l-8 -26Z" fill="{(CARD, "#7d2430")[i % 2]}" stroke="{INK}" stroke-width="1.8"/>'
        for x, y, c in ((36, 82, '#c8452f'), (36, 67, '#c8452f'), (84, 82, '#c8452f'), (52, 38, CARD), (52, 53, CARD), (84, 38, CARD)):
            out += f'<circle cx="{x}" cy="{y}" r="7.6" fill="{c}" stroke="{INK}" stroke-width="2.8"/>'
        return out
    if gid == 'kabe':
        # 3×3のマスに、かべが2枚と、赤と青のコマ
        out = ''.join(f'<rect x="{25 + i % 3 * 25}" y="{25 + i // 3 * 25}" width="20" height="20" rx="3" fill="{CARD}" stroke="{INK}" stroke-width="2.4"/>' for i in range(9))
        out += f'<rect x="24" y="44" width="47" height="7.4" rx="2" fill="#f0a93a" stroke="{INK}" stroke-width="2.4"/><rect x="69" y="49" width="7.4" height="47" rx="2" fill="#8a5a34" stroke="{INK}" stroke-width="2.4"/>'
        for x, y, c in ((60, 86, '#c8452f'), (60, 36, '#2b6cb0')):
            out += f'<path d="M{x - 8} {y + 8}Q{x - 7} {y} {x - 3.4} {y - 2}A5.6 5.6 0 1 1 {x + 3.4} {y - 2}Q{x + 7} {y} {x + 8} {y + 8}Z" fill="{c}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
        return out
    if gid == 'kaisen':
        # マス目の海に、船が1せき。はずれの丸と、当たりのバツ
        out = f'<rect x="27" y="27" width="66" height="66" rx="6" fill="#8fc3cc" stroke="{INK}" stroke-width="3.4"/>'
        for i in (1, 2): out += f'<path d="M{27 + i * 22} 27V93M27 {27 + i * 22}H93" stroke="{INK}" stroke-width="1.8" opacity=".55"/>'
        out += f'<path d="M30 60Q31 51.5 38 51H79Q88 53.5 90.5 60Q88 66.5 79 69H38Q31 68.5 30 60Z" fill="#c98b4f" stroke="{INK}" stroke-width="3"/>'
        out += ''.join(f'<circle cx="{x}" cy="60" r="4.4" fill="{CARD}" stroke="{INK}" stroke-width="2.2"/>' for x in (38, 60))
        out += f'<circle cx="80" cy="60" r="8" fill="#c8452f" stroke="{INK}" stroke-width="2.6"/><path d="M76.6 56.6l6.8 6.8m0-6.8l-6.8 6.8" stroke="{CARD}" stroke-width="2.8" stroke-linecap="round"/>'
        out += ''.join(f'<circle cx="{x}" cy="{y}" r="4.6" fill="{CARD}" stroke="{INK}" stroke-width="2.4"/>' for x, y in ((60, 38), (38, 82)))
        return out
    if gid == 'shimabiraki':
        # 六角の島に、小屋が1軒。海の波
        import math
        hx = lambda x, y, u: 'M' + 'L'.join(f'{x + u * math.cos(math.radians(60 * i - 90)):.1f} {y + u * math.sin(math.radians(60 * i - 90)):.1f}' for i in range(6)) + 'Z'
        out = ''
        for x, y, c in ((44, 39, '#a9cf8f'), (76, 39, '#f3dc8a'), (28, 66.5, '#cfc6b8'), (60, 66.5, '#a9cf8f'), (92, 66.5, '#f3dc8a')):
            out += f'<path d="{hx(x, y, 18.4)}" fill="{c}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>'
        out += (f'<rect x="51.5" y="65" width="17" height="12" fill="{CARD}" stroke="{INK}" stroke-width="3"/>'
                f'<path d="M47.5 66 60 54 72.5 66Z" fill="#c8452f" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                f'<path d="M37 97q6-5 12 0t12 0 12 0 12 0" fill="none" stroke="#1f6680" stroke-width="4" stroke-linecap="round"/>')
        return out
    if gid == 'machinami':
        # 4枚のタイルが並んだ地図。道が左下から右へ抜け、家と森がある
        out = ''
        for x, y, c in ((29, 29, '#a9cf8f'), (60, 29, '#f0b08c'), (29, 60, '#ece3a8'), (60, 60, '#ece3a8')):
            out += f'<rect x="{x}" y="{y}" width="31" height="31" fill="{c}" stroke="{INK}" stroke-width="3.5"/>'
        road = 'M44.5 91V75.5H91'
        out += f'<path d="{road}" fill="none" stroke="{INK}" stroke-width="13"/><path d="{road}" fill="none" stroke="{CARD}" stroke-width="7"/>'
        for x, y in ((38, 46), (51, 43)):
            out += f'<path d="M{x} {y}v9" stroke="{INK}" stroke-width="3.4"/><circle cx="{x}" cy="{y - 2}" r="6.4" fill="#4f8f4a" stroke="{INK}" stroke-width="2.8"/>'
        out += (f'<rect x="67.5" y="43" width="16" height="11" fill="{CARD}" stroke="{INK}" stroke-width="2.8"/>'
                f'<path d="M64 44 75.5 33.5 87 44Z" fill="#c8452f" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>')
        return out
    if gid == 'minishogi':
        # 将棋の駒2枚。手前の駒は、上と左右ななめに動ける印つき
        def koma(x, y, k, rot, fill, marks=''):
            return (f'<g transform="rotate({rot} {x} {y}) translate({x} {y}) scale({k})">'
                    f'<path d="M0-26 17-17 21 25H-21L-17-17Z" fill="{fill}" stroke="{INK}" stroke-width="{4/k:.1f}" stroke-linejoin="round"/>{marks}</g>')
        king = f'<path d="M-9-8H9M0-8V14M-7 3H7M-11 14H11" stroke="{INK}" stroke-width="4" stroke-linecap="round" fill="none"/>'
        return koma(79, 44, .72, 180, '#e9c98a') + koma(52, 66, 1.12, 0, CARD, king)
    if gid == 'koikoi':
        # 「芒に月」と「桜」の2枚。花札だとひと目で分かる組み合わせ
        petal = ''.join(f'<circle cx="{17 + 8 * dx:.1f}" cy="{25 + 8 * dy:.1f}" r="6.2" fill="#f6a8bd" stroke="{INK}" stroke-width="2.4"/>'
                        for dx, dy in ((0, -1), (.95, -.31), (.59, .81), (-.59, .81), (-.95, -.31)))
        sakura = petal + f'<circle cx="17" cy="25" r="3.6" fill="{A}" stroke="{INK}" stroke-width="2"/>'
        moon = (f'<path d="M1.7 4a2.3 2.3 0 0 1 2.3-2.3h26a2.3 2.3 0 0 1 2.3 2.3v30H1.7Z" fill="#d9502f"/>'
                f'<circle cx="17" cy="18" r="10.5" fill="{CARD}" stroke="{INK}" stroke-width="2.6"/>'
                f'<path d="M1.7 38Q17 24 32.3 38V46a2.3 2.3 0 0 1-2.3 2.3H4A2.3 2.3 0 0 1 1.7 46Z" fill="#5b5146" stroke="{INK}" stroke-width="2.6"/>')
        return card(25, 34, 34, 50, -10, body=sakura) + card(58, 32, 34, 50, 9, body=moon)

    def koma_big(x, y, k, rot, fill, marks=''):
        return (f'<g transform="rotate({rot} {x} {y}) translate({x} {y}) scale({k})">'
                f'<path d="M0-26 17-17 21 25H-21L-17-17Z" fill="{fill}" stroke="{INK}" stroke-width="{4/k:.1f}" stroke-linejoin="round"/>{marks}</g>')
    if gid == 'chess':
        # ナイト（馬の頭）。チェスだとひと目で分かる駒
        return (f'<path d="M41 80C41 63 55 58 54 47L41 55C35 58 30 52 33 47L46 31 50 22 57 28C74 29 83 45 80 80Z" fill="{CARD}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
                f'<path d="M66 37C74 47 74 60 71 72" fill="none" stroke="{A}" stroke-width="5" stroke-linecap="round"/><circle cx="51" cy="40" r="3" fill="{INK}"/>'
                f'<rect x="33" y="80" width="54" height="13" rx="4" fill="{A}" stroke="{INK}" stroke-width="4.5"/>')
    if gid == 'shogi':
        # 「飛」にあたる十字の印の駒と、うしろに2枚
        cross = f'<path d="M0-13V17M-11 2H11" stroke="{A}" stroke-width="5.5" stroke-linecap="round"/>'
        return koma_big(38, 52, .82, -14, '#e9c98a') + koma_big(82, 52, .82, 14, '#e9c98a') + koma_big(60, 63, 1.2, 0, CARD, cross)
    if gid == 'checkers':
        # 盤の上を、赤い駒が黒い駒を飛びこえる
        out = ''.join(f'<rect x="{27 + 22 * c}" y="{27 + 22 * r}" width="22" height="22" fill="{"#8a5a3a" if (r + c) % 2 else CARD}"/>' for r in range(3) for c in range(3))
        out += f'<rect x="27" y="27" width="66" height="66" fill="none" stroke="{INK}" stroke-width="4"/>'
        out += f'<circle cx="60" cy="60" r="10.5" fill="#3a3330" stroke="{INK}" stroke-width="3.5"/><circle cx="60" cy="60" r="5" fill="none" stroke="{CARD}" stroke-width="2"/>'
        return out + f'<circle cx="38" cy="82" r="10.5" fill="{A}" stroke="{INK}" stroke-width="3.5"/><circle cx="38" cy="82" r="5" fill="none" stroke="{CARD}" stroke-width="2"/><path d="M41 67C44 42 64 30 82 34M75 26 83 34 74 41" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    if gid == 'go9':
        # 線の交わる所に置いた石
        out = '<rect x="27" y="27" width="66" height="66" rx="5" fill="#e6bd72" stroke="{0}" stroke-width="4"/>'.format(INK)
        out += f'<path d="M41 27V93M60 27V93M79 27V93M27 41H93M27 60H93M27 79H93" stroke="{INK}" stroke-width="2.6"/>'
        for x, y, b in ((60, 41, 1), (41, 60, 1), (60, 60, 0), (79, 60, 1), (79, 79, 0)):
            out += f'<circle cx="{x}" cy="{y}" r="9.2" fill="{INK if b else CARD}" stroke="{INK}" stroke-width="3"/>'
        return out
    if gid == 'hasami':
        # まん中の1枚を、両側からはさむ
        return (koma_big(32, 60, .68, 0, CARD) + koma_big(88, 60, .68, 0, CARD) + koma_big(60, 60, .68, 180, A)
                + f'<path d="M22 88H44M37 81 45 88 37 95M98 88H76M83 81 75 88 83 95" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>')
    if gid == 'tenohira':
        # 3×4の盤に、小さな駒が向かい合う
        out = f'<rect x="35" y="24" width="50" height="72" rx="5" fill="#f0cf96" stroke="{INK}" stroke-width="4"/><path d="M51.7 24V96M68.3 24V96M35 42H85M35 60H85M35 78H85" stroke="{INK}" stroke-width="2.4"/>'
        for x, y, rot, f in ((60, 33, 180, A), (43, 51, 180, A), (76, 69, 0, CARD), (60, 87, 0, CARD), (43, 87, 0, CARD)):
            out += koma_big(x, y, .3, rot, f).replace('stroke-width="13.3"', 'stroke-width="9"')
        return out
    if gid == 'hearts':
        # ハートの札に、スペードのQが混じる
        return card(28, 33, 34, 50, -12, body=suit(HEART, 6, 26, 1.75, A)) + card(57, 34, 34, 50, 10, body=suit(SPADE, 8.5, 34, 1.35, INK) + txt(17, 20, 'Q', 17))
    if gid == 'spades':
        return card(27, 38, 30, 44, -16, body=suit(HEART, 6, 24, 1.45, '#b3324a')) + card(63, 38, 30, 44, 16, body=suit(HEART, 6, 24, 1.45, '#b3324a')) + card(42, 28, 36, 54, 0, body=suit(SPADE, 5, 27, 2.1, A))
    if gid == 'ginrummy':
        # 続き番号の3枚
        return card(22, 41, 30, 44, -14, body=txt(15, 29, '6', 21, A)) + card(45, 35, 30, 44, 0, body=txt(15, 29, '7', 21, A)) + card(68, 41, 30, 44, 14, body=txt(15, 29, '8', 21, A))
    if gid == 'speed':
        # 飛んでいく札と、勢いの線
        return (card(58, 38, 34, 50, 0, body=txt(17, 33, '5', 25)) + card(39, 26, 34, 50, -16, body=txt(17, 33, '4', 25, A))
                + f'<path d="M20 53H33M17 66H36M23 79H40" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>')

    if gid == 'xiangqi':
        # 丸い駒が、間の1枚を飛びこえてねらう
        def dk(x, y, r, c, m=''):
            return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{CARD}" stroke="{INK}" stroke-width="4"/><circle cx="{x}" cy="{y}" r="{r - 5}" fill="none" stroke="{c}" stroke-width="2.6"/>{m}'
        cross = f'<path d="M33 60H47M40 53V67" stroke="{A}" stroke-width="4.5" stroke-linecap="round"/>'
        return (f'<path d="M20 74H100" stroke="{INK}" stroke-width="3"/>' + dk(34, 74, 16, A, f'<path d="M28 74H40M34 68V80" stroke="{A}" stroke-width="4" stroke-linecap="round"/>') + dk(61, 74, 11, INK) + dk(88, 74, 16, INK, f'<circle cx="88" cy="74" r="4" fill="{INK}"/>')
                + f'<path d="M36 50C44 26 74 24 84 46M73 43 85 48 91 36" fill="none" stroke="{A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    if gid == 'jungle':
        # ぞうの顔。とくちょうの大きな耳と鼻
        return (f'<ellipse cx="33" cy="54" rx="17" ry="22" fill="#a9bccb" stroke="{INK}" stroke-width="4.5"/><ellipse cx="87" cy="54" rx="17" ry="22" fill="#a9bccb" stroke="{INK}" stroke-width="4.5"/>'
                f'<path d="M37 50C37 24 83 24 83 50C83 62 74 66 71 72C69 84 76 86 82 82L86 90C74 99 57 96 56 78C55 68 37 66 37 50Z" fill="#c4d2dd" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
                f'<circle cx="51" cy="51" r="3.6" fill="{INK}"/><circle cx="69" cy="51" r="3.6" fill="{INK}"/><circle cx="27" cy="88" r="11" fill="{A}" stroke="{INK}" stroke-width="4"/>' + txt(27, 93.5, '8', 15, CARD))
    if gid == 'renju':
        # 打てない所に×
        out = f'<rect x="25" y="25" width="70" height="70" rx="5" fill="#e6bd72" stroke="{INK}" stroke-width="4"/><path d="M42 25V95M60 25V95M78 25V95M25 42H95M25 60H95M25 78H95" stroke="{INK}" stroke-width="2.6"/>'
        for x, y in ((42, 42), (42, 60), (60, 78), (78, 78)):
            out += f'<circle cx="{x}" cy="{y}" r="8.4" fill="{INK}"/>'
        return out + f'<circle cx="78" cy="42" r="8.4" fill="{CARD}" stroke="{INK}" stroke-width="3"/><path d="M34.500 70.500 49.500 85.500M49.500 70.500 34.500 85.500" stroke="#c1352f" stroke-width="6" stroke-linecap="round"/>'
    if gid == 'konane':
        # 石の並んだ盤で、1つ飛びこえる
        out = f'<rect x="23" y="23" width="74" height="74" rx="9" fill="#6b4a39" stroke="{INK}" stroke-width="4.5"/>'
        for r in range(3):
            for c in range(3):
                x, y = 38 + 22 * c, 38 + 22 * r
                out += f'<circle cx="{x}" cy="{y}" r="5.500" fill="#3f2a20"/>' if (r, c) == (1, 2) else f'<circle cx="{x}" cy="{y}" r="8.800" fill="{INK if (r + c) % 2 else CARD}" stroke="{INK}" stroke-width="2.500"/>'
        return out + '<path d="M38 50C44 34 72 32 80 47M70 45 81 50 86 39" fill="none" stroke="#f0b429" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    if gid == 'pachisi':
        # 十字の盤と、4色の駒
        out = f'<path d="M48 20H72V48H100V72H72V100H48V72H20V48H48Z" fill="{CARD}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M56 20V48M64 20V48M56 72V100M64 72V100M20 56H48M20 64H48M72 56H100M72 64H100M48 29H72M48 38H72M48 82H72M48 91H72M29 48V72M38 48V72M82 48V72M91 48V72" stroke="{INK}" stroke-width="1.600"/><rect x="48" y="48" width="24" height="24" fill="{A}" stroke="{INK}" stroke-width="3"/>'
        for x, y, c in ((52, 88, '#e0a91b'), (88, 68, '#2f7d4f'), (68, 32, '#c43d33'), (32, 52, '#3a6fb0')):
            out += f'<circle cx="{x}" cy="{y}" r="7" fill="{c}" stroke="{INK}" stroke-width="3"/>'
        return out
    if gid == 'napoleon':
        # 二角帽と札
        return (card(43, 50, 34, 44, 0, body=suit(SPADE, 6, 20, 1.6, INK))
                + f'<path d="M22 52C24 28 45 18 60 18S96 28 98 52C84 43 74 41 60 41S36 43 22 52Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><circle cx="60" cy="30" r="5" fill="#f0b429" stroke="{INK}" stroke-width="2.500"/>')
    if gid == 'euchre':
        # いちばん強い2枚のJ
        return card(27, 32, 36, 54, -11, body=txt(18, 25, 'J', 22, INK) + suit(CLUB, 11, 33, .85, INK)) + card(58, 32, 36, 54, 11, body=txt(18, 25, 'J', 22, A) + suit(SPADE, 11, 33, .85, A))
    if gid == 'cribbage':
        # 穴の空いた板と、2本の棒
        out = f'<rect x="20" y="56" width="80" height="34" rx="8" fill="#d9a766" stroke="{INK}" stroke-width="4.500"/>'
        for r in range(2):
            for c in range(6):
                out += f'<circle cx="{31 + 11.6 * c:.1f}" cy="{66 + 14 * r}" r="2.600" fill="{INK}"/>'
        return out + f'<path d="M54 66 47 28" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M54 66 47 28" stroke="#c1352f" stroke-width="5" stroke-linecap="round"/><path d="M77.500 80 84 38" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M77.500 80 84 38" stroke="#2f6fb0" stroke-width="5" stroke-linecap="round"/>'
    if gid == 'gofish':
        # 札をくわえた魚
        return (card(74, 36, 24, 34, 12, body=txt(12, 23, '7', 17, A)) + f'<path d="M34 62 18 47V78Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M30 62C40 38 70 38 84 58L76 63 84 69C70 86 40 86 30 62Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>'
                f'<circle cx="67" cy="55" r="4.500" fill="{CARD}" stroke="{INK}" stroke-width="2.500"/><path d="M48 52C53 58 53 67 48 73" fill="none" stroke="{INK}" stroke-width="3.500" stroke-linecap="round"/>')
    if gid == 'dobon':
        # 2枚の札をたした数が、水しぶきになって落ちる
        return (f'<path d="M60 98C34 98 20 88 22 76C30 82 34 78 33 68C42 76 47 72 48 62H72C73 72 78 76 87 68C86 78 90 82 98 76C100 88 86 98 60 98Z" fill="#8fc6e6" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>'
                + card(29, 24, 26, 37, -10, body=txt(13, 25, '3', 19)) + card(65, 24, 26, 37, 10, body=txt(13, 25, '4', 19, A)) + f'<path d="M54 50H66M60 44V56" stroke="{INK}" stroke-width="4.500" stroke-linecap="round"/>')

    if gid == 'chaturanga':
        # 車輪の駒（車）と、古い盤の×印
        return (f'<rect x="22" y="22" width="76" height="76" rx="6" fill="#f0d9b0" stroke="{INK}" stroke-width="4"/><path d="M60 22V98M22 60H98" stroke="{INK}" stroke-width="2.600"/><path d="M31 31 51 51M51 31 31 51M69 69 89 89M89 69 69 89" stroke="{INK}" stroke-width="2.600" opacity=".45"/>'
                f'<circle cx="60" cy="58" r="26" fill="{A}" stroke="{INK}" stroke-width="4.500"/><circle cx="60" cy="58" r="17" fill="#f6dcc0" stroke="{INK}" stroke-width="3"/><path d="M60 41V75M43 58H77M48 46 72 70M72 46 48 70" stroke="{INK}" stroke-width="3.200"/><circle cx="60" cy="58" r="5" fill="{A}" stroke="{INK}" stroke-width="3"/>')
    if gid == 'brazilian':
        # 王さまが、ななめに遠くまで走る
        return (f'<rect x="22" y="22" width="76" height="76" rx="7" fill="#f3e2c0" stroke="{INK}" stroke-width="4"/>' + ''.join(f'<rect x="{24 + 18 * c}" y="{24 + 18 * r}" width="18" height="18" fill="#b98d5c"/>' for r in range(4) for c in range(4) if (r + c) % 2)
                + f'<path d="M46 74 84 36" stroke="#f0b429" stroke-width="5" stroke-linecap="round"/><path d="M72 32 88 32 88 48" fill="none" stroke="#f0b429" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
                + f'<circle cx="38" cy="82" r="17" fill="{A}" stroke="{INK}" stroke-width="4.500"/><path d="M29 90 27 75 34 80 38 72 42 80 49 75 47 90Z" fill="#f0b429" stroke="{INK}" stroke-width="2.600" stroke-linejoin="round"/>')
    if gid == 'tablut':
        # まん中の王と、囲む駒。1本だけ開いた逃げ道
        out = f'<rect x="21" y="21" width="78" height="78" rx="7" fill="#ecd9ae" stroke="{INK}" stroke-width="4"/>'
        for x, y in ((36, 36), (60, 34), (34, 60), (36, 84), (60, 86), (84, 84)):
            out += f'<circle cx="{x}" cy="{y}" r="8.500" fill="{A}" stroke="{INK}" stroke-width="3.200"/>'
        return out + f'<path d="M72 60H93M85 51 94 60 85 69" fill="none" stroke="#c1352f" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="58" cy="60" r="14" fill="#ffd873" stroke="{INK}" stroke-width="4"/><path d="M51 66 49 55 55 59 58 52 61 59 67 55 65 66Z" fill="#c1352f" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    if gid == 'chinesecheckers':
        # 六角の星の盤と、飛ぶ玉
        out = f'<path d="M60 14 74 38H102L88 61 102 84H74L60 108 46 84H18L32 61 18 38H46Z" fill="#efdcb8" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>'
        for x, y, c in ((60, 28, '#2f6fb0'), (52, 43, '#2f6fb0'), (68, 43, '#2f6fb0'), (60, 94, '#c1352f'), (52, 79, '#c1352f'), (44, 61, CARD), (76, 61, CARD), (68, 79, CARD)):
            out += f'<circle cx="{x}" cy="{y}" r="6.300" fill="{c}" stroke="{INK}" stroke-width="2.600"/>'
        return out + f'<circle cx="60" cy="61" r="7" fill="#c1352f" stroke="{INK}" stroke-width="2.800"/><path d="M43 52C48 42 70 42 77 51" fill="none" stroke="{A}" stroke-width="4.500" stroke-linecap="round"/>'
    if gid == 'dominoes':
        # つながった2枚の牌
        def tile(x, y, a, b, rot):
            P = {1: ((0, 0),), 3: ((-6, -6), (0, 0), (6, 6)), 5: ((-6, -6), (6, -6), (0, 0), (-6, 6), (6, 6)), 6: ((-6, -7), (-6, 0), (-6, 7), (6, -7), (6, 0), (6, 7))}
            g = f'<g transform="translate({x} {y}) rotate({rot})"><rect x="-14" y="-28" width="28" height="56" rx="5" fill="{CARD}" stroke="{INK}" stroke-width="4"/><path d="M-9 0H9" stroke="{INK}" stroke-width="2.600"/>'
            for n, dy in ((a, -14), (b, 14)):
                for px, py in P[n]:
                    g += f'<circle cx="{px}" cy="{py * .9 + dy:.1f}" r="2.700" fill="{A if n == 5 else INK}"/>'
            return g + '</g>'
        return tile(40, 53, 3, 5, 0) + tile(70, 81, 5, 6, -90) + tile(84, 38, 1, 3, 12)
    if gid == 'minibridge':
        # 広げて見せた味方の手札と、橋
        out = ''
        for i, (r, col, sh) in enumerate((('A', INK, SPADE), ('K', A, HEART), ('Q', INK, CLUB))):
            out += card(24 + 20 * i, 22, 30, 44, 0, body=txt(11, 20, r, 16, col) + suit(sh, 10, 31, .75, col))
        return out + f'<path d="M16 92H104" stroke="{INK}" stroke-width="6" stroke-linecap="round"/><path d="M22 92C30 68 48 68 60 92C72 68 90 68 98 92" fill="none" stroke="{A}" stroke-width="6" stroke-linecap="round"/><path d="M41 74V92M79 74V92" stroke="{INK}" stroke-width="4.500" stroke-linecap="round"/>'
    if gid == 'twotenjack':
        # 宝の2・10・Jと、毒のスペード
        return (card(16, 38, 31, 46, -12, body=txt(15, 21, '2', 19, A) + suit(HEART, 9, 28, .8, A)) + card(44, 28, 32, 48, 0, body=txt(16, 21, '10', 18, A) + suit(HEART, 10, 29, .8, A)) + card(73, 38, 31, 46, 12, body=txt(15, 21, 'J', 19, INK) + suit(SPADE, 9, 28, .8, INK))
                + f'<circle cx="60" cy="90" r="12" fill="#f0b429" stroke="{INK}" stroke-width="3.500"/><path d="M53 90H67M60 83V97" stroke="{INK}" stroke-width="3.500" stroke-linecap="round"/>')
    if gid == 'goninkan':
        # 2人と3人の組
        out = f'<path d="M60 18V102" stroke="{INK}" stroke-width="3" stroke-dasharray="4 6"/>'
        def man(x, y, c, s=1):
            return f'<path d="M{x - 13 * s} {y + 27 * s}C{x - 13 * s} {y + 6 * s} {x + 13 * s} {y + 6 * s} {x + 13 * s} {y + 27 * s}Z" fill="{c}" stroke="{INK}" stroke-width="3.500" stroke-linejoin="round"/><circle cx="{x}" cy="{y}" r="{8.500 * s}" fill="{CARD}" stroke="{INK}" stroke-width="3.500"/>'
        return out + man(38, 33, A, .95) + man(38, 67, A, .95) + ''.join(man(82, y, '#d79a3f', .72) for y in (27, 51, 75))
    if gid == 'casino':
        # 5と3で8を取る
        return (card(18, 22, 28, 40, -7, body=txt(14, 26, '5', 23, INK)) + card(74, 22, 28, 40, 7, body=txt(14, 26, '3', 23, INK)) + f'<path d="M54 42H66M60 36V48" stroke="{INK}" stroke-width="4.500" stroke-linecap="round"/>'
                + f'<path d="M34 68C36 78 40 82 45 84M86 68C84 78 80 82 75 84" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>' + card(43, 58, 34, 46, 0, body=txt(17, 32, '8', 30, A)))
    if gid == 'crazyeights':
        # 4つのマークに変わる8
        return (card(36, 24, 48, 68, 0, body=txt(24, 48, '8', 44, A)) + ''.join(f'<circle cx="{x}" cy="{y}" r="13" fill="{CARD}" stroke="{INK}" stroke-width="3.500"/>' + suit(s, x - 4.1, y, .67, c) for x, y, s, c in ((30, 34, SPADE, INK), (90, 34, HEART, '#c1352f'), (30, 84, '<path d="M6.2-7.500 12-.400 6.200 6.700.400-.400Z"/>', '#c1352f'), (90, 84, CLUB, INK))))

    if gid == 'ur':
        # 花のマスと、三角のさいころ
        out = ''.join(f'<rect x="{18 + 21 * c}" y="{50 if r else 28}" width="21" height="22" fill="{"#fff3d6" if (r + c) % 2 else "#e2b876"}" stroke="{INK}" stroke-width="3.500"/>' for r in (0, 1) for c in range(4))
        out += ''.join(f'<ellipse cx="70.500" cy="55" rx="3.200" ry="6" fill="#c1352f" transform="rotate({45 * k} 70.500 61)"/>' for k in range(8)) + f'<circle cx="70.500" cy="61" r="2.800" fill="#f0b429"/>'
        return out + f'<circle cx="28.500" cy="61" r="7.500" fill="{CARD}" stroke="{INK}" stroke-width="3.200"/><circle cx="49.500" cy="39" r="7.500" fill="{A}" stroke="{INK}" stroke-width="3.200"/><path d="M80 70 100 100H60Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><circle cx="80" cy="79" r="4.500" fill="{CARD}"/>'
    if gid == 'baghchal':
        # トラの顔と、線の盤
        return (f'<path d="M22 22H98V98H22ZM60 22V98M22 60H98M22 22 98 98M98 22 22 98" fill="none" stroke="{INK}" stroke-width="3" opacity=".55"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="8" fill="{CARD}" stroke="{INK}" stroke-width="3.200"/>' for x, y in ((24, 60), (60, 24), (96, 60), (60, 97)))
                + f'<path d="M40 48 37 32 51 39H69L83 32 80 48C88 66 78 84 60 84C42 84 32 66 40 48Z" fill="#f0a33a" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M60 40V52M52 41 54 49M68 41 66 49M38 62H46M82 62H74M41 71 48 69M79 71 72 69" stroke="{INK}" stroke-width="3.500" stroke-linecap="round"/><circle cx="50" cy="59" r="3.500" fill="{INK}"/><circle cx="70" cy="59" r="3.500" fill="{INK}"/><path d="M55 67H65L60 73ZM60 73V77" fill="{INK}" stroke="{INK}" stroke-width="2.500" stroke-linejoin="round"/>')
    if gid == 'musashi':
        # 四角い盤の下に、牛部屋の三角
        return (f'<path d="M30 18H90V72H30ZM60 18V72M30 45H90M30 18 90 72M90 18 30 72M60 72 36 102H84ZM60 72V102M48 87H72" fill="#f7f2ff" stroke="{INK}" stroke-width="3.200" stroke-linejoin="round"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="6.500" fill="{CARD}" stroke="{INK}" stroke-width="3"/>' for x, y in ((30, 18), (60, 18), (90, 18), (30, 45), (90, 45), (30, 72), (90, 72)))
                + f'<circle cx="60" cy="47" r="13" fill="{A}" stroke="{INK}" stroke-width="4.200"/><circle cx="60" cy="47" r="5" fill="#f0b429"/>')
    if gid == 'janggi':
        # 八角の駒。斜めの線が入った宮
        def koma(x, y, r, c, t):
            k = r * .414
            return f'<path d="M{x - k:.1f} {y - r}H{x + k:.1f}L{x + r} {y - k:.1f}V{y + k:.1f}L{x + k:.1f} {y + r}H{x - k:.1f}L{x - r} {y + k:.1f}V{y - k:.1f}Z" fill="{CARD}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>' + txt(x, y + r * .42, t, r * 1.15, c)
        return f'<path d="M24 24H96V96H24ZM60 24V96M24 60H96M24 24 96 96M96 24 24 96" fill="none" stroke="{INK}" stroke-width="3.200" opacity=".6"/>' + koma(76, 78, 19, '#c1352f', '漢') + koma(49, 48, 27, A, '楚')
    if gid == 'makruk':
        # 段の付いた塔の形の王と、貝
        return (f'<path d="M30 98H74L70 86H34ZM37 86C32 70 44 66 44 54H60C60 66 72 70 67 86ZM42 54H62L58 44H46ZM47 44C47 34 52 34 52 20C52 34 57 34 57 44Z" fill="{A}" stroke="{INK}" stroke-width="4.200" stroke-linejoin="round"/><path d="M40 72H64" stroke="{CARD}" stroke-width="3.500" stroke-linecap="round"/>'
                f'<path d="M74 98C68 82 76 66 88 66C100 66 104 82 98 98Z" fill="{CARD}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/><path d="M86 72V92M80 78H92M80 86H92" stroke="{INK}" stroke-width="2.600" stroke-linecap="round"/>')
    if gid == 'daut':
        # 伏せた札の山に、うたがいの「？」
        return (card(24, 50, 34, 46, -14, fill=A) + card(38, 50, 34, 46, 4, fill=A) + f'<path d="M46 60 64 62M45 72 63 74M44 84 62 86" stroke="{CARD}" stroke-width="3.500" stroke-linecap="round" opacity=".8"/>'
                + f'<path d="M58 20H94C101 20 104 24 104 30V48C104 54 101 58 94 58H76L64 68 66 58H58C52 58 49 54 49 48V30C49 24 52 20 58 20Z" fill="{CARD}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>' + txt(76, 52, '?', 36, '#c1352f'))
    if gid == 'fiftyone':
        # 同じマークの5枚の扇と、51
        out = ''
        for i in range(5):
            out += f'<g transform="rotate({-34 + 17 * i} 60 104)"><rect x="46" y="26" width="28" height="42" rx="4" fill="{CARD}" stroke="{INK}" stroke-width="3.600"/>' + suit(HEART, 53.5, 38, 1.05, '#c1352f') + '</g>'
        return out + f'<circle cx="60" cy="84" r="21" fill="{A}" stroke="{INK}" stroke-width="4.500"/>' + txt(60, 93, '51', 25, CARD)
    if gid == 'pinochle':
        # スペードのQとダイヤのJ
        DIA = '<path d="M6.2-7.500 12-.400 6.200 6.700.400-.400Z"/>'
        def su(d, x, y, z, c):
            return f'<g transform="translate({x} {y}) scale({z})" fill="{c}">{d}</g>'
        return card(26, 26, 36, 54, -9, body=txt(18, 26, 'Q', 24, INK) + suit(SPADE, 10, 39, 1.25, INK)) + card(58, 34, 36, 54, 9, body=txt(18, 26, 'J', 24, '#c1352f') + su(DIA, 10, 39, 1.25, '#c1352f')) + f'<path d="M46 98H74" stroke="{A}" stroke-width="6" stroke-linecap="round"/>'
    if gid == 'hanaawase':
        # 桜の札と、短冊
        out = f'<g transform="rotate(8 78 58)"><rect x="60" y="26" width="36" height="58" rx="5" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/><rect x="71" y="33" width="14" height="44" rx="1.500" fill="#c1352f" stroke="{INK}" stroke-width="2.800"/></g><g transform="rotate(-8 44 60)"><rect x="24" y="30" width="40" height="62" rx="5" fill="{A}" stroke="{INK}" stroke-width="4.500"/>'
        for x, y, r in ((44, 50, 1), (36, 76, .72), (54, 77, .72)):
            out += ''.join(f'<ellipse cx="{x}" cy="{y - 6.5 * r:.1f}" rx="{4.6 * r:.1f}" ry="{6 * r:.1f}" fill="#ffd3de" transform="rotate({72 * k} {x} {y})"/>' for k in range(5)) + f'<circle cx="{x}" cy="{y}" r="{2.800 * r:.1f}" fill="#f0b429"/>'
        return out + '</g>'
    if gid == 'surakarta':
        # 四すみの輪と、駒
        loops = ''.join(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="5"/>' for d, c in (('M48 40A13 13 0 1 0 40 48', '#c43d33'), ('M72 40A13 13 0 1 1 80 48', '#c43d33'), ('M48 80A13 13 0 1 1 40 72', '#c43d33'), ('M72 80A13 13 0 1 0 80 72', '#c43d33')))
        return loops + f'<path d="M40 40H80V80H40ZM53 40V80M67 40V80M40 53H80M40 67H80" fill="{CARD}" stroke="{INK}" stroke-width="3.500"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="8.500" fill="{c}" stroke="{INK}" stroke-width="3.500"/>' for x, y, c in ((40, 40, INK), (67, 40, INK), (53, 80, CARD), (80, 80, CARD), (67, 60, A)))
    if gid == 'fanorona':
        # 斜めの線の盤と、ならんだ駒
        out = f'<path d="M20 38H100V82H20ZM40 38V82M60 38V82M80 38V82M20 60H100M20 38 40 60 20 82M40 60 60 38 80 60 60 82ZM100 38 80 60 100 82" fill="{CARD}" stroke="{INK}" stroke-width="2.800" stroke-linejoin="round"/>'
        for x, y, c in ((20, 38, INK), (40, 38, INK), (60, 38, INK), (80, 38, INK), (100, 38, INK), (20, 60, INK), (40, 60, CARD), (80, 60, INK), (100, 60, CARD), (20, 82, CARD), (40, 82, CARD), (60, 82, CARD), (80, 82, CARD), (100, 82, CARD)):
            out += f'<circle cx="{x}" cy="{y}" r="7.500" fill="{c}" stroke="{INK}" stroke-width="3"/>'
        return out + f'<path d="M52 60H67M62 54 68 60 62 66" fill="none" stroke="{A}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>'
    if gid == 'asalto':
        # 砦と、攻めのぼる兵
        return (f'<path d="M36 62V32H46V40H55V32H65V40H74V32H84V62Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M53 62V54a7 7 0 0 1 14 0V62Z" fill="{INK}"/><path d="M60 32V16L76 21 60 26" fill="#c1352f" stroke="{INK}" stroke-width="3.500" stroke-linejoin="round"/>'
                + ''.join(f'<path d="M{x - 9} {y + 11}C{x - 9} {y - 1} {x + 9} {y - 1} {x + 9} {y + 11}Z" fill="{CARD}" stroke="{INK}" stroke-width="3.500" stroke-linejoin="round"/><circle cx="{x}" cy="{y - 4}" r="6" fill="{CARD}" stroke="{INK}" stroke-width="3.500"/>' for x, y in ((28, 78), (49, 84), (71, 84), (92, 78))))
    if gid == 'threemorris':
        # 3×3の線と、斜めにそろった3つ
        return (f'<path d="M30 30H90V90H30ZM60 30V90M30 60H90M30 30 90 90M90 30 30 90" fill="{CARD}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/><path d="M30 90 90 30" stroke="#f0b429" stroke-width="9" stroke-linecap="round"/>'
                + ''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="{c}" stroke="{INK}" stroke-width="4"/>' for x, y, c in ((30, 90, A), (60, 60, A), (90, 30, A), (30, 30, CARD), (60, 90, CARD), (90, 60, CARD))))
    if gid == 'ludo':
        # 4色の陣と、駒
        out = f'<rect x="24" y="24" width="72" height="72" rx="6" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/>'
        for x, y, c in ((26, 26, '#3f8f56'), (66, 26, '#e0a91b'), (26, 66, '#c43d33'), (66, 66, '#3a6fb0')):
            out += f'<rect x="{x}" y="{y}" width="28" height="28" rx="4" fill="{c}"/><circle cx="{x + 14}" cy="{y + 14}" r="8" fill="{CARD}"/>'
        out += f'<path d="M54 54 60 60 54 66ZM66 54 60 60 66 66Z" fill="{INK}"/>'
        return out + f'<path d="M66 100C66 88 74 86 76 76A9 9 0 1 1 88 76C90 86 98 88 98 100Z" fill="{A}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
    if gid == 'sevenbridge':
        # 6・7・8 の組
        return (card(17, 38, 30, 46, -14, body=txt(15, 23, '6', 21, '#c1352f') + suit(HEART, 9, 34, 1, '#c1352f')) + card(73, 38, 30, 46, 14, body=txt(15, 23, '8', 21, '#c1352f') + suit(HEART, 9, 34, 1, '#c1352f'))
                + card(42, 26, 36, 56, 0, body=txt(18, 29, '7', 28, '#c1352f') + suit(HEART, 10, 43, 1.250, '#c1352f')) + f'<path d="M32 98C46 90 74 90 88 98" fill="none" stroke="{A}" stroke-width="6" stroke-linecap="round"/>')
    if gid == 'poker':
        # 扇にひらいた5枚
        out = ''
        for k, (r, sp, c) in enumerate((('10', SPADE, INK), ('J', SPADE, INK), ('Q', SPADE, INK), ('K', SPADE, INK), ('A', SPADE, INK))):
            out += f'<g transform="rotate({(k - 2) * 17} 60 112)"><rect x="45" y="28" width="30" height="48" rx="4.500" fill="{CARD}" stroke="{INK}" stroke-width="4"/>' + txt(53 if r != '10' else 54, 43, r, 13, c) + suit(sp, 48.5, 52, .75, c) + '</g>'
        return out
    if gid == 'whist':
        # 4人の札が、まん中で出会う
        return (card(48, 18, 24, 34, 0, body=txt(12, 23, 'K', 18, INK)) + card(80, 44, 24, 34, 90, body=txt(12, 23, '9', 18, '#c1352f')) + card(16, 44, 24, 34, 90, body=txt(12, 23, '4', 18, '#c1352f'))
                + f'<g><rect x="44" y="50" width="32" height="46" rx="4.500" fill="{A}" stroke="{INK}" stroke-width="4.500"/>' + txt(60, 72, 'A', 22, CARD) + suit(SPADE, 53, 83, 1.1, CARD) + '</g>')
    if gid == 'oichokabu':
        # 花札2枚と「9」
        return (f'<g transform="rotate(-9 42 56)"><rect x="24" y="26" width="38" height="58" rx="5" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/><path d="M26 74C34 58 52 58 60 74V82H26Z" fill="{INK}"/><circle cx="43" cy="44" r="10" fill="#f0b429"/></g>'
                + f'<g transform="rotate(9 78 56)"><rect x="58" y="26" width="38" height="58" rx="5" fill="{A}" stroke="{INK}" stroke-width="4.500"/>' + ''.join(f'<ellipse cx="77" cy="45" rx="4.200" ry="10" fill="#fff3d6" transform="rotate({k * 45} 77 52)"/>' for k in range(8)) + '<circle cx="77" cy="52" r="5" fill="#f0b429"/></g>'
                + f'<circle cx="60" cy="88" r="15" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/>' + txt(60, 96, '9', 23, '#c1352f'))
    if gid == 'chinchiro':
        # どんぶりと、3つのさいころ
        def die(x, y, r, P, c=INK, z=2.600):
            return f'<g transform="translate({x} {y}) rotate({r})"><rect x="-12" y="-12" width="24" height="24" rx="5" fill="{CARD}" stroke="{INK}" stroke-width="4"/>' + ''.join(f'<circle cx="{a}" cy="{b}" r="{z}" fill="{c}"/>' for a, b in P) + '</g>'
        return (die(38, 42, -14, ((-5, -5), (5, -5), (-5, 5), (5, 5))) + die(82, 42, 16, ((-5, -5), (5, -5), (0, 0), (-5, 5), (5, 5))) + die(60, 34, 4, ((0, 0),), '#c1352f', 5)
                + f'<path d="M18 56H102C102 80 86 96 74 98H46C34 96 18 80 18 56Z" fill="#f6ecd8" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M24 68C44 76 76 76 96 68" fill="none" stroke="#2f6fb0" stroke-width="5"/><path d="M46 98H74V103H46Z" fill="{A}" stroke="{INK}" stroke-width="3.500" stroke-linejoin="round"/>')
    if gid == 'liarsdice':
        # カップの下からのぞくさいころ
        def die(x, y, r, P):
            return f'<g transform="translate({x} {y}) rotate({r})"><rect x="-12" y="-12" width="24" height="24" rx="5" fill="{CARD}" stroke="{INK}" stroke-width="4"/>' + ''.join(f'<circle cx="{a}" cy="{b}" r="2.600" fill="{INK}"/>' for a, b in P) + '</g>'
        return (die(33, 86, -8, ((-5, -5), (5, -5), (0, 0), (-5, 5), (5, 5))) + die(62, 90, 6, ((-5, -5), (0, 0), (5, 5))) + f'<g transform="rotate(14 64 50)"><path d="M46 24H82L92 74H36Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M42 44H86M39 59H89" stroke="#f0b429" stroke-width="4"/><ellipse cx="64" cy="24" rx="18" ry="5" fill="#8d673f" stroke="{INK}" stroke-width="4"/></g>'
                + f'<circle cx="92" cy="86" r="11" fill="#c1352f" stroke="{INK}" stroke-width="4"/>' + txt(92, 92, '!', 17, CARD))

    if gid == 'nim':
        # 1・3・5の列にならんだ石
        out = ''
        for r, k in enumerate((1, 3, 5)):
            for i in range(k):
                x, y = 60 + (i - (k - 1) / 2) * 17, 34 + r * 24
                last = r == 2 and i > 2
                out += f'<ellipse cx="{x}" cy="{y}" rx="7.500" ry="9" fill="{CARD if last else A}" stroke="{INK}" stroke-width="4"' + (' stroke-dasharray="4 3"' if last else '') + '/>'
        return out
    if gid == 'foxhounds':
        # きつねの顔と、市松の盤
        return (''.join(f'<rect x="{24 + c * 18}" y="{80 + r * 10}" width="18" height="10" fill="{INK if (r + c) % 2 else CARD}"/>' for r in range(2) for c in range(4)) + f'<rect x="24" y="80" width="72" height="20" fill="none" stroke="{INK}" stroke-width="4"/>'
                + f'<path d="M30 22 46 34Q60 29 74 34L90 22 88 52Q80 70 60 82 40 70 32 52Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M34 54Q48 54 60 81 72 54 86 54 78 70 60 81 42 70 34 54Z" fill="{CARD}"/><circle cx="48" cy="50" r="4" fill="{INK}"/><circle cx="72" cy="50" r="4" fill="{INK}"/><ellipse cx="60" cy="77" rx="5.500" ry="4.500" fill="{INK}"/>')
    if gid == 'owari':
        # 2段6つの穴の盤に、種
        out = f'<rect x="16" y="36" width="88" height="48" rx="22" fill="{A}" stroke="{INK}" stroke-width="4.500"/>'
        for r in range(2):
            for c in range(4):
                x, y = 33 + c * 18, 49 + r * 22
                out += f'<circle cx="{x}" cy="{y}" r="7.500" fill="#5b3716"/>' + ''.join(f'<circle cx="{x + dx}" cy="{y + dy}" r="2.600" fill="#f0d9a8"/>' for dx, dy in ((-2.5, -2), (3, 0), (-1, 3.5))[: 1 + (r * 3 + c * 2) % 3])
        return out + f'<path d="M34 28C46 14 74 14 86 26" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/><path d="M90 32 78 28 88 19Z" fill="{INK}"/>'
    if gid == 'dots':
        # 点をつないだ線と、できた箱
        out = f'<rect x="32" y="32" width="28" height="28" fill="{A}"/><rect x="60" y="60" width="28" height="28" fill="#e0a08f"/><path d="M32 32H60V60H32ZM60 60H88V88H60ZM32 60V88" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
        return out + ''.join(f'<circle cx="{32 + c * 28}" cy="{32 + r * 28}" r="6" fill="{INK}"/>' for r in range(3) for c in range(3))
    if gid == 'gunjin':
        # 将棋の形の駒と、旗
        return (f'<path d="M34 100V22" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M36 24C48 16 58 32 72 24V48C58 56 48 40 36 48Z" fill="#c1352f" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
                + f'<path d="M68 46 86 54 92 98H44L50 54Z" fill="#e8c98d" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/>' + txt(68, 86, '大', 25, INK))
    if gid == 'ohhell':
        # 札と、ぴったりの的
        return (card(24, 34, 32, 48, -12, body=txt(16, 25, 'A', 22, INK) + suit(SPADE, 9, 37, 1.1, INK))
                + f'<circle cx="74" cy="66" r="25" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/><circle cx="74" cy="66" r="15" fill="{A}"/><circle cx="74" cy="66" r="6" fill="{CARD}"/><path d="M74 66 98 34" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
    if gid == 'durak':
        # おばかさんの帽子と、2枚の札
        return (card(24, 60, 26, 36, -14, body=txt(13, 25, '6', 20, '#c1352f')) + card(70, 60, 26, 36, 14, body=txt(13, 25, '9', 20, INK))
                + f'<path d="M34 66C30 40 18 34 22 26 34 26 46 34 52 48 54 32 58 24 62 18 68 26 70 34 70 48 78 34 88 28 98 30 98 38 88 44 86 66Z" fill="{A}" stroke="{INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M52 48 50 66H70L70 48 61 58Z" fill="#f0b429"/><path d="M34 66H86V74H34Z" fill="{CARD}" stroke="{INK}" stroke-width="4"/><circle cx="21" cy="27" r="5" fill="#f0b429" stroke="{INK}" stroke-width="3"/><circle cx="62" cy="18" r="5" fill="#f0b429" stroke="{INK}" stroke-width="3"/><circle cx="99" cy="30" r="5" fill="#f0b429" stroke="{INK}" stroke-width="3"/>')
    if gid == 'sixtysix':
        # キングとクイーンの組に「66」
        return (card(26, 24, 32, 48, -8, body=txt(16, 26, 'K', 22, '#c1352f') + suit(HEART, 9, 38, 1.1, '#c1352f')) + card(62, 24, 32, 48, 8, body=txt(16, 26, 'Q', 22, '#c1352f') + suit(HEART, 9, 38, 1.1, '#c1352f'))
                + f'<rect x="34" y="68" width="52" height="30" rx="9" fill="{A}" stroke="{INK}" stroke-width="4.500"/>' + txt(60, 92, '66', 25, CARD))
    if gid == 'roppyakken':
        # 柳と傘（鬼札）と「600」
        return (f'<rect x="36" y="18" width="48" height="66" rx="6" fill="{CARD}" stroke="{INK}" stroke-width="4.500"/><path d="M44 21C42 36 46 44 43 56M53 21C52 32 55 38 53 46M76 21C78 34 74 42 77 54" fill="none" stroke="#3f8f56" stroke-width="4" stroke-linecap="round"/>'
                + f'<path d="M46 56C48 42 74 42 76 56Z" fill="{A}" stroke="{INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M61 56V72" stroke="{INK}" stroke-width="3.500"/><rect x="32" y="74" width="56" height="25" rx="8" fill="#c1352f" stroke="{INK}" stroke-width="4.500"/>' + txt(60, 94, '600', 20, CARD))

    raise SystemExit('知らないゲーム: ' + gid)


def build(gid):
    bg, accent = THEME[gid]
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">\n'
        f'  <defs><clipPath id="c-{gid}"><circle cx="60" cy="60" r="49.8"/></clipPath></defs>\n'
        f'  <circle cx="62" cy="63" r="52" fill="{INK}" opacity="0.26"/>\n'
        f'  <circle cx="60" cy="60" r="52" fill="{bg}" stroke="{INK}" stroke-width="4.5"/>\n'
        f'  {draw(gid, accent)}\n'
        '</svg>\n')


if __name__ == '__main__':
    # 既定は hub/public/icons/。書き出したあとは `npm run icons:build` を
    # 流して src/gameIcons.ts に焼き直すこと（画面に出るのは焼いたほうなので、
    # ここだけ直しても表示は変わらない）
    out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else \
        pathlib.Path(__file__).resolve().parent.parent / 'public' / 'icons'
    for gid in THEME:
        (out / f'{gid}.svg').write_text(build(gid), encoding='utf-8')
    print(f'{len(THEME)}枚 書き出し: {out}')
