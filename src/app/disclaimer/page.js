import LegalPage, { H2, P, UL, A } from '@/components/legal/LegalPage';

export const metadata = {
  title: 'Disclaimer',
  description:
    'FindFinancePros listings come from public sources and from firms. We do not verify or endorse firms, or control their websites.',
  alternates: { canonical: '/disclaimer' },
};

export default function DisclaimerPage() {
  return (
    <LegalPage
      title="Disclaimer"
      crumb="Disclaimer"
      intro="What our listings are, what they are not, and where our responsibility ends."
    >
      <H2 id="listings">1. About our listings</H2>
      <P>
        FindFinancePros is a directory. The information in a listing comes from public sources, such as the
        firm&rsquo;s own website and public business profiles, or from the firm itself. Some listings are created by us
        from public information without the firm&rsquo;s involvement.
      </P>
      <UL>
        <li>
          <strong>We do not verify listings.</strong> We do not check that a firm&rsquo;s services, experience, team,
          pricing, client results, credentials, designations, licences, insurance or memberships are accurate or
          current.
        </li>
        <li>
          <strong>We do not endorse firms.</strong> Appearing in the directory, the order of results, or a label such as
          &ldquo;Featured&rdquo; is not a recommendation, rating or guarantee of quality.
        </li>
        <li>
          <strong>Firms are responsible for their own claims.</strong> Statements in a listing are the firm&rsquo;s
          statements, or our summary of what the firm publishes. We are not responsible for what a firm claims about
          itself, on our site or anywhere else.
        </li>
        <li>
          <strong>Information can be out of date.</strong> Firms change their services, staff, locations and contact
          details. A listing may be incomplete or wrong.
        </li>
      </UL>
      <P>
        Before you hire a firm, confirm what matters to you directly with the firm. Professional designations and
        licences can be checked with the body that issued them, such as a provincial accounting regulator or a state
        board of accountancy.
      </P>

      <H2 id="third-party-links">2. Third-party websites and links</H2>
      <P>
        Listings link to firms&rsquo; websites, LinkedIn profiles, email addresses and phone numbers, and our pages may
        link to other sites. These belong to third parties. We do not control them and are not responsible for their
        content, accuracy, security, availability, products, services or privacy practices, or for anything a
        firm&rsquo;s own website says. A link does not mean we endorse the site. When you leave FindFinancePros, the
        other site&rsquo;s terms and privacy policy apply.
      </P>

      <H2 id="no-advice">3. No professional advice</H2>
      <P>
        Our blog posts, guides and pricing information are general information only. They are not accounting, tax,
        legal, financial or investment advice, and figures such as typical fees are estimates that vary by firm and
        situation. Get advice from a qualified professional about your circumstances.
      </P>

      <H2 id="dealings">4. Your dealings with firms</H2>
      <P>
        Any engagement, fee or dispute is between you and the firm. FindFinancePros is not a party to it and is not
        responsible for a firm&rsquo;s work, advice, conduct or failure to respond. See our{' '}
        <A href="/terms">Terms of Use</A> for the full terms.
      </P>

      <H2 id="corrections">5. Spotted a mistake?</H2>
      <P>
        Firms and people named in a listing can ask us to correct or remove it. See{' '}
        <A href="/corrections">Corrections and removals</A>.
      </P>
    </LegalPage>
  );
}
