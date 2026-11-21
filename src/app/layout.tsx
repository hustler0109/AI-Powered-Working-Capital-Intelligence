// // import './globals.css';import type {Metadata} from 'next';
// // import ThemeToggle from '@/components/ThemeToggle';
// // export const metadata:Metadata={title:'Working Capital Intelligence | DDL Labs',description:'Evidence-backed AR/AP working capital intelligence'};
// // export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><ThemeToggle />{children}</body></html>}


// import './globals.css';
// import type { Metadata } from 'next';
// import type { ReactNode } from 'react';
// import SiteHeader from '@/components/SiteHeader';

// export const metadata: Metadata = {
//   title: 'Working Capital Intelligence | DDL Labs',
//   description:
//     'Evidence-backed working capital intelligence and financial decision support.',
// };

// export default function RootLayout({
//   children,
// }: {
//   children: ReactNode;
// }) {
//   return (
//     <html lang="en">
//       <body>
//         <SiteHeader />
//         {children}
//       </body>
//     </html>
//   );
// }



import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Working Capital Intelligence | DDL Labs',
  description:
    'Evidence-backed working capital intelligence and financial decision support.',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}