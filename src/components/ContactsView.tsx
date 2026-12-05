import React, { useState } from 'react';
import type { Site, User } from '../types';
import { deptsOfSite, siteName } from '../utils/permitHelpers';

export function ContactsView({
  me,
  users,
  sites,
}: {
  me: User;
  users: User[];
  sites: Site[];
}) {
  const roleTabs: [string, string][] =
    me.r === 'Receiver'
      ? [
          ['Issuer', 'Issuers'],
          ['Area Owner', 'Area owners'],
        ]
      : [['Receiver', 'Receivers']];

  const [ct, setCt] = useState(roleTabs[0][0]);
  const [cst, setCst] = useState('');
  const [cd, setCd] = useState('');

  const activeCt = roleTabs.some((x) => x[0] === ct) ? ct : roleTabs[0][0];
  const all = users.filter(
    (u) =>
      u.r === activeCt &&
      (!cst || !u.site || u.site === cst) &&
      (activeCt === 'Receiver' || !cd || (u.d || []).includes(cd))
  );

  return (
    <>
      <div className="seg" style={{ marginBottom: 10 }}>
        {roleTabs.map(([roleKey, label]) => (
          <button
            key={roleKey}
            type="button"
            className={activeCt === roleKey ? 'on' : ''}
            onClick={() => setCt(roleKey)}
          >
            {label} ({users.filter((u) => u.r === roleKey).length})
          </button>
        ))}
      </div>

      <div className="chips" style={{ marginBottom: 10 }}>
        <button
          type="button"
          className={`chip ${cst ? '' : 'on'}`}
          onClick={() => {
            setCst('');
            setCd('');
          }}
        >
          All sites
        </button>
        {sites.map((s) => (
          <button
            key={s.code}
            type="button"
            className={`chip ${cst === s.code ? 'on' : ''}`}
            onClick={() => {
              setCst(s.code);
              setCd('');
            }}
          >
            {s.name}
          </button>
        ))}
      </div>

      {activeCt !== 'Receiver' && cst && (
        <div className="chips" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`chip ${cd ? '' : 'on'}`}
            onClick={() => setCd('')}
          >
            All departments
          </button>
          {deptsOfSite(sites, cst).map((d) => (
            <button
              key={d}
              type="button"
              className={`chip ${cd === d ? 'on' : ''}`}
              onClick={() => setCd(d)}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      {all.length ? (
        all.map((u) => (
          <div key={u.e} className="c">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <b>{u.n}</b>
              {u.r !== 'Receiver' && (
                <span
                  className={`t ${u.available ? 'ok' : ''}`}
                  style={u.available ? undefined : { color: 'var(--mu)' }}
                >
                  {u.available ? 'Available now' : 'Not signed in'}
                </span>
              )}
            </div>
            <div className="mu">
              {u.r === 'Receiver'
                ? u.co || 'Contractor'
                : `${siteName(sites, u.site)} · ${(u.d || []).join(', ')}`}
            </div>
            <div style={{ marginTop: 6 }}>
              Email: <a href={`mailto:${u.e}`}>{u.e}</a>
            </div>
            <div>
              Phone:{' '}
              {u.phone ? (
                <a href={`tel:${u.phone.replace(/ /g, '')}`}>{u.phone}</a>
              ) : (
                '-'
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="c">No contacts here.</div>
      )}
    </>
  );
}
