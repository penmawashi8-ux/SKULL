import { RESEARCH_DONE, RESEARCH_TOTAL } from '../research'
import { useCanonical } from '../useCanonical'
import SiteFooter from '../components/SiteFooter'
import { games } from '../games'

const LAST_UPDATED = '2026年12月20日'

// 提供ゲーム一覧。ゲームを足したらここにも1行足すこと。
// 以前、ここが14本のまま止まっていて、実際の本数と食い違っていた。
// 同じことが起きないよう、本数は games.ts から数え、
// 取りこぼしがあればビルド時に scripts/check-about.mjs が止める。
const GAME_GROUPS: { heading: string; items: [string, string][] }[] = [
  {
    heading: 'オリジナルゲーム',
    items: [
      ['bomb', 'BOMB（ブラフ・心理戦パーティゲーム／1〜6人・CPU対戦・オンライン対戦）'],
      ['coup', '謀略（ブラフ・推理ゲーム／1〜6人・CPU対戦・オンライン対戦）'],
      ['poko-light', 'ポコっとライト（1人用パズル／3×3〜6×6）'],
    ],
  },
  {
    heading: '定番トランプゲーム',
    items: [
      ['daifugo', '大富豪（ローカルルール44種＋自作ルール機能／1〜6人）'],
      ['babanuki', 'ババ抜き（オリジナルルール「にせジョーカー」／1〜6人）'],
      ['sevens', '7並べ（パス3回制・A-K連結・ジョーカー／1〜6人）'],
      ['shinkei', '神経衰弱（オリジナルルール「泥棒セブン」／1〜2人）'],
      ['pig-tail', 'ぶたのしっぽ（1〜6人・CPU対戦・オンライン対戦）'],
      ['page-one', 'ページワン（1〜6人・CPU対戦・オンライン対戦）'],
      ['koikoi', '花札 こいこい（オリジナルルール「のぞき札」／1〜2人）'],
    ],
  },
  {
    heading: '定番ボードゲーム',
    items: [
      ['reversi', 'リバーシ（オリジナルルール「おかわりマス」／1〜2人）'],
      ['mancala', 'マンカラ（オリジナルルール「おかわり穴」／1〜2人）'],
      ['morris', 'ナインメンズモリス（オリジナルルール「まもりの点」／1〜2人）'],
      ['backgammon', 'バックギャモン（1〜2人）'],
      ['kabe', 'かべで通せんぼ（1〜2人）'],
      ['kaisen', '海戦ゲーム（1〜2人）'],
      ['shimabiraki', 'しまびらき（当サイトのオリジナルゲーム／1〜4人）'],
      ['machinami', 'まちなみタイル（当サイトのオリジナルゲーム／1〜4人）'],
      ['chaturanga', 'チャトランガ（1〜2人）'],
      ['brazilian', 'ブラジル式チェッカー（1〜2人）'],
      ['tablut', 'タブルート（1〜2人）'],
      ['chinesecheckers', 'チャイニーズチェッカー（1〜2人）'],
      ['dominoes', 'ドミノ（1〜4人）'],
      ['minibridge', 'ミニブリッジ（1〜4人）'],
      ['twotenjack', 'ツーテンジャック（1〜4人）'],
      ['goninkan', 'ゴニンカン（1〜5人）'],
      ['casino', 'カシノ（1〜2人）'],
      ['crazyeights', 'クレイジーエイト（1〜2人）'],
      ['ur', 'ウルのゲーム（1〜2人）'],
      ['baghchal', 'バグチャル（1〜2人）'],
      ['musashi', '十六むさし（1〜2人）'],
      ['janggi', 'チャンギ（1〜2人）'],
      ['makruk', 'マークルック（1〜2人）'],
      ['daut', 'ダウト（1〜6人）'],
      ['fiftyone', '51（1〜4人）'],
      ['pinochle', 'ピノクル（1〜2人）'],
      ['hanaawase', '花合わせ（1〜3人）'],
      ['liarsdice', 'ライアーズダイス（1〜6人）'],
      ['surakarta', 'スラカルタ（1〜2人）'],
      ['fanorona', 'ファノロナ（1〜2人）'],
      ['asalto', 'アサルト（1〜2人）'],
      ['threemorris', 'スリーメンズモリス（1〜2人）'],
      ['ludo', 'ルドー（1〜4人）'],
      ['sevenbridge', 'セブンブリッジ（1〜4人）'],
      ['poker', 'ドローポーカー（1〜4人）'],
      ['whist', 'ホイスト（1〜4人）'],
      ['oichokabu', 'おいちょかぶ（1〜4人）'],
      ['chinchiro', 'チンチロリン（1〜4人）'],
      ['nim', '石取りゲーム（1〜2人）'],
      ['foxhounds', 'キツネと猟犬（1〜2人）'],
      ['owari', 'オワリ（1〜2人）'],
      ['dots', '点と箱（1〜2人）'],
      ['gunjin', '軍人将棋（1〜2人）'],
      ['ohhell', 'オー・ヘル（1〜4人）'],
      ['durak', 'ドゥラーク（1〜4人）'],
      ['sixtysix', 'シックスティシックス（1〜2人）'],
      ['roppyakken', '六百間（1〜2人）'],
      ['xiangqi', '中国象棋（1〜2人）'],
      ['jungle', '闘獣棋（1〜2人）'],
      ['renju', '連珠（1〜2人）'],
      ['konane', 'コナネ（1〜2人）'],
      ['pachisi', 'パチーシ（1〜4人）'],
      ['napoleon', 'ナポレオン（1〜5人）'],
      ['euchre', 'ユーカー（1〜4人）'],
      ['cribbage', 'クリベッジ（1〜2人）'],
      ['gofish', 'ゴーフィッシュ（1〜4人）'],
      ['dobon', 'ドボン（1〜4人）'],
      ['chess', 'チェス（1〜2人）'],
      ['shogi', '将棋（1〜2人）'],
      ['checkers', 'チェッカー（1〜2人）'],
      ['go9', '9路囲碁（陣地は自動計算／1〜2人）'],
      ['hasami', 'はさみ将棋（1〜2人）'],
      ['tenohira', 'てのひら将棋（3×4の当サイトのオリジナル／1〜2人）'],
      ['hearts', 'ハーツ（1〜4人）'],
      ['spades', 'スペード（1〜4人）'],
      ['ginrummy', 'ジンラミー（1〜2人）'],
      ['speed', 'スピード（1〜2人）'],
      ['minishogi', 'ミニ将棋（5五将棋。オリジナルルール「シャッフル配置」／1〜2人）'],
      ['obake', 'おばけ合戦（オリジナルルール「のぞき見」／1〜2人）'],
      ['blokus', 'かどつなぎ（オリジナルルール「つけたし」／1〜2人）'],
      ['hex', 'ヘックス（オリジナルルール「かべ」／1〜2人）'],
      ['connect4', '四目並べ（オリジナルルール「いわ」／1〜2人）'],
      ['gomoku', '五目並べ（オリジナルルール「クラッシュマス」／1〜2人）'],
      ['marubatsu', 'まるばつ（オリジナルルール「消えるまるばつ」／1〜2人）'],
      ['sugoroku', 'すごろく（オリジナルルール「ドッスン」／1〜4人）'],
    ],
  },
  {
    heading: 'ひとりで遊ぶゲーム',
    items: [
      ['solitaire', 'ソリティア（クロンダイク／引く枚数を1枚・3枚から選択）'],
      ['spider', 'スパイダーソリティア（1〜4スートの3段階）'],
      ['freecell', 'フリーセル（配られた札がすべて見えている積み替えパズル）'],
      ['tripeaks', 'トライピークス（山札の数字と1違いの札を取っていく）'],
      ['pyramid', 'ピラミッド（2枚で13を作って崩す）'],
      ['blackjack', 'ブラックジャック（コンピュータと21を競う／持ち点制・金銭のやりとりなし）'],
      ['yacht', 'ヤッツィー（サイコロ5個の役作り）'],
      ['sudoku', 'ナンプレ（やさしい〜鬼の4段階／答えが1つだけの問題を生成）'],
      ['picross', 'お絵かきロジック（数字から絵を復元するパズル）'],
      ['neko', 'ねこさがし（タテ・ヨコ・区画にねこを1ぴきずつ／5×5〜9×9）'],
      ['mine', 'マインスイーパ（9×9〜14×18の3段階）'],
      ['hitblow', 'ヒットアンドブロー（数字当て／3〜5桁）'],
      ['15puzzle', '15パズル（3×3〜5×5のスライドパズル）'],
      ['2048', '2048（同じ数字を合わせて2048を目指す）'],
    ],
  },
  {
    heading: 'その他',
    items: [
      ['keiba', 'バーチャル競馬（予想・観戦ゲーム／金銭のやりとりなし）'],
    ],
  },
]

