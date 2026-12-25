import paccounting_firm_prices_2027 from './accounting-firm-prices-2027.json';
import pbenefits_finance_automation from './benefits-finance-automation.json';
import pbookkeeping_cost from './bookkeeping-cost.json';
import pcanadian_corporate_tax_return_cost from './canadian-corporate-tax-return-cost.json';
import pfractional_cfo_cost_boston from './fractional-cfo-cost-boston.json';
import pfractional_cfo_cost_chicago from './fractional-cfo-cost-chicago.json';
import pfractional_cfo_cost_los_angeles from './fractional-cfo-cost-los-angeles.json';
import pfractional_cfo_cost_miami from './fractional-cfo-cost-miami.json';
import pfractional_cfo_cost_new_york from './fractional-cfo-cost-new-york.json';
import pfractional_cfo_cost_toronto from './fractional-cfo-cost-toronto.json';
import pfractional_cfo_vs_full_time_cfo from './fractional-cfo-vs-full-time-cfo.json';
import phow_much_does_a_fractional_cfo_cost_canada from './how-much-does-a-fractional-cfo-cost-canada.json';
import phow_much_does_a_fractional_cfo_cost_us from './how-much-does-a-fractional-cfo-cost-us.json';
import phow_to_choose_a_tax_accountant from './how-to-choose-a-tax-accountant.json';
import psmall_business_tax_return_cost from './small-business-tax-return-cost.json';
import ptop_finance_firms_boston from './top-finance-firms-boston.json';
import ptop_finance_firms_chicago from './top-finance-firms-chicago.json';
import ptop_finance_firms_los_angeles from './top-finance-firms-los-angeles.json';
import ptop_fractional_cfo_firms_toronto_2026 from './top-fractional-cfo-firms-toronto-2026.json';
import ptop_tools_accountants_2026 from './top-tools-accountants-2026.json';
import pwhat_does_a_fractional_cfo_do from './what-does-a-fractional-cfo-do.json';
import pwhat_is_fpa_financial_planning_analysis from './what-is-fpa-financial-planning-analysis.json';
import pwhen_business_needs_fractional_cfo from './when-business-needs-fractional-cfo.json';

// Blog posts kept in the repo, in the shape of a blog_posts row plus
// `seo_title` and `updated`. A post here replaces the stored one.
const POSTS = [paccounting_firm_prices_2027, pbenefits_finance_automation, pbookkeeping_cost, pcanadian_corporate_tax_return_cost, pfractional_cfo_cost_boston, pfractional_cfo_cost_chicago, pfractional_cfo_cost_los_angeles, pfractional_cfo_cost_miami, pfractional_cfo_cost_new_york, pfractional_cfo_cost_toronto, pfractional_cfo_vs_full_time_cfo, phow_much_does_a_fractional_cfo_cost_canada, phow_much_does_a_fractional_cfo_cost_us, phow_to_choose_a_tax_accountant, psmall_business_tax_return_cost, ptop_finance_firms_boston, ptop_finance_firms_chicago, ptop_finance_firms_los_angeles, ptop_fractional_cfo_firms_toronto_2026, ptop_tools_accountants_2026, pwhat_does_a_fractional_cfo_do, pwhat_is_fpa_financial_planning_analysis, pwhen_business_needs_fractional_cfo];

export function repoPosts() {
  return POSTS;
}

export function repoPost(slug) {
  return POSTS.find((p) => p.slug === slug) || null;
}
