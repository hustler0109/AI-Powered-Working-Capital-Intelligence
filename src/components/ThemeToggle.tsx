// 'use client';

// import { useEffect, useState } from 'react';

// type Theme = 'dark' | 'light';

// export default function ThemeToggle() {
//   const [theme, setTheme] = useState<Theme>('dark');
//   const [ready, setReady] = useState(false);

//   useEffect(() => {
//     const saved = localStorage.getItem('wc-theme');
//     const initial: Theme = saved === 'light' ? 'light' : 'dark';

//     setTheme(initial);
//     document.documentElement.setAttribute('data-theme', initial);
//     setReady(true);
//   }, []);

//   function toggleTheme() {
//     const next: Theme = theme === 'dark' ? 'light' : 'dark';

//     setTheme(next);
//     document.documentElement.setAttribute('data-theme', next);
//     localStorage.setItem('wc-theme', next);
//   }

//   if (!ready) {
//     return (
//       <button
//         type="button"
//         className="appearance-trigger theme-toggle-button"
//         aria-label="Loading theme preference"
//         disabled
//       />
//     );
//   }

//   return (
//     <button
//       type="button"
//       className="appearance-trigger theme-toggle-button"
//       onClick={toggleTheme}
//       aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
//       title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
//     >
//       {theme === 'dark' ? (
//         <svg
//           width="21"
//           height="21"
//           viewBox="0 0 24 24"
//           fill="none"
//           stroke="currentColor"
//           strokeWidth="1.8"
//           strokeLinecap="round"
//           strokeLinejoin="round"
//           aria-hidden="true"
//         >
//           <circle cx="12" cy="12" r="4" />
//           <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
//         </svg>
//       ) : (
//         <svg
//           width="21"
//           height="21"
//           viewBox="0 0 24 24"
//           fill="none"
//           stroke="currentColor"
//           strokeWidth="1.8"
//           strokeLinecap="round"
//           strokeLinejoin="round"
//           aria-hidden="true"
//         >
//           <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
//         </svg>
//       )}
//     </button>
//   );
// }


'use client';

import { useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('wc-theme');
    const initial: Theme = saved === 'light' ? 'light' : 'dark';

    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
    setReady(true);
  }, []);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';

    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('wc-theme', next);
  }

  return (
    <button
      type="button"
      className="wc-theme-toggle"
      onClick={toggleTheme}
      disabled={!ready}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
        </svg>
      )}
    </button>
  );
}
