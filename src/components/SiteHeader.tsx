
// // 'use client';

// // import Link from 'next/link';
// // import { usePathname } from 'next/navigation';
// // import { useEffect, useRef, useState } from 'react';

// // const links = [
// //   { label: 'Overview', href: '/' },
// //   { label: 'Receivables', href: '/receivables' },
// //   { label: 'Payables', href: '/payables' },
// //   { label: 'Customers', href: '/customers' },
// //   { label: 'Actions', href: '/actions' },
// //   { label: 'Exceptions', href: '/exceptions' },
// //   { label: 'Methodology', href: '/methodology' },
// //   { label: 'Agent', href: '/agent' },
// // ];

// // type Theme = 'light' | 'dark';

// // export default function SiteHeader() {
// //   const pathname = usePathname();
// //   const [theme, setTheme] = useState<Theme>('dark');
// //   const [menuOpen, setMenuOpen] = useState(false);
// //   const [ready, setReady] = useState(false);
// //   const menuRef = useRef<HTMLDivElement>(null);

// //   useEffect(() => {
// //     const saved = localStorage.getItem('wc-theme');
// //     const initial: Theme = saved === 'light' ? 'light' : 'dark';

// //     setTheme(initial);
// //     document.documentElement.setAttribute('data-theme', initial);
// //     setReady(true);
// //   }, []);

// //   useEffect(() => {
// //     function closeMenu(event: MouseEvent) {
// //       if (
// //         menuRef.current &&
// //         !menuRef.current.contains(event.target as Node)
// //       ) {
// //         setMenuOpen(false);
// //       }
// //     }

// //     function handleEscape(event: KeyboardEvent) {
// //       if (event.key === 'Escape') setMenuOpen(false);
// //     }

// //     document.addEventListener('mousedown', closeMenu);
// //     document.addEventListener('keydown', handleEscape);

// //     return () => {
// //       document.removeEventListener('mousedown', closeMenu);
// //       document.removeEventListener('keydown', handleEscape);
// //     };
// //   }, []);

// //   function changeTheme(next: Theme) {
// //     setTheme(next);
// //     document.documentElement.setAttribute('data-theme', next);
// //     localStorage.setItem('wc-theme', next);
// //     setMenuOpen(false);
// //   }

// //   return (
// //     <header className="site-header">
// //       <div className="site-header-inner">
// //         <Link href="/" className="site-brand">
// //           <span className="brand-mark">DDL</span>
// //           <span className="brand-name">
// //             WORKING CAPITAL
// //             <small>INTELLIGENCE</small>
// //           </span>
// //         </Link>

// //         <nav className="site-nav" aria-label="Main navigation">
// //           {links.map((link) => {
// //             const active =
// //               link.href === '/'
// //                 ? pathname === '/'
// //                 : pathname === link.href ||
// //                   pathname.startsWith(link.href + '/');

// //             return (
// //               <Link
// //                 key={link.href}
// //                 href={link.href}
// //                 className={`site-nav-link ${active ? 'active' : ''}`}
// //                 aria-current={active ? 'page' : undefined}
// //               >
// //                 {link.label}
// //               </Link>
// //             );
// //           })}
// //         </nav>

// //         <div className="site-header-actions" ref={menuRef}>
// //           <button
// //             type="button"
// //             className="sun-button"
// //             aria-label="Choose appearance"
// //             aria-expanded={menuOpen}
// //             onClick={() => setMenuOpen((value) => !value)}
// //             title="Appearance"
// //           >
// //             <svg
// //               viewBox="0 0 24 24"
// //               width="21"
// //               height="21"
// //               fill="none"
// //               stroke="currentColor"
// //               strokeWidth="1.8"
// //               strokeLinecap="round"
// //               strokeLinejoin="round"
// //               aria-hidden="true"
// //             >
// //               <circle cx="12" cy="12" r="4" />
// //               <path d="M12 2v2" />
// //               <path d="M12 20v2" />
// //               <path d="m4.93 4.93 1.42 1.42" />
// //               <path d="m17.65 17.65 1.42 1.42" />
// //               <path d="M2 12h2" />
// //               <path d="M20 12h2" />
// //               <path d="m4.93 19.07 1.42-1.42" />
// //               <path d="m17.65 6.35 1.42-1.42" />
// //             </svg>
// //           </button>

// //           {ready && menuOpen && (
// //             <div className="theme-dropdown">
// //               <p>Appearance</p>

// //               <button
// //                 type="button"
// //                 className={theme === 'light' ? 'chosen' : ''}
// //                 onClick={() => changeTheme('light')}
// //               >
// //                 <span>☀</span>
// //                 Light
// //                 {theme === 'light' && <span className="theme-check">✓</span>}
// //               </button>

// //               <button
// //                 type="button"
// //                 className={theme === 'dark' ? 'chosen' : ''}
// //                 onClick={() => changeTheme('dark')}
// //               >
// //                 <span>☾</span>
// //                 Dark
// //                 {theme === 'dark' && <span className="theme-check">✓</span>}
// //               </button>
// //             </div>
// //           )}
// //         </div>
// //       </div>
// //     </header>
// //   );
// // }



