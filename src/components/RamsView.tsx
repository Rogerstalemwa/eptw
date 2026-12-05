import React from 'react';
import { RAMS_FIELDS, RAMS_NOTE2, RAMS_PERMITS } from '../data/permitConfig';
import type { Permit } from '../types';
import { rkc } from './RamsForm';

export function RamsView({ permit }: { permit: Permit }) {
  const r = permit.rams || {};
  if (r.v !== 2) {
    const legacy = r.v ? {} : r;
    const has = RAMS_FIELDS.some(([k]) => Boolean(legacy[k]));
    if (!has) return <div className="mu">RAMS not completed.</div>;
    return (
      <>
        <div className="mu" style={{ marginBottom: 8 }}>
          Completed on an earlier version of the RAMS form.
        </div>
        <div className="g">
          {RAMS_FIELDS.map(([k, label]) => (
            <div key={k}>
              <div className="mu">{label}</div>
              <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {legacy[k] || 'Not completed'}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  const txt = (x: unknown) =>
    x ? (
      <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(x)}</div>
    ) : (
      <span className="mu">Not completed</span>
    );
  const kv = (l: string, x: unknown) => (
    <div>
      <div className="mu">{l}</div>
      {txt(x)}
    </div>
  );
  const tb = (heads: string[], rows: React.ReactNode[][]) =>
    rows.length ? (
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              {heads.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {cell == null || cell === '' ? <span className="mu">-</span> : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="mu">None recorded.</div>
    );

  const sec = (n: string, title: string, body: React.ReactNode) => (
    <div className="rsec">
      <h3>
        <span>{n}</span>
        {title}
      </h3>
      {body}
    </div>
  );

  const yv = (o: Record<string, any> | undefined, title: string) => (
    <div className="rsub">
      <b>{title}</b>
      <div>
        {o?.yn || 'N'}
        {o?.d ? ` · ${o.d}` : ''}
      </div>
    </div>
  );

  const cl = r.client || {};
  const k = r.contractor || {};
  const cp = r.comp || {};
  const sp = r.sup || {};
  const em = r.em || {};
  const hz = r.haz || {};
  const wst = r.waste || {};
  const rg = r.reg || {};

  return (
    <>
      {sec(
        '1',
        'General information',
        <div className="g">
          {kv('Client', [cl.n, cl.a, cl.ph, cl.e].filter(Boolean).join(' · '))}
          {kv('Contractor', [k.n, k.a, k.ph, k.e].filter(Boolean).join(' · '))}
          {kv(
            'Competent person',
            [cp.n, cp.id && `ID ${cp.id}`, cp.pos, cp.ph].filter(Boolean).join(' · ')
          )}
        </div>
      )}

      {sec('2', 'Job / contract details', txt(r.job))}
      {sec('3', 'Site location', txt(r.loc))}

      {sec(
        '4',
        'People on site',
        <>
          {tb(
            ['No', 'Name', 'Safety passport no.', 'Role / competency'],
            (r.people || []).map((x: any, i: number) => [i + 1, x.n || '', x.pp || '', x.role || ''])
          )}
          {sp.n ? (
            <div className="mu" style={{ marginTop: 6 }}>
              Team supervisor: <b>{sp.n}</b> {sp.pp || ''} {sp.role || ''}
            </div>
          ) : null}
        </>
      )}

      {(r.subs || []).length > 0 &&
        sec(
          '5',
          'Subcontractors',
          tb(
            ['No', 'Name', 'Safety passport no.', 'Role / competency'],
            r.subs.map((x: any, i: number) => [i + 1, x.n || '', x.pp || '', x.role || ''])
          )
        )}

      {sec(
        '6',
        'Supervision by Authorized Person',
        <>
          {tb(
            ['No', 'Time', 'Signed by', 'Comments'],
            (r.supv || []).map((x: any, i: number) => [i + 1, x.t || '', x.by || '', x.c || ''])
          )}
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
        </>
      )}

      {sec(
        '7',
        'Details of work and how it will be undertaken',
        <>
          <div className="rsub">
            <b>a) Sequence of operations and identified hazards</b>
            {tb(
              ['No', 'Task', 'Identified hazards'],
              (r.tasks || []).map((x: any, i: number) => [i + 1, x.t || '', x.h || ''])
            )}
          </div>
          <div className="rsub">
            <b>b) Tools used</b>
            {tb(
              ['Tool', 'Date of inspection', 'Inspected by'],
              (r.tools || []).map((x: any) => [x.t || '', x.d || '', x.by || ''])
            )}
          </div>
          <div className="rsub">
            <b>c) Emergency procedures</b>
            {em.dcr ? (
              <div className="mu">
                Duty Control Room (DCR) phone: <b>{em.dcr}</b>
              </div>
            ) : null}
            {txt(em.t)}
          </div>
          <div className="rsub">
            <b>d) Services isolated</b>
            {tb(
              ['Service', 'Isolated (Y/N)', 'Approved by'],
              (r.iso || []).map((x: any) => [x.s || '', x.y || '', x.by || ''])
            )}
          </div>
          {yv(hz, 'e) Hazardous materials')}
          {hz.store ? (
            <div className="rsub">
              <div className="mu">Designated storage area</div>
              {txt(hz.store)}
            </div>
          ) : null}
          {yv(r.lift, 'f) Lifting equipment')}
          {yv(r.conf, 'g) Confined space entry')}
          {yv(r.pres, 'h) Pressure system')}
          <div className="rsub">
            <b>i) Training / competence evidence</b>
            {txt(r.train)}
          </div>
          <div className="rsub">
            <b>j) Waste</b>
            <div className="g">
              {kv('Waste types', wst.t)}
              {kv('Disposal plan', wst.p)}
            </div>
          </div>
          <div className="rsub">
            <b>l) Permits required</b>
            <div>
              {(r.prm || []).length ? (
                (r.prm as number[]).map((i) => (
                  <span key={i} className="t ok" style={{ margin: '2px 4px 2px 0' }}>
                    ✓ {RAMS_PERMITS[i]}
                  </span>
                ))
              ) : (
                <span className="mu">None ticked</span>
              )}
            </div>
          </div>
        </>
      )}

      {sec(
        'IV',
        'Risk assessment register',
        <>
          <div className="g">
            {kv('Project no.', rg.no)}
            {kv('Project name', rg.name)}
            {kv('Date', rg.date)}
            {kv('Contractor', rg.contr)}
            {kv('Requisition / order no.', rg.req)}
            {kv('Task being assessed', rg.task)}
          </div>
          <div style={{ marginTop: 10 }}>
            {tb(
              [
                'Hazard',
                'Associated risks',
                'Population exposed',
                'L',
                'S',
                'R',
                'Control measures',
                'Person responsible',
                'Residual',
              ],
              (r.risks || []).map((x: any) => {
                const R = x.r || (Number(x.l) || 0) * (Number(x.s) || 0);
                return [
                  x.h || '',
                  x.a || '',
                  x.p || '',
                  x.l || '',
                  x.s || '',
                  R ? <b className={rkc(R)}>{R}</b> : '',
                  x.c || '',
                  x.w || '',
                  x.res ? <b className={rkc(Number(x.res))}>{x.res}</b> : '',
                ];
              })
            )}
            <div className="mu" style={{ marginTop: 4 }}>
              L = Likelihood, S = Severity, R = Risk rating (L × S)
            </div>
          </div>
        </>
      )}
    </>
  );
}
