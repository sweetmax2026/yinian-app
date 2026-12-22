import type { SVGProps } from 'react';

const shapes = {
  now: <><circle cx="12" cy="12" r="8.2" /><circle cx="12" cy="12" r="2.6" /></>,
  scripture: <><path d="M12 5.5c-2.8-2-6.7-2.2-9-1v13c2.3-1.2 6.2-1 9 1 2.8-2 6.7-2.2 9-1v-13c-2.3-1.2-6.2-1-9 1Z" /><path d="M12 5.5v13" /></>,
  pureday: <><path d="M12 3.7C9.4 8 6.1 10.9 6.1 14.4a5.9 5.9 0 0 0 11.8 0C17.9 10.9 14.6 8 12 3.7Z" /><path d="M9.1 14.6c.2 1.3 1.1 2.2 2.2 2.5" /></>,
  trace: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  sound: <><path d="M4 10v4h4l4 3.5v-11L8 10H4ZM15 9a4.2 4.2 0 0 1 0 6m2-8a7 7 0 0 1 0 10" /></>,
  glow: <><path d="M12 3v4m0 10v4m9-9h-4M7 12H3m15.4-6.4-2 2m-8.8 8.8-2 2m12.8 0-2-2M7.6 7.6l-2-2" /><circle cx="12" cy="12" r="2.1" /></>,
  check: <path d="m5 12 4 4 10-10" />,
  'circle-check': <><circle cx="12" cy="12" r="9.25" /><path d="m8 12 2.5 2.5 5.5-5.5" /></>,
  chevron: <path d="m7.5 10 4.5 4.5 4.5-4.5" />,
  arrow: <path d="M4.5 12h14m-5-5 5 5-5 5" />,
  forward: <path d="m10 6 6 6-6 6" />,
  back: <path d="m14 6-6 6 6 6" />,
  night: <path d="M20.7 13.2A8.8 8.8 0 0 1 10.8 3.3a8.8 8.8 0 1 0 9.9 9.9Z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  crack: <><circle cx="12" cy="12" r="9" /><path d="M10 9v6m4-6v6" /></>,
} satisfies Record<string, React.ReactNode>;

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof shapes }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{shapes[name]}</svg>;
}
