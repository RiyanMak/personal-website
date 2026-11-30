import type { Metadata } from "next";
import { Archivo, Martian_Mono } from "next/font/google";
import { SITE } from "@/lib/schematic/content";

// The sessionStorage key that stops the entrance playing twice in a tab.
const SEEN = "sch-entrance";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const martian = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], variable: "--font-martian" });

const ROLE = `${SITE.roleLead} ${SITE.roleRest}`;

export const metadata: Metadata = {
  metadataBase: new URL("https://riyanmaknojia.com"),
  title: "Riyan Maknojia — CS Student & Full-Stack Developer",
  description: ROLE,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Riyan Maknojia — CS Student & Full-Stack Developer",
    description: ROLE,
    url: "https://riyanmaknojia.com",
    siteName: "Riyan Maknojia",
    type: "website",
  },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Riyan Maknojia",
  url: "https://riyanmaknojia.com",
  email: "riyanmak123@gmail.com",
  jobTitle: "CS Student · Full-Stack Developer · ML Enthusiast",
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "University of Texas at Dallas",
  },
  knowsAbout: [
    "Machine Learning",
    "Full-Stack Development",
    "Software Engineering",
    "Artificial Intelligence",
  ],
  sameAs: [
    "https://github.com/RiyanMak",
    "https://www.linkedin.com/in/riyan-maknojia/",
  ],
};

// Runs before first paint: picks the accent for this load and, if motion is allowed and the graphics card can draw
// (not a software fallback), switches on the pinned layout, sized by the visible height (phone toolbars make it
// shorter than 100vh) so a reload or shared link lands where it will stay. A string, so it need not wait for React.
// If one of the app's own scripts fails to load before the app has started (StageLoader marks that), the pinned layout
// is switched back off: it holds the cards and captions off screen for scripts that would never come.
// A first visit to the top of the home page also gets the entrance. It counts as seen right here, however it ends.
// Until the 3D starts drawing it (when lib/schematic/entrance.ts takes over), a click, key or scroll, or 1.8 s
// without it, shows the page instead: the cover must never become a loader that people wait on. A key that would
// scroll only skips: its keydown listener is registered first, while the class is still there to be seen.
const boot = `(function(){var d=document.documentElement;d.classList.add('js');addEventListener('error',function(e){var s=e.target&&e.target.src;if(s&&s.indexOf('/_next/')>-1&&!d.dataset.app)d.classList.remove('live')},true);d.dataset.accent=['purple','red','blue'][Math.random()*3|0];if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})){d.classList.add('live');d.style.setProperty('--vh',innerHeight+'px');try{if(location.pathname==='/'&&!location.hash&&!sessionStorage.getItem('${SEEN}')){sessionStorage.setItem('${SEEN}','seen');d.classList.add('entrance');addEventListener('keydown',function(e){if(d.classList.contains('entrance')&&/^( |PageDown|ArrowDown|End)$/.test(e.key))e.preventDefault()});var skip=function(){if(!d.dataset.entrance)d.classList.remove('entrance')};setTimeout(skip,1800);['keydown','pointerdown','click','scroll'].forEach(function(n){addEventListener(n,skip,{passive:true})})}}catch(e){}}})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${martian.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
