// Tests for telling a promotion from a client request. Invented text only.
//   node scripts/test-lead-promotion.mjs
import assert from 'node:assert/strict';
import { promotionReason, repeatReason, businessDomain } from '../src/lib/leadRouting/promotion.js';

const held = [
  { company: 'Acme Accounting Solutions', message: 'accounting solution' },
  { message: 'Acme Ledger is a professional accounting firm serving businesses with bookkeeping and audit.' },
  { message: 'We help individuals and owners across the region with tax filing and payroll. Book a free call today.' },
  { message: 'We serve sole practitioners who need clean books and bookkeeping they can trust.' },
  { message: 'Licensed CPA firm in Springfield serving the metro area.' },
  { message: 'We are interested in connecting with businesses that may benefit from our expertise.' },
  { message: 'Looking for a trusted accountant in Springfield? Our firm provides tax services.' },
  { company: 'Smile Dental', message: 'Our team welcomes new patients. Call 555-0100 today to book your appointment.' },
];
const passed = [
  { message: '' },
  { message: 'Need a bookkeeper' },
  { message: 'We provide cleaning services to offices and need someone to do payroll and GST.' },
  { company: 'Hill CPA', message: 'We are a small CPA firm looking for overflow bookkeeping help during tax season.' },
  { message: 'My accountant retired and I have two years of taxes to catch up on.' },
  { company: 'Northside Taxi', message: 'Two drivers, books are a mess.' },
];
for (const m of held) assert.ok(promotionReason(m), `should be held: ${m.message}`);
for (const m of passed) assert.equal(promotionReason(m), null, `should pass: ${m.message}`);

assert.equal(businessDomain('a@gmail.com'), null);
assert.equal(businessDomain('a@Acme.test'), 'acme.test');
assert.equal(businessDomain('a@%.test'), null);
assert.ok(repeatReason({ phone: '+1 604 555 0100', city: 'surrey' }, [{ phone: '6045550100', city: 'surrey' }]));
assert.equal(repeatReason({ phone: '', message: '', city: 'surrey' }, [{ phone: '', message: '', city: 'surrey' }]), null);
console.log(`${held.length + passed.length} messages and 5 helper checks passed`);