const AVAILABLE_COUNT = games.filter(g => g.status === 'available').length
const CONTACT_EMAIL = 'boardgamecat@yahoo.co.jp'

// 運営者のハンドルネーム。ブログ記事の著者欄・構造化データとも一致させること。
export const AUTHOR_NAME = 'ねこまる'

// 本人確認用の公開プロフィール（X / GitHub / note など、運営者本人のアカウント）。
// E-E-A-T の Authoritativeness / Trustworthiness は「名乗った人物が実在すると
// 読者が確認できること」で評価されるため、実際に運用しているアカウントのURLを
// 入れると運営者情報にリンクが表示される。存在しないURLを入れてはいけない。
export const AUTHOR_PROFILE_URL = ''

function PageHeader({ title }: { title: string }) {
  return (
    <header
      className="sticky top-0 z-20 flex items-center px-4 py-3 gap-3"
      style={{
        background: 'rgba(233, 220, 192, 0.95)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '2px solid rgba(74, 53, 36, 0.15)',
      }}
    >
      <a
        href="/"
        onClick={e => { e.preventDefault(); window.location.assign('/') }}
        className="w-9 h-9 flex items-center justify-center rounded-2xl text-[#5c4733] hover:text-[#4a3524] transition-colors text-sm font-bold"
        style={{ background: 'rgba(74, 53, 36, 0.15)' }}
        aria-label="ホームに戻る"
      >
        ←
      </a>
      <div>
        <p className="font-cinzel text-[8px] font-bold tracking-[0.25em] uppercase" style={{ color: '#5c4733' }}>
          ボドゲ広場
        </p>
        <h1 className="font-serif-jp font-bold text-[13px] text-[#4a3524]">{title}</h1>
      </div>
    </header>
  )
}

