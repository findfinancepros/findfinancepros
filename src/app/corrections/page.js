import LegalPage, { V, Email, H2, P, UL, A } from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';
import { claimsEnabled } from '@/lib/claims/config';

export const metadata = {
  title: 'Corrections and Removals',
  description: 'How firms and professionals can correct, update or remove a FindFinancePros listing.',
  alternates: { canonical: '/corrections' },
};

export default function CorrectionsPage() {
  return (
    <LegalPage
      title="Corrections and Removals"
      crumb="Corrections and Removals"
      intro="Is your firm listed with the wrong details, or would you rather not be listed? Here is how to fix it."
    >
      <H2 id="who">1. Who can ask</H2>
      <UL>
        <li>An owner, partner or authorized employee of the listed firm can ask us to correct, update or remove the listing.</li>
        <li>Anyone named in a listing can ask us to correct or remove their own name, title, photo or contact details.</li>
        <li>
          Anyone can tell us about a listing that looks wrong, such as a closed firm or a broken website. We may need to
          hear from the firm before we change it.
        </li>
      </UL>

      <H2 id="how">2. How to ask</H2>
      {claimsEnabled() && (
        <P>
          If you work at the firm, the quickest way is to claim the listing for free: open the firm&rsquo;s page and
          choose &ldquo;Claim this listing&rdquo;. Once it is yours, you can correct most details yourself. To remove a
          listing, or if you can&rsquo;t claim it, email us as described below.
        </P>
      )}
      <P>Email <Email k="listingsEmail" /> with:</P>
      <UL>
        <li>the address of the listing page (for example, www.findfinancepros.com/professional/your-firm);</li>
        <li>what you want changed or removed, and the correct details if it is a correction;</li>
        <li>your name, your role at the firm, and how we can confirm it.</li>
      </UL>
      <P>
        The quickest way to confirm your role is to write from an email address on the firm&rsquo;s own website domain.
        If that is not possible, we may ask for other proof, such as a link to a page on the firm&rsquo;s website that
        names you.
      </P>

      <H2 id="what-happens">3. What happens next</H2>
      <UL>
        <li>We aim to reply within {LEGAL.correctionResponse}.</li>
        <li>Once we confirm who you are, we make the correction or remove the listing, usually within a few days.</li>
        <li>
          If we remove a listing, its page stops showing on our site. Search engines may show a cached copy for a while
          after that; they update on their own schedule.
        </li>
        <li>
          We keep a short record of the request so that we don&rsquo;t add the listing back from public sources by
          mistake.
        </li>
        <li>We may decline a request that we cannot verify, or that would make a listing misleading.</li>
      </UL>

      <H2 id="other">4. Other requests</H2>
      <P>
        To access or delete personal information we hold about you beyond a listing, such as a request you sent through
        our forms, see our <A href="/privacy#requests">Privacy Policy</A>. To add a new firm, use{' '}
        <A href="/submit">List Your Firm</A>.
      </P>
      <P>
        <V k="legalEntity" />, <V k="mailingAddress" />
      </P>
    </LegalPage>
  );
}
