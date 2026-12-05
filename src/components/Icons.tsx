import React from 'react';
import { ICC, ICO, ICON } from '../data/permitConfig';

export function Uic({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICO[name] || ICO.file} />
    </svg>
  );
}

export function EyeIcon({ off = false }: { off?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {off ? (
        <>
          <path d="M17.9 17.9A10.6 10.6 0 0 1 12 19C5.5 19 1.5 12 1.5 12a19 19 0 0 1 4.6-5.3M9.9 5.2A10 10 0 0 1 12 5c6.5 0 10.5 7 10.5 7a19 19 0 0 1-2.5 3.3" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          <path d="M2 2l20 20" />
        </>
      ) : (
        <>
          <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dark ? (
        <path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
      ) : (
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      )}
    </svg>
  );
}

function parseStaticSvgElements(markup: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tagRe = /<(path|circle|rect)\s+([^/>]+?)\/?>/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = tagRe.exec(markup)) !== null) {
    const [, tag, attrStr] = match;
    const attrs: Record<string, string> = {};
    const attrRe = /([a-zA-Z-]+)="([^"]*)"/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(attrStr)) !== null) {
      attrs[am[1]] = am[2];
    }
    if (tag === 'path') {
      nodes.push(<path key={idx++} d={attrs.d} transform={attrs.transform} />);
    } else if (tag === 'circle') {
      nodes.push(<circle key={idx++} cx={attrs.cx} cy={attrs.cy} r={attrs.r} />);
    } else if (tag === 'rect') {
      nodes.push(<rect key={idx++} x={attrs.x} y={attrs.y} width={attrs.width} height={attrs.height} rx={attrs.rx} />);
    }
  }
  return nodes;
}

export function SafetyIcon({ name }: { name?: string }) {
  const entry = name ? ICON[name] : undefined;
  if (!entry) return null;
  const [cat, svgBody] = entry;
  const [bg, fg] = ICC[cat];
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="5" fill={bg} />
      <g
        fill="none"
        stroke={fg}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {parseStaticSvgElements(svgBody)}
      </g>
    </svg>
  );
}
