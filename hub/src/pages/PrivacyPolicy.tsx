import { useCanonical } from '../useCanonical'
import SiteFooter from '../components/SiteFooter'

const LAST_UPDATED = '2027年1月2日'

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

export default function PrivacyPolicy() {
  useCanonical('/privacy-policy')
  return (
    <div className="min-h-screen" style={{ background: '#eaddc1', color: '#5c4733' }}>
      <PageHeader title="プライバシーポリシー" />

      <main className="px-5 pt-8 pb-16 max-w-2xl mx-auto">
        <p className="font-sans-jp text-[11px] mb-8" style={{ color: '#5c4733' }}>
          最終更新日：{LAST_UPDATED}
        </p>

        <Section title="1. はじめに">
          <p>
            ボドゲ広場（以下「当サイト」）は、ユーザーのプライバシーを尊重し、個人情報の保護に努めます。
            本プライバシーポリシーは、当サイトが収集する情報、その利用方法、およびユーザーの権利について説明します。
            当サイトをご利用になることで、本ポリシーに同意したものとみなします。
          </p>
        </Section>

        <Section title="2. 収集する情報">
          <p className="mb-3">当サイトは以下の情報を収集することがあります。</p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li>アクセスログ（IPアドレス、ブラウザの種類、参照元URL、アクセス日時）</li>
            <li>Cookieおよびこれに類する技術を通じて収集される利用状況データ</li>
            <li>お問い合わせフォームに入力された情報（氏名、メールアドレス、メッセージ）</li>
            <li>オンラインゲームプレイ時のゲームセッション情報（プレイヤー名、ゲーム進行データ）</li>
          </ul>
          <p className="mt-3">
            オンライン対戦の部屋の情報（プレイヤー名、ゲーム進行データ）は、1日以上たったものから順に削除します。
            競馬ゲームのプレイヤー名と所持金は、続きから遊べるように保存しています。
          </p>
        </Section>

        <Section title="3. 情報の利用目的">
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li>サービスの提供・維持・改善</li>
            <li>お問い合わせへの対応</li>
            <li>不正利用の検知・防止</li>
            <li>利用状況の分析によるコンテンツの最適化</li>
            <li>広告配信の最適化（詳細は下記「広告について」を参照）</li>
          </ul>
        </Section>

        <Section title="4. Cookieについて">
          <p className="mb-3">
            当サイトはCookieを使用します。Cookieとは、ウェブサイトがブラウザに保存する小さなテキストファイルで、
            サービス品質の向上や広告配信の最適化に役立てています。
          </p>
          <p>
            ほとんどのブラウザはデフォルトでCookieを受け入れますが、ブラウザの設定からCookieを無効にすることができます。
            ただし、Cookieを無効にした場合、当サイトの一部機能が正常に動作しないことがあります。
          </p>
          <p>
            遊んだ回数・勝った回数・称号・ゲームの設定は、お使いのブラウザの中にだけ保存します。当サイトには送られません。一部のゲームを別タブで遊んだときは、勝ち負けを、記録に足すまでのあいだだけCookieに入れます。回数や称号は、「あなたの記録」のページで消せます。
          </p>
        </Section>

        <Section title="5. 広告について">
          <p className="mb-3">
            当サイトでは、Google Inc.（以下「Google」）が提供するGoogle AdSense広告サービスを利用しています。
            Google AdSenseは、ユーザーの興味や過去の訪問に基づいたパーソナライズ広告を表示するために
            Cookieを使用することがあります。
          </p>
          <p className="mb-3">
            Google AdSenseにおけるCookieの利用に関しては、
            <ExternalLink href="https://policies.google.com/technologies/ads">
              Googleのポリシーと規約
            </ExternalLink>
            をご確認ください。
          </p>
          <p>
            パーソナライズ広告を無効にしたい場合は、
            <ExternalLink href="https://www.google.com/settings/ads">
              Google広告設定ページ
            </ExternalLink>
            から設定を変更できます。また、
            <ExternalLink href="https://optout.aboutads.info/">
              aboutads.info
            </ExternalLink>
            にアクセスすることで、第三者広告事業者のCookie利用をオプトアウトすることもできます。
          </p>
        </Section>

        <Section title="6. アクセス解析ツールについて">
          <p>
            当サイトでは、サービス改善のためにGoogle Analyticsなどのアクセス解析ツールを使用することがあります。
            これらのツールはCookieを使用してデータを収集しますが、個人を特定する情報は含まれません。
            収集されたデータはGoogleのプライバシーポリシーに従って管理されます。
          </p>
        </Section>

        <Section title="7. 第三者への情報提供">
          <p className="mb-3">当サイトは、以下の場合を除き、収集した情報を第三者に提供しません。</p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li>ユーザーの同意がある場合</li>
            <li>法令に基づき開示が必要な場合</li>
            <li>人の生命・身体・財産の保護のために必要な場合</li>
          </ul>
        </Section>

        <Section title="8. 外部リンクについて">
          <p>
            当サイトには外部サイトへのリンクが含まれる場合があります。
            リンク先のウェブサイトにおける個人情報の取り扱いについては、各サイトのプライバシーポリシーをご参照ください。
            当サイトは外部サイトの内容・プライバシー慣行について責任を負いません。
          </p>
        </Section>

        <Section title="9. 未成年者の利用">
          <p>
            当サイトは全年齢を対象としています。13歳未満のお子様が当サイトを利用する場合は、
            保護者の同意のもとでご利用ください。
            13歳未満の子供から故意に個人情報を収集することはありません。
          </p>
        </Section>

        <Section title="10. プライバシーポリシーの変更">
          <p>
            当サイトは、法令の変更やサービスの改善に伴い、本プライバシーポリシーを予告なく変更する場合があります。
            変更後のポリシーは当ページに掲載し、掲載時点から効力を生じます。
            定期的に本ページをご確認いただくことをお勧めします。
          </p>
        </Section>

        <Section title="11. お問い合わせ" last>
          <p>
            本プライバシーポリシーに関するご質問・ご意見は、
            <a
              href="/contact"
              onClick={e => { e.preventDefault(); window.location.assign('/contact') }}
              className="underline hover:opacity-80 transition-opacity"
              style={{ color: '#5c4733' }}
            >
              お問い合わせページ
            </a>
            よりご連絡ください。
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

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline hover:opacity-80 transition-opacity"
      style={{ color: '#5c4733' }}
    >
      {children}
    </a>
  )
}
