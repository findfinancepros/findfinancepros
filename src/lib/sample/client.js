// SAMPLE BRANCH ONLY. Never merge.
// In-memory stand-in for the database: same query calls, the same column
// permissions and edit log as migration 0005. Never touches the network.
const OWNER_COLUMNS = ['description','services','phone','email','website','logo_url','leads_opt_out','leads_opt_out_at','updated_at'];
const LOGGED = ['description','services','phone','email','website','logo_url','leads_opt_out'];
import { loadState } from './state';
export const db = { tables: {}, fail: null };
let n = 1000;
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
export function client(role, uid) {
  const mine = () => new Set((db.tables.firm_users || []).filter((r) => r.user_id === uid).map((r) => r.firm_id));
  return {
    auth: { getUser: async (t) => { await loadState(db); const u = (db.tables._users || []).find((x) => x.token === t); return u ? { data: { user: u }, error: null } : { data: {}, error: { message: 'bad token' } }; } },
    storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: '/sample/public/firm-logos/logo.svg' } }) }) },
    from(table) {
      const q = { op: 'select', f: [], order: [], one: null, ret: false };
      const run = () => {
        const all = (db.tables[table] ||= []);
        if (db.fail && db.fail(role, table, q)) return { data: null, error: { message: 'forced failure' } };
        let rows = all.filter((r) => q.f.every((fn) => fn(r)));
        if (role === 'owner') {
          if (table === 'firms') rows = rows.filter((r) => mine().has(r.id) || (q.op === 'select' && r.status === 'active'));
          else if (table === 'firm_users') rows = rows.filter((r) => r.user_id === uid);
          else if (r0(table)) rows = rows.filter((r) => mine().has(r.firm_id));
        }
        if (q.op === 'insert') {
          if (role !== 'service') return { data: null, error: { message: 'permission denied' } };
          rows = [].concat(q.v).map((v) => ({ id: `id${n++}`, created_at: new Date().toISOString(), ...clone(v) }));
          all.push(...rows);
        } else if (q.op === 'update') {
          if (role === 'anon') return { data: null, error: { message: 'permission denied' } };
          if (role === 'owner') {
            const bad = Object.keys(q.v).filter((k) => !OWNER_COLUMNS.includes(k));
            if (table !== 'firms' || bad.length) return { data: null, error: { message: `permission denied: ${bad}` } };
          }
          for (const r of rows) {
            const old = clone(r); Object.assign(r, clone(q.v));
            if (table === 'firms' && role === 'owner') {
              const diff = {};
              for (const c of LOGGED) if (JSON.stringify(old[c]) !== JSON.stringify(r[c])) diff[c] = { from: old[c], to: r[c] };
              if (Object.keys(diff).length) (db.tables.firm_edit_log ||= []).push({ id: `id${n++}`, created_at: new Date().toISOString(), firm_id: r.id, firm_slug: r.slug, actor_user_id: uid, actor_role: 'owner', action: 'edit', changes: diff });
            }
          }
        } else if (q.op === 'delete') db.tables[table] = all.filter((r) => !rows.includes(r));
        const count = rows.length;
        for (const [k, asc] of [...q.order].reverse()) rows = [...rows].sort((a, b) => (a[k] === b[k] ? 0 : (a[k] ?? '') < (b[k] ?? '') ? -1 : 1) * (asc ? 1 : -1));
        if (q.range) rows = rows.slice(q.range[0], q.range[1] + 1);
        if (q.lim) rows = rows.slice(0, q.lim);
        if (q.one) return { data: clone(rows[0]) ?? null, error: q.one === 'single' && rows.length !== 1 ? { message: 'not one row' } : null, count };
        return { data: clone(rows), error: null, count };
      };
      const r0 = (t) => ['firm_edit_log', 'firm_change_requests', 'firm_view_days', 'lead_deliveries', 'leads', 'firm_claims'].includes(t);
      const add = (fn) => (q.f.push(fn), api);
      const api = {
        select: () => ((q.ret = true), api), insert: (v) => ((q.op = 'insert'), (q.v = v), api), update: (v) => ((q.op = 'update'), (q.v = v), api), delete: () => ((q.op = 'delete'), api),
        eq: (k, v) => add((r) => r[k] === v), neq: (k, v) => add((r) => r[k] !== v), in: (k, v) => add((r) => v.includes(r[k])),
        gte: (k, v) => add((r) => r[k] >= v), contains: (k, v) => add((r) => v.every((x) => (r[k] || []).includes(x))),
        order: (k, o) => (q.order.push([k, o?.ascending !== false]), api), limit: (x) => ((q.lim = x), api), range: (a, b) => ((q.range = [a, b]), api),
        not: () => add(() => true), or: () => add(() => true), ilike: () => add(() => true), maybeSingle: () => ((q.one = 'maybe'), api), single: () => ((q.one = 'single'), api),
        then: (ok, no) => loadState(db).then(run).then(ok, no),
      };
      return api;
    },
  };
}
