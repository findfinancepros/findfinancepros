import LegalPage, { V, Email, H2, P, UL, A } from '@/components/legal/LegalPage';

export const metadata = {
  title: 'Terms of Use',
  description: 'The terms that apply when you use the FindFinancePros directory, its forms and its listings.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      crumb="Terms of Use"
      intro="The rules for using FindFinancePros. Please read them before you use the site."
    >
      <H2 id="agreement">1. Agreement</H2>
      <P>
        These Terms of Use are an agreement between you and <V k="legalEntity" />, which operates FindFinancePros
        (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using www.findfinancepros.com (the &ldquo;site&rdquo;), you agree to these
        terms and to our <A href="/privacy">Privacy Policy</A>. If you use the site for a business, you agree on behalf of
        that business. If you do not agree, please do not use the site.
      </P>

      <H2 id="what-we-do">2. What FindFinancePros is</H2>
      <P>
        FindFinancePros is a directory of accounting, tax, bookkeeping, advisory and other finance firms in the United
        States and Canada. We help businesses find firms and pass their requests to firms. Using the directory is free
        for businesses looking for help.
      </P>
      <UL>
        <li>
          <strong>We are not a party to your engagement.</strong> Any agreement you make with a firm is between you and
          that firm. We do not supervise, employ or act for any firm, and we are not responsible for the services a firm
          provides, its fees, or its conduct.
        </li>
        <li>
          <strong>We do not give professional advice.</strong> Nothing on the site, including our blog and guides, is
          accounting, tax, legal, financial or investment advice. Consult a qualified professional about your situation.
        </li>
        <li>
          <strong>We do not endorse or verify firms.</strong> Listings and their contents are explained in our{' '}
          <A href="/disclaimer">Disclaimer</A>. Check a firm&rsquo;s credentials, licensing, insurance and references
          yourself before you hire it.
        </li>
      </UL>

      <H2 id="using-the-site">3. Using the site</H2>
      <P>You agree not to:</P>
      <UL>
        <li>give false or misleading information, or submit a request or listing on behalf of someone without their permission;</li>
        <li>use the site to send spam, solicitations or unlawful content to us or to firms;</li>
        <li>
          copy, scrape or harvest listings or contact details in bulk, or use them to build a competing directory or a
          marketing list, except as search engines do to index public pages under our robots.txt rules;
        </li>
        <li>interfere with the site, test its security, or get around any access limit;</li>
        <li>use the site in a way that breaks any law, including anti-spam and privacy laws.</li>
      </UL>
      <P>We may refuse, remove or limit any request, submission or access to the site at our discretion.</P>

      <H2 id="firm-listings">4. Firm listings and submissions</H2>
      <P>If you submit a listing, claim one, update one or ask us to update one, you confirm that:</P>
      <UL>
        <li>you are authorized to act for the firm;</li>
        <li>the information is accurate, current and not misleading, including any credentials, designations, licences or memberships you list;</li>
        <li>you have the right to give us any names, logos, descriptions and other material you send.</li>
      </UL>
      <P>
        You give us a non-exclusive, royalty-free licence to publish, edit for length and format, display and promote
        that material on the site and in connection with it, for as long as the listing is live. We decide whether to
        publish a listing, and we may edit, reorder, decline or remove listings at any time. Listing is free at
        present. If we offer paid listing options later, separate terms will apply to them. To correct or remove a
        listing, see <A href="/corrections">Corrections and removals</A>.
      </P>

      <H2 id="claimed-listings">4A. Claiming and managing a listing</H2>
      <UL>
        <li>
          A firm can claim its listing by signing in with a one-time code sent to an email address it controls. If the
          address is on the firm&rsquo;s own website domain, the claim may be approved straight away. Otherwise we
          review it and may ask for proof of your role.
        </li>
        <li>Each free listing has one sign-in. Keep your codes private. You are responsible for changes made through your sign-in.</li>
        <li>
          Most changes you make show on the listing straight away. Changes to the firm&rsquo;s name or city show only
          after we approve them.
        </li>
        <li>
          Requests from businesses that we show in your dashboard are for responding to that business only. Do not add
          them to a mailing list or share them.
        </li>
        <li>
          We may review, edit or reverse any change, refuse or cancel a claim, or move a listing to another person if we
          believe they are the firm&rsquo;s rightful representative. If more than one person claims a listing, we decide
          who manages it.
        </li>
        <li>Extra sign-ins for team members and other paid options may be offered later under separate terms.</li>
      </UL>

      <H2 id="ip">5. Our content</H2>
      <P>
        The site&rsquo;s design, text, compilation of listings, and the FindFinancePros name and logo belong to us or our
        licensors. You may view and share pages for your own use. You may not reproduce or redistribute the site or its
        content for commercial purposes without our written permission. Firm names and trademarks belong to their
        owners.
      </P>

      <H2 id="third-party">6. Third-party websites</H2>
      <P>
        The site links to firms&rsquo; websites, LinkedIn profiles and other third-party sites. We do not control them
        and are not responsible for their content, accuracy, availability or privacy practices. Visiting them is at your
        own risk and under their terms.
      </P>

      <H2 id="disclaimer">7. No warranties</H2>
      <P>
        The site and everything on it is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest
        extent the law allows, we make no warranties of any kind, express or implied, including warranties of accuracy,
        completeness, merchantability, fitness for a particular purpose and non-infringement. We do not promise that the
        site will be uninterrupted or error-free, that any firm will respond to you, or that a match will meet your
        needs.
      </P>

      <H2 id="liability">8. Limitation of liability</H2>
      <P>
        To the fullest extent the law allows, we will not be liable for any indirect, incidental, special,
        consequential or punitive damages, or for lost profits, revenue, data or goodwill, arising from your use of the
        site, from any listing, or from any dealings between you and a firm. Our total liability for any claim relating
        to the site is limited to one hundred Canadian dollars (CAD $100).
      </P>
      <P>
        Some laws, including consumer protection laws in Quebec and some US states, do not allow these limits. Nothing in
        these terms limits any right you have that cannot be limited by contract.
      </P>

      <H2 id="indemnity">9. Indemnity</H2>
      <P>
        You agree to compensate us for claims, losses and costs (including reasonable legal fees) that arise from
        information you submit, your breach of these terms, or your dealings with a firm, to the extent the law allows.
      </P>

      <H2 id="changes">10. Changes</H2>
      <P>
        We may change the site or these terms. We will update the effective date at the top of this page. If you keep
        using the site after a change, the updated terms apply.
      </P>

      <H2 id="law">11. Governing law</H2>
      <P>
        These terms are governed by the laws of <V k="governingLaw" /> and the federal laws of Canada that apply there, without regard to
        conflict of law rules. Courts located there have jurisdiction over any dispute, unless the law where you live
        gives you the right to bring a claim in your local courts.
      </P>

      <H2 id="general">12. General</H2>
      <P>
        If any part of these terms is found unenforceable, the rest stays in effect. If we do not enforce a term right
        away, we have not waived it. These terms and our Privacy Policy are the whole agreement between you and us about
        the site.
      </P>

      <H2 id="contact">13. Contact</H2>
      <P>
        <V k="legalEntity" />, <V k="mailingAddress" />. Email: <Email k="listingsEmail" />.
      </P>
    </LegalPage>
  );
}