export default function About() {
  useCanonical('/about')
  return (
    <div className="min-h-screen" style={{ background: '#eaddc1', color: '#5c4733' }}>
      <PageHeader title="企業情報・運営者情報" />

      <main className="px-5 pt-8 pb-16 max-w-2xl mx-auto">
        <p className="font-sans-jp text-[11px] mb-8" style={{ color: '#5c4733' }}>
          最終更新日：{LAST_UPDATED}
        </p>

        <Section title="サイト概要">
          <table className="w-full text-[13px]" style={{ borderCollapse: 'collapse' }}>
            <tbody>
              {[
                ['サイト名', 'ボドゲ広場'],
                ['サイトURL', 'https://boardgamecat.com'],
                ['サービス内容', 'ブラウザで無料で遊べるオンラインボードゲームの提供'],
                ['開設年', '2026年'],
                ['対応環境', 'PC・スマートフォン・タブレット（モダンブラウザ対応）'],
                ['利用料金', '無料（一部広告を表示）'],
              ].map(([label, value]) => (
                <tr key={label} style={{ borderBottom: '1px solid rgba(74, 53, 36, 0.13)' }}>
                  <td
                    className="font-sans-jp py-3 pr-4 text-[12px] font-bold whitespace-nowrap align-top"
                    style={{ color: '#5c4733', width: '120px' }}
                  >
                    {label}
                  </td>
                  <td className="font-sans-jp py-3" style={{ color: '#5c4733' }}>
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="運営者情報">
          <table className="w-full text-[13px]" style={{ borderCollapse: 'collapse' }}>
            <tbody>
              {[
                ['運営形態', '個人運営'],
                ['運営者', `${AUTHOR_NAME}（ハンドルネーム）`],
                ...(AUTHOR_PROFILE_URL ? [['プロフィール', AUTHOR_PROFILE_URL]] : []),
                ['連絡先', CONTACT_EMAIL],
                ['所在地', '日本'],
                ['ボードゲーム歴', '10年以上'],
                ['開発経験', 'Webゲーム・スマホアプリの個人開発'],
              ].map(([label, value]) => (
                <tr key={label} style={{ borderBottom: '1px solid rgba(74, 53, 36, 0.13)' }}>
                  <td
                    className="font-sans-jp py-3 pr-4 text-[12px] font-bold whitespace-nowrap align-top"
                    style={{ color: '#5c4733', width: '120px' }}
                  >
                    {label}
                  </td>
                  <td className="font-sans-jp py-3" style={{ color: '#5c4733' }}>
                    {label === '連絡先' ? (
                      <a href={`mailto:${value}`} className="underline" style={{ color: '#5c4733' }}>
                        {value}
                      </a>
                    ) : label === 'プロフィール' ? (
                      <a href={value} target="_blank" rel="me noopener noreferrer" className="underline" style={{ color: '#5c4733' }}>
                        {value}
                      </a>
                    ) : value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="ボドゲ広場を作った理由">
          <p>
            もともとボードゲームが好きで、友達と集まるたびに「スカル」「クー」「ぶたのしっぽ」などを遊んでいました。でも、オンラインで気軽に遊べるものが少なく、インストール不要でURLを送るだけで始められるゲームが欲しいと思ったのがきっかけです。
          </p>
          <p>
            最初に作ったのがBOMBで、SKULLにインスパイアされたブラフゲームです。「これをブラウザで友達と遊べたら楽しいな」という気持ちだけで作りました。反響があったので、ぶたのしっぽ・ページワン・謀略と少しずつ増やしていきました。
          </p>
          <p>
            その後、大富豪・ババ抜き・7並べ・神経衰弱・リバーシ・五目並べ・まるばつ・すごろくといった定番ゲームも自分で実装しました。定番ゲームは「知っているはずなのに、細かいルールが人によって違う」ことが多く、遊ぶ前に揉めがちです。そこでボドゲ広場では、ローカルルールを一つひとつオン・オフで選べるようにしています。大富豪の44種のローカルルールや、7並べのパス回数・A-K連結などがその例です。
          </p>
          <p>
            複雑なルール説明なしに、URLを送るだけで5分後には遊べる——そんなシンプルさを一番大切にしています。
          </p>
        </Section>

        <Section title="ゲームを計算で研究する">
          <p>
            遊べるゲームについて、先手と後手はどちらが強いのか、最善の1手はどれか、そもそも解ける問題なのかをプログラムで調べています。いま{RESEARCH_TOTAL}本のうち{RESEARCH_DONE}本で結果が出ています。
          </p>
          <p>
            記事に書く数字は計算で出したものにかぎり、本来の大きさでは解けなかったゲームは「解けていない」と書きます。ゲームごとの進みぐあいは
            <a href="/research" className="underline mx-1" style={{ color: '#5c4733' }}>研究室</a>
            にまとめています。
          </p>
        </Section>

        <Section title="コンテンツの制作方針">
          <p>
            当サイトのゲームはすべて運営者本人が設計・実装しています。ブログのルール解説・攻略記事も、実際にゲームを実装しながら各ルールの挙動を検証した内容にもとづいて、運営者が執筆しています。
          </p>
          <p>
            大富豪や7並べのように地域差の大きいゲームについては、「これが正式ルール」と断定せず、<strong>どのルールが一般的で、どこに地域差があるのか</strong>を明示する方針で書いています。遊ぶ前に決めておくべき項目を記事内で示しているのも同じ理由です。
          </p>
          <p>
            誤りのご指摘や、お住まいの地域のローカルルールの情報は、お問い合わせからお寄せください。内容を確認のうえ記事に反映します。
          </p>
        </Section>

        <Section title="提供ゲーム一覧">
          <p className="mb-3">
            {AVAILABLE_COUNT}タイトルを公開しています。すべて運営者本人が設計・実装したもので、他サイトのゲームを転載・埋め込みしたものではありません。
          </p>
          {GAME_GROUPS.map(group => (
            <div key={group.heading} className="mb-4">
              <p className="font-bold text-[12px] mb-1" style={{ color: '#5c4733' }}>
                {group.heading}
              </p>
              <ul className="list-disc list-inside space-y-1 pl-2">
                {group.items.map(([id, text]) => <li key={id}>{text}</li>)}
              </ul>
            </div>
          ))}
          <p className="mt-3">
            すべてのゲームはブラウザで動作し、登録・インストール不要で無料でお楽しみいただけます。各ゲームのルール・遊び方・攻略は
            <a
              href="/blog/"
              className="underline mx-1"
              style={{ color: '#5c4733' }}
            >
              ブログ
            </a>
            で解説しています。
          </p>
        </Section>

        <Section title="広告について">
          <p>
            当サイトでは、Google AdSense（Google Inc.）による広告を掲載しています。
            広告の配信にはCookieが使用される場合があります。詳細は
            <a
              href="/privacy-policy"
              onClick={e => { e.preventDefault(); window.location.assign('/privacy-policy') }}
              className="underline hover:opacity-80 transition-opacity"
              style={{ color: '#5c4733' }}
            >
              プライバシーポリシー
            </a>
            をご確認ください。
          </p>
        </Section>

        <Section title="お問い合わせ" last>
          <p>
            サービスに関するご質問・ご意見・不具合報告は、
            <a
              href="/contact"
              onClick={e => { e.preventDefault(); window.location.assign('/contact') }}
              className="underline hover:opacity-80 transition-opacity"
              style={{ color: '#5c4733' }}
            >
              お問い合わせページ
            </a>
            または
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline ml-1" style={{ color: '#5c4733' }}>
              {CONTACT_EMAIL}
            </a>
            までお気軽にご連絡ください。
          </p>
        </Section>
      </main>

      <SiteFooter />
    </div>
  )
}

function Section({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <section className={last ? 'mb-0' : 'mb-8'}>
      <h2
        className="font-serif-jp font-bold text-[15px] mb-3 pb-2"
        style={{ color: '#5c4733', borderBottom: '1px solid rgba(202, 158, 53, 0.2)' }}
      >
        {title}
      </h2>
      <div className="font-sans-jp text-[13px] leading-relaxed space-y-2" style={{ color: '#5c4733' }}>
        {children}
      </div>
    </section>
  )
}
