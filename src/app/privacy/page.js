import LegalPage, { V, Email, H2, H3, P, UL, A } from '@/components/legal/LegalPage';
import CookieSettingsButton from '@/components/legal/CookieSettingsButton';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Privacy Policy',
  description:
    'How FindFinancePros collects, uses, shares and protects personal information, and how to access, correct or delete yours.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      crumb="Privacy Policy"
      intro="What we collect, why we collect it, who we share it with, and the choices you have."
    >
      <H2 id="who-we-are">1. Who we are</H2>
      <P>
        FindFinancePros (&ldquo;we&rdquo;, &ldquo;us&rdquo;) runs the directory at www.findfinancepros.com, which lists
        accounting, tax, bookkeeping, advisory and other finance firms in the United States and Canada and helps
        businesses find and contact them. FindFinancePros is operated by <V k="legalEntity" />, <V k="mailingAddress" />.
      </P>
      <P>
        The person responsible for protecting personal information at FindFinancePros is <V k="privacyOfficer" />. You
        can reach them at <Email k="privacyEmail" />.
      </P>

      <H2 id="scope">2. What this policy covers</H2>
      <P>
        This policy covers personal information we handle through our website, the forms on it, and the emails we send
        and receive about it. It also covers information about professionals that appears in our listings. It does not
        cover the websites or practices of the firms listed in the directory. When you contact or hire a firm, that firm
        handles your information under its own privacy policy.
      </P>

      <H2 id="what-we-collect">3. Information we collect</H2>

      <H3>Information you give us</H3>
      <UL>
        <li>
          <strong>Get Matched requests:</strong> your name, email address, phone number, company, city, the services you
          need, your message, and the firm page you came from, if any.
        </li>
        <li>
          <strong>Requests to contact a firm</strong> (the Request Introduction form on a firm&rsquo;s page): your name,
          email address, phone number, your message and the firm you chose.
        </li>
        <li>
          <strong>List Your Firm submissions:</strong> the firm&rsquo;s name, website, location, description, services
          and industries, and the name, title, email address, phone number and LinkedIn profile of the contact person.
        </li>
        <li>
          <strong>Firm accounts:</strong> if you claim a listing, your email address, your name and role at the firm,
          anything you tell us to support the claim, the changes you make to the listing, any logo you upload, and a
          record of when you signed in. We email you a one-time code to sign in, so we do not store a password.
        </li>
        <li>
          <strong>Newsletter sign-ups:</strong> if you subscribe to our newsletter, your email address and the date
          you subscribed. The sign-up form is run by beehiiv, which keeps the subscriber list and sends the emails for
          us. You can unsubscribe from any issue.
        </li>
        <li>
          <strong>Emails you send us</strong>, including requests to correct or remove a listing.
        </li>
      </UL>
      <P>Phone number, company and some other fields are optional. Please do not send us sensitive personal information, such as financial account numbers, government identification numbers or health information, through our forms.</P>

      <H3>Information about listed firms and professionals</H3>
      <P>
        Our listings are built from information that firms publish about themselves, such as their own websites and
        public business profiles, and from information firms send us. A listing may include the firm&rsquo;s name,
        address, website, business email and phone number, services, and the names, titles and professional credentials
        of its principals or team members as the firm presents them. We use this business contact information to help
        people find and contact the firm. Anyone named in a listing can ask us to correct or remove their information
        (see <A href="/corrections">Corrections and removals</A>).
      </P>

      <H3>Information collected automatically</H3>
      <UL>
        <li>
          <strong>Listing views:</strong> we count how many times each firm&rsquo;s page is opened, as a daily total. The
          count holds no information about who opened it.
        </li>
        <li>
          <strong>Analytics:</strong> if you accept analytics cookies, we use Google Analytics to learn how the site is
          used. It records pages you view, searches you run on the site, clicks on firm websites and contact links, when
          you start or submit a form (not what you type in it), the names of firms whose pages you view, and general
          information about your device, browser and approximate location. If you decline, Google Analytics does not
          set cookies on your device and does not link your visits together, though Google may still receive limited
          signals without identifiers so that we can see overall traffic.
        </li>
        <li>
          <strong>Server logs:</strong> our hosting provider records technical details of each request, such as IP
          address, browser type, the page requested and the time, to deliver the site and protect it from abuse.
        </li>
        <li>
          <strong>Web fonts:</strong> our pages load fonts from Google Fonts, so your browser sends your IP address and
          browser details to Google when a page loads.
        </li>
      </UL>

      <H2 id="how-we-use">4. How we use information</H2>
      <UL>
        <li>To respond to your request and match you with finance professionals who may fit your needs.</li>
        <li>To pass your request to the firm you asked to contact, or to firms we match you with.</li>
        <li>To send you a confirmation of your request and follow up about it.</li>
        <li>To review, publish, update, correct and remove listings.</li>
        <li>To let firms claim and manage their listings, and to check that the person managing a listing is authorized to.</li>
        <li>To run, secure and improve the site, including fighting spam and fraud.</li>
        <li>To meet legal obligations and to enforce our <A href="/terms">Terms of Use</A>.</li>
      </UL>
      <P>
        We collect only what we need for these purposes. We do not use your information for any other purpose without
        your consent, unless the law allows or requires it. We do not send marketing emails to people who contact us
        through our forms unless they have agreed to receive them.
      </P>

      <H2 id="sharing">5. When we share information</H2>
      <UL>
        <li>
          <strong>With firms.</strong> When you use a firm&rsquo;s Request Introduction form, we send your name, contact
          details and message to that firm. When you submit a Get Matched request, we may share your request with firms
          we think can help. A firm that has claimed its listing can also see the requests sent to it in its dashboard.
          Once a firm has your information, its own privacy practices apply.
        </li>
        <li>
          <strong>With service providers</strong> who work for us under contract and may use the information only to
          provide their services: Vercel (website hosting), Supabase (database), Resend (email delivery), beehiiv (newsletter sign-ups and delivery) and Google
          (analytics and web fonts).
        </li>
        <li>
          <strong>For legal reasons</strong>, when we believe the law requires it, or to protect the rights, safety or
          property of our users, the public or FindFinancePros.
        </li>
        <li>
          <strong>In a business transfer</strong>, such as a sale or merger of the business that runs FindFinancePros,
          where the information would remain protected under this policy.
        </li>
      </UL>
      <P>
        We do not sell personal information, and we do not share it for cross-context behavioral advertising. We have
        not done so in the past 12 months.
      </P>

      <H2 id="storage">6. Where your information is stored</H2>
      <P>
        Our service providers store and process information in the United States, and some may process it in other
        countries. Information stored outside your province, state or country is subject to the laws of that place and
        may be accessible to its courts and authorities. We rely on contracts with our providers to protect
        information they handle for us.
      </P>

      <H2 id="cookies">7. Cookies and similar technologies</H2>
      <P>We use two kinds:</P>
      <UL>
        <li>
          <strong>Necessary:</strong> we store your cookie choice in your browser&rsquo;s local storage (under the name{' '}
          <code>{'ffp-cookie-consent'}</code>) so we don&rsquo;t ask again on every page. This is not shared with anyone.
          If you sign in to manage a firm listing, we also keep your sign-in session in local storage (under the name{' '}
          <code>{'ffp-firm-auth'}</code>) until you sign out.
        </li>
        <li>
          <strong>Analytics (optional):</strong> Google Analytics cookies (<code>_ga</code> and <code>_ga_*</code>), which
          can last up to two years. We set them only after you click Accept.
        </li>
      </UL>
      <P>
        We do not use advertising cookies. If your browser sends a Global Privacy Control signal, we treat it as a
        decline of analytics cookies. You can change your choice at any time: <CookieSettingsButton />. You can also
        delete cookies in your browser settings.
      </P>

      <H2 id="retention">8. How long we keep information</H2>
      <UL>
        <li>Get Matched requests and requests to contact a firm: up to {LEGAL.leadRetention}.</li>
        <li>
          List Your Firm submissions: for as long as the listing is live, or up to {LEGAL.submissionRetention}.
        </li>
        <li>Listing information: for as long as the listing is live, then removed or anonymized.</li>
        <li>
          Firm accounts: while you manage the listing. We keep the record of claims and listing changes for up to{' '}
          {LEGAL.accountRecordRetention} after that, to settle questions about who changed what.
        </li>
        <li>Google Analytics data: no longer than 14 months.</li>
        <li>Server logs: for the short period set by our hosting provider.</li>
      </UL>
      <P>We may keep information longer when the law requires it or to resolve a dispute.</P>

      <H2 id="security">9. How we protect information</H2>
      <P>
        We use safeguards suited to the sensitivity of the information, including encrypted connections, access
        controls that limit our database to authorized people, and providers with recognized security programs. No
        system is perfectly secure. If a privacy incident creates a real risk of significant harm, we will notify you
        and the authorities as the law requires.
      </P>

      <H2 id="your-rights">10. Your rights and choices</H2>
      <P>
        Wherever you live, you can ask us to tell you what personal information we hold about you, give you a copy,
        correct it, or delete it, and you can withdraw your consent to our use of it. Withdrawing consent may mean we
        can no longer respond to a request you made.
      </P>
      <H3>Canada</H3>
      <P>
        Under the Personal Information Protection and Electronic Documents Act (PIPEDA) and provincial laws, you can
        access and correct your personal information and withdraw consent. If you are not satisfied with our answer,
        you can complain to the Office of the Privacy Commissioner of Canada.
      </P>
      <H3>Quebec</H3>
      <P>
        Under Quebec&rsquo;s Act respecting the protection of personal information in the private sector (as amended by
        Law 25), you also have the right to ask that your information be de-indexed or no longer disseminated, to
        receive computerized information in a structured, commonly used format, and to be told about the use of
        technology that can identify, locate or profile you. Analytics cookies on this site are off until you accept
        them. You can complain to the Commission d&rsquo;acc&egrave;s &agrave; l&rsquo;information du Qu&eacute;bec.
      </P>
      <H3>United States</H3>
      <P>
        Residents of California and other states with consumer privacy laws (such as Colorado, Connecticut, Virginia,
        Texas and Oregon) may have the right to know what personal information we collect, use and disclose; to access,
        correct and delete it; and to opt out of its sale, sharing for targeted advertising, or profiling. We do not
        sell personal information or use it for targeted advertising or profiling, and we do not collect sensitive
        personal information through our forms. We will not treat you differently for using your rights. You may use an
        authorized agent to make a request for you. If we decline your request, you can appeal by replying to our
        decision, and if you still disagree you can contact your state attorney general.
      </P>
      <P>
        The categories of personal information we collected in the past 12 months are identifiers and contact details
        (such as name, email address, phone number and IP address), professional information (such as company, job
        title and credentials), the content of messages you send us, and internet activity on our site (described in
        section 3). We collected them from you, from your device, and from public sources such as firm websites, for
        the purposes in section 4, and disclosed them to the recipients in section 5.
      </P>

      <H2 id="requests">11. How to make a request</H2>
      <P>
        Email <Email k="privacyEmail" /> and tell us what you would like us to do. We may ask you to confirm your
        identity, for example by replying from the email address you used with us. We will respond within 30 days, or
        within the time the law that applies to you allows. Requests are free.
      </P>

      <H2 id="children">12. Children</H2>
      <P>
        FindFinancePros is meant for businesses and adults. We do not knowingly collect personal information from anyone
        under 16. If you believe a child has sent us information, contact us and we will delete it.
      </P>

      <H2 id="changes">13. Changes to this policy</H2>
      <P>
        We may update this policy. We will change the effective date at the top of this page, and for significant
        changes we will place a notice on the site.
      </P>

      <H2 id="contact">14. Contact us</H2>
      <P>
        <V k="privacyOfficer" />
        <br />
        <V k="legalEntity" />
        <br />
        <V k="mailingAddress" />
        <br />
        <Email k="privacyEmail" />
      </P>
    </LegalPage>
  );
}
