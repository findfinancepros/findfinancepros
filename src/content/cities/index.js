import patlanta from './atlanta.json';
import paustin from './austin.json';
import pchicago from './chicago.json';
import phouston from './houston.json';
import plos_angeles from './los-angeles.json';
import pmississauga from './mississauga.json';
import pnew_york from './new-york.json';
import psan_francisco from './san-francisco.json';
import ptoronto from './toronto.json';
import pvancouver from './vancouver.json';

// Hand-written guides for the biggest cities. Each file holds only facts read
// on the sources it links to; {count} becomes the live number of firms.
const GUIDES = new Map([patlanta, paustin, pchicago, phouston, plos_angeles, pmississauga, pnew_york, psan_francisco, ptoronto, pvancouver].map((g) => [g.slug, g]));

export function cityGuide(slug) {
  return GUIDES.get(slug) || null;
}
