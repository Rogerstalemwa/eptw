import React from 'react';
import {
  RAMS_EMG,
  RAMS_FIELDS,
  RAMS_HAZ,
  RAMS_NOTE2,
  RAMS_PERMITS,
  RT,
} from '../data/permitConfig';
import type { Site, User } from '../types';
import { siteName } from '../utils/permitHelpers';

export const rget = (o: Record<string, any> | undefined, path: string): any =>
  String(path)
    .split('.')
    .reduce<any>((a, k) => (a == null ? undefined : a[k]), o);

export const rsetClone = (o: Record<string, any>, path: string, val: any): Record<string, any> => {
  const keys = String(path).split('.');
  const root = { ...o };
  let cur: Record<string, any> = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    cur[k] = cur[k] && typeof cur[k] === 'object' ? { ...cur[k] } : {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = val;
  return root;
};

export const rkc = (n: number) => (n >= 10 ? 'wr' : n >= 5 ? 'am' : 'ok');

export function buildInitialRamsData(
  rawData: Record<string, any> | undefined,
  sites: Site[],
  me: User | null
): Record<string, any> {
  const raw = rawData || {};
  const isV1 = !raw.v && RAMS_FIELDS.some(([k]) => Boolean(raw[k]));
  let d: Record<string, any> = JSON.parse(JSON.stringify(isV1 ? raw.legacy || {} : raw));
  d.v = 2;
  if (isV1) d.legacy = raw;

  const siteTitle = siteName(sites, me?.site || (sites[0]?.code || ''));
  const pre = (path: string, val: string) => {
    const cur = rget(d, path);
    if ((cur == null || cur === '') && val) {
      d = rsetClone(d, path, val);
    }
  };
  pre('client.n', siteTitle);
  pre('contractor.n', me?.co || '');
  pre('contractor.e', me?.e || '');
  pre('contractor.ph', me?.phone || '');
  pre('comp.n', me?.n || '');
  pre('comp.ph', me?.phone || '');
  pre('em.dcr', '0312210011');
  pre('em.t', RAMS_EMG);
  if (!rget(d, 'haz.yn')) d = rsetClone(d, 'haz.yn', 'N');
  if (!rget(d, 'lift.yn')) d = rsetClone(d, 'lift.yn', 'N');
  if (!rget(d, 'conf.yn')) d = rsetClone(d, 'conf.yn', 'N');
  if (!rget(d, 'pres.yn')) d = rsetClone(d, 'pres.yn', 'N');

  for (const [k, def] of Object.entries(RT)) {
    if (!Array.isArray(d[k]) || !d[k].length) {
      d[k] = Array.from({ length: def.min }, () => ({}));
    }
  }
  if (!Array.isArray(d.prm)) d.prm = [];
  return d;
}

export function cleanRamsForSave(d: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = JSON.parse(JSON.stringify(d || {}));
  out.v = 2;
  for (const tableName of Object.keys(RT)) {
    const rows: Record<string, any>[] = Array.isArray(out[tableName]) ? out[tableName] : [];
    out[tableName] = rows
      .map((row) => {
        const cleaned: Record<string, any> = {};
        for (const [k, val] of Object.entries(row || {})) {
          if (k === 'r') continue;
          cleaned[k] = typeof val === 'string' ? val.trim() : val;
        }
        if (cleaned.l && cleaned.s) {
          cleaned.r = Number(cleaned.l) * Number(cleaned.s);
        }
        return cleaned;
      })
      .filter((row) => Object.entries(row).some(([k, v]) => k !== 'r' && v !== '' && v != null));
  }
  return out;
}

export function RamsForm({
  prefix = '',
  ramsEnabled,
  value,
  onChange,
}: {
  prefix?: string;
  ramsEnabled: boolean;
  value: Record<string, any>;
  onChange: (next: Record<string, any>) => void;
}) {
  if (!ramsEnabled) return null;
  const d = value;

  const updateField = (path: string, val: any) => {
    onChange(rsetClone(d, path, val));
  };

  const rf = (
    path: string,
    label: string,
    opts?: { ta?: boolean; rows?: number; wide?: boolean; yn?: boolean; type?: string }
  ) => {
    const val = String(rget(d, path) ?? '');
    return (
      <div style={opts?.wide ? { gridColumn: '1/-1' } : undefined}>
        <label>{label}</label>
        {opts?.ta ? (
          <textarea
            rows={opts.rows || 2}
            value={val}
            onChange={(e) => updateField(path, e.target.value)}
          />
        ) : opts?.yn ? (
          <select value={val} onChange={(e) => updateField(path, e.target.value)}>
            {['Y', 'N'].map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={opts?.type || 'text'}
            value={val}
            onChange={(e) => updateField(path, e.target.value)}
          />
        )}
      </div>
    );
  };

  const rsec = (num: string, title: string, body: React.ReactNode, note?: string) => (
    <div className="rsec">
      <h3>
        <span>{num}</span>
        {title}
      </h3>
      {note ? (
        <div className="mu" style={{ margin: '-4px 0 10px' }}>
          {note}
        </div>
      ) : null}
      {body}
    </div>
  );

  const grp = (title: string, children: React.ReactNode) => (
    <div className="rsub">
      <b>{title}</b>
      <div className="g" style={{ marginTop: 6 }}>
        {children}
      </div>
    </div>
  );

  const yn = (path: string, title: string, detailLabel: string) => (
    <div className="g">
      {rf(path + '.yn', title, { yn: true })}
      {rf(path + '.d', detailLabel, { ta: true, rows: 2 })}
    </div>
  );

  const rtBlock = (name: keyof typeof RT) => {
    const T = RT[name];
    const rows: Record<string, any>[] =
      Array.isArray(d[name]) && d[name].length
        ? d[name]
        : Array.from({ length: T.min }, () => ({}));

    const updateCell = (idx: number, key: string, val: string) => {
      const nextRows = rows.map((r, i) => (i === idx ? { ...r, [key]: val } : r));
      onChange({ ...d, [name]: nextRows });
    };

    const addRow = () => {
      onChange({ ...d, [name]: [...rows, {}] });
    };

    const delRow = (idx: number) => {
      const nextRows = rows.filter((_, i) => i !== idx);
      onChange({ ...d, [name]: nextRows });
    };

    return (
      <>
        <div className="rt">
          {rows.map((v, i) => {
            const risk = (Number(v.l) || 0) * (Number(v.s) || 0);
            return (
              <div key={i} className={`rrow ${name === 'risks' ? 'rrisk' : ''}`}>
                <span className="rn">{i + 1}</span>
                {T.cols.map(([k, l, ty]) => {
                  const cellVal = String(v[k] ?? '');
                  return (
                    <div key={k} className={`rc-${k}`}>
                      <label>{l}</label>
                      {ty === 'ta' ? (
                        <textarea
                          rows={2}
                          value={cellVal}
                          onChange={(e) => updateCell(i, k, e.target.value)}
                        />
                      ) : ty === 'yn' ? (
                        <select value={cellVal} onChange={(e) => updateCell(i, k, e.target.value)}>
                          <option value="">-</option>
                          <option value="Y">Y</option>
                          <option value="N">N</option>
                        </select>
                      ) : ty === 'n5' ? (
                        <select value={cellVal} onChange={(e) => updateCell(i, k, e.target.value)}>
                          <option value="">-</option>
                          {[1, 2, 3, 4, 5].map((o) => (
                            <option key={o} value={String(o)}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : ty === 'num' ? (
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={cellVal}
                          onChange={(e) => updateCell(i, k, e.target.value)}
                        />
                      ) : (
                        <input
                          type={ty || 'text'}
                          value={cellVal}
                          onChange={(e) => updateCell(i, k, e.target.value)}
                        />
                      )}
                    </div>
                  );
                })}
                {T.calc ? (
                  <div>
                    <label>R (L × S)</label>
                    <div className={`rvl ${risk ? rkc(risk) : ''}`}>{risk || '-'}</div>
                  </div>
                ) : null}
                <button
                  type="button"
                  className="b s rx"
                  title="Remove this row"
                  onClick={() => delRow(i)}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" className="b s" style={{ marginTop: 6 }} onClick={addRow}>
          + Add row
        </button>
      </>
    );
  };

  const prm: number[] = Array.isArray(d.prm) ? d.prm : [];
  const togglePrm = (idx: number, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...prm, idx])).sort((a, b) => a - b)
      : prm.filter((x) => x !== idx);
    onChange({ ...d, prm: next });
  };

  return (
    <details className="c ramsbox" id={`${prefix}ramsBlock`} open>
      <summary>
        <span className="rt-h">RAMS · Risk Assessment and Method Statement</span>
      </summary>
      <div className="mu" style={{ margin: '8px 0 12px' }}>
        Note I: this RAMS shall be completed at the work area. Fill in what applies to this job;
        the Administrator can switch this whole section off in Settings.
      </div>

      {rsec(
        '1',
        'General information',
        <>
          {grp(
            'Section (i) · Client details',
            <>
              {rf('client.n', 'Client name')}
              {rf('client.a', 'Address')}
              {rf('client.ph', 'Phone number')}
              {rf('client.e', 'Email')}
            </>
          )}
          {grp(
            'Section (ii) · Contractor details',
            <>
              {rf('contractor.n', 'Contractor name')}
              {rf('contractor.a', 'Address')}
              {rf('contractor.ph', 'Phone number')}
              {rf('contractor.e', 'Email')}
            </>
          )}
          {grp(
            'Competent person (signs digitally when the permit is confirmed)',
            <>
              {rf('comp.n', 'Name')}
              {rf('comp.id', 'ID no.')}
              {rf('comp.pos', 'Position')}
              {rf('comp.ph', 'Phone number')}
            </>
          )}
        </>
      )}

      {rsec(
        '2',
        'Job / contract details',
        rf('job', 'Description of the work to be undertaken. Where applicable, indicate the phases.', {
          ta: true,
          rows: 5,
          wide: true,
        })
      )}

      {rsec(
        '3',
        'Site location',
        rf(
          'loc',
          'Where is the work area and job route? Attach a sketch under the supporting documents if needed.',
          { ta: true, rows: 3, wide: true }
        )
      )}

      {rsec(
        '4',
        'Total number of people on site',
        <>
          {rtBlock('people')}
          {grp(
            'Team supervisor',
            <>
              {rf('sup.n', 'Name')}
              {rf('sup.pp', 'Safety passport no.')}
              {rf('sup.role', 'Role')}
            </>
          )}
        </>,
        'You may attach an additional list.'
      )}

      {rsec(
        '5',
        'Subcontractors (where applicable)',
        rtBlock('subs'),
        'You may attach an additional list.'
      )}

      {rsec(
        '6',
        'Frequency of supervision by Authorized Person',
        <>
          {rtBlock('supv')}
          <div className="rnote">
            <b>
              Note II: High-risk specialised work will require a trained, specialised person to
              supervise.
            </b>
            <ol>
              {RAMS_NOTE2.map((x, idx) => (
                <li key={idx}>{x}</li>
              ))}
            </ol>
          </div>
        </>,
        'Pit-stop meetings shall be held at least twice for tasks running longer than 8 hours. These are minimum requirements; the risk assessment will inform the appropriate frequency.'
      )}

      {rsec(
        '7',
        'Details of work and how it will be undertaken',
        <>
          <div className="rsub">
            <b>a) Sequence of operations</b>
            <div className="mu">
              Include hazards, control measures to eliminate or reduce risks, and PPE provided.
              Complete the task sequence, then proceed to the risk assessment.
            </div>
            {rtBlock('tasks')}
          </div>
          <div className="rsub">
            <b>b) List of tools used</b>
            <div className="mu">Are the tools and equipment inspected and certified? Please specify.</div>
            {rtBlock('tools')}
          </div>
          <div className="rsub">
            <b>c) Are emergency procedures defined?</b>
            <div className="g" style={{ marginTop: 6 }}>
              {rf('em.dcr', 'Duty Control Room (DCR) phone')}
              {rf('em.t', 'Emergency procedure', { ta: true, rows: 8, wide: true })}
            </div>
          </div>
          <div className="rsub">
            <b>d) Have services been isolated?</b>
            <div className="mu">Include approvals from the relevant authorities.</div>
            {rtBlock('iso')}
          </div>
          <div className="rsub">
            <b>e) Do you have hazardous materials?</b>
            {yn(
              'haz',
              'Hazardous materials (Y/N)',
              'If Y: do you have the Material Safety Data Sheet?'
            )}
            <div style={{ marginTop: 8 }}>
              {rf('haz.store', 'If Y: designated storage area and its location', {
                ta: true,
                rows: 2,
              })}
            </div>
          </div>
          <div className="rsub">
            <b>f) Do you have lifting equipment for this task?</b>
            {yn(
              'lift',
              'Lifting equipment (Y/N)',
              'If Y: lifting calculations and drawings (essential for mobile cranes), inspection certificates for lifting tackle, lifting plan'
            )}
          </div>
          <div className="rsub">
            <b>g) Is there entry into confined spaces?</b>
            {yn('conf', 'Confined space entry (Y/N)', 'If Y: provide details')}
          </div>
          <div className="rsub">
            <b>h) Is there work on a pressure system?</b>
            {yn('pres', 'Pressure system (Y/N)', 'If Y: provide details')}
          </div>
          <div className="rsub">
            <b>i) Evidence of training / competence for the crew</b>
            <div className="mu">
              For example mobile crane operators, welders working on pressure systems, persons
              carrying out atmospheric gas checks.
            </div>
            {rf('train', 'Certificates held and how they will be verified', {
              ta: true,
              rows: 3,
              wide: true,
            })}
          </div>
          <div className="rsub">
            <b>j) What type of waste will be generated?</b>
            <div className="mu">
              Solid waste, liquid waste, air emissions, effluent discharged to sewer, hazardous
              waste.
            </div>
            <div className="g" style={{ marginTop: 6 }}>
              {rf('waste.t', 'Waste types', { ta: true, rows: 2 })}
              {rf('waste.p', 'Plan for waste disposal (storage, disposal and how legislation is met)', {
                ta: true,
                rows: 2,
              })}
            </div>
          </div>
          <div className="rsub">
            <b>k) Risk assessment report</b>
            <div className="mu">
              Section IV below is the risk assessment register. Attach any separate report as a
              supporting RAMS document on the permit page.
            </div>
          </div>
          <div className="rsub">
            <b>l) Permits required</b>
            <div className="k" style={{ marginTop: 6 }}>
              {RAMS_PERMITS.map((x, i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={prm.includes(i)}
                    onChange={(e) => togglePrm(i, e.target.checked)}
                  />{' '}
                  {x}
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      {rsec(
        'IV',
        'Risk assessment register (non-routine tasks)',
        <>
          <details className="rsub">
            <summary>
              <b>Guidance notes · examples of hazards</b>
            </summary>
            <div className="mu" style={{ margin: '6px 0' }}>
              Use this list to counter-check the risks you have identified.
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Examples</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {RAMS_HAZ.map((h, i) => (
                    <tr key={i}>
                      <td>
                        <b>{h[0]}</b>
                      </td>
                      <td>{h[1]}</td>
                      <td>{h[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <div className="g">
            {rf('reg.no', 'Project no.')}
            {rf('reg.name', 'Project name')}
            {rf('reg.date', 'Date', { type: 'date' })}
            {rf('reg.contr', 'Contractor name')}
            {rf('reg.req', 'Requisition / order no.')}
            {rf('reg.task', 'Task being assessed', { ta: true, rows: 2 })}
          </div>
          <div className="rsub">
            <b>Risks</b>
            <div className="mu">
              L = likelihood, S = severity, R = risk rating (L × S). Residual risk is the rating
              after the control measures.
            </div>
            {rtBlock('risks')}
          </div>
        </>
      )}

      {rsec(
        'V',
        'Approval',
        <div className="mu">
          The Competent Person (Receiver), Authorized Person (Issuer) and Area Owner approve
          digitally. Their confirmation, time and date appear on the permit and in this RAMS once
          they sign. Review notes are recorded through the review workflow.
        </div>
      )}
    </details>
  );
}