// 'use client';

// import Link from 'next/link';
// import Image from "next/image";
// import { usePathname } from 'next/navigation';
// import { useEffect, useState } from 'react';

// const links = [
//   { label: 'Overview', href: '/' },
//   { label: 'Receivables', href: '/receivables' },
//   { label: 'Payables', href: '/payables' },
//   { label: 'Customers', href: '/customers' },
//   { label: 'Actions', href: '/actions' },
//   { label: 'Exceptions', href: '/exceptions' },
//   { label: 'Methodology', href: '/methodology' },
//   { label: 'Agent', href: '/agent' },
// ];

// type Theme = 'light' | 'dark';

// export default function SiteHeader() {
//   const pathname = usePathname();
//   const [theme, setTheme] = useState<Theme>('dark');

//   useEffect(() => {
//     const saved = localStorage.getItem('wc-theme');
//     const initial: Theme = saved === 'light' ? 'light' : 'dark';

//     setTheme(initial);
//     document.documentElement.setAttribute('data-theme', initial);
//   }, []);

//   function toggleTheme() {
//     const next: Theme = theme === 'dark' ? 'light' : 'dark';

//     setTheme(next);
//     document.documentElement.setAttribute('data-theme', next);
//     localStorage.setItem('wc-theme', next);
//   }

//   return (
//     <header className="site-header">
//       <div className="site-header-inner">
//         <Link href="/" className="site-brand">
//           <span className="brand-mark">DDL</span>
//           <span className="brand-name">
//             WORKING CAPITAL
//             <small>INTELLIGENCE</small>
//           </span>
//         </Link>

//         <nav className="site-nav" aria-label="Main navigation">
//           {links.map((link) => {
//             const active =
//               link.href === '/'
//                 ? pathname === '/'
//                 : pathname === link.href ||
//                   pathname.startsWith(link.href + '/');

//             return (
//               <Link
//                 key={link.href}
//                 href={link.href}
//                 className={`site-nav-link ${active ? 'active' : ''}`}
//                 aria-current={active ? 'page' : undefined}
//               >
//                 {link.label}
//               </Link>
//             );
//           })}
//         </nav>

//         <div className="site-header-actions">
//           <button
//             type="button"
//             className="sun-button"
//             onClick={toggleTheme}
//             aria-label={
//               theme === 'dark'
//                 ? 'Switch to light mode'
//                 : 'Switch to dark mode'
//             }
//             title={
//               theme === 'dark'
//                 ? 'Switch to light mode'
//                 : 'Switch to dark mode'
//             }
//           >
//             <svg
//               viewBox="0 0 24 24"
//               width="21"
//               height="21"
//               fill="none"
//               stroke="currentColor"
//               strokeWidth="1.8"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//               aria-hidden="true"
//             >
//               <circle cx="12" cy="12" r="4" />
//               <path d="M12 2v2" />
//               <path d="M12 20v2" />
//               <path d="m4.93 4.93 1.42 1.42" />
//               <path d="m17.65 17.65 1.42 1.42" />
//               <path d="M2 12h2" />
//               <path d="M20 12h2" />
//               <path d="m4.93 19.07 1.42-1.42" />
//               <path d="m17.65 6.35 1.42 1.42" />
//             </svg>
//           </button>
//         </div>
//       </div>
//     </header>
//   );
// }



'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const links = [
  { label: 'Home', href: '/' },
  { label: 'Receivables', href: '/receivables' },
  { label: 'Payables', href: '/payables' },
  { label: 'Customers', href: '/customers' },
  { label: 'Actions', href: '/actions' },
  { label: 'Exceptions', href: '/exceptions' },
  { label: 'Methodology', href: '/methodology' },
  { label: 'Agent', href: '/agent' },
];

type Theme = 'light' | 'dark';

export default function SiteHeader() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const saved = localStorage.getItem('wc-theme');
    const initial: Theme = saved === 'light' ? 'light' : 'dark';

    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
  }, []);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';

    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('wc-theme', next);
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">

        {/* DDL Labs logo and brand name */}
        <Link href="/" className="site-brand">
          <Image
            src="/ddl-labs-logo.jpg"
            alt="DDL Labs"
            width={48}
            height={48}
            priority
            className="brand-logo"
            style={{
              width: '48px',
              height: '48px',
              objectFit: 'cover',
              borderRadius: '8px',
              flexShrink: 0,
            }}
          />

          <span className="brand-name">
            WORKING CAPITAL
            <small>INTELLIGENCE</small>
          </span>
        </Link>

        {/* Main navigation */}
        <nav className="site-nav" aria-label="Main navigation">
          {links.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname === link.href ||
                  pathname.startsWith(link.href + '/');

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`site-nav-link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Theme toggle */}
        <div className="site-header-actions">
          <button
            type="button"
            className="sun-button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            title={
              theme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
          >
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.42 1.42" />
              <path d="m17.65 17.65 1.42 1.42" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m4.93 19.07 1.42-1.42" />
              <path d="m17.65 6.35 1.42 1.42" />
            </svg>
          </button>
        </div>

      </div>
    </header>
  );
}
