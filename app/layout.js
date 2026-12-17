import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/700.css";
import "./globals.css";
import { isAuthed } from "@/lib/auth";
import { logout } from "./actions";
import Brand from "@/components/Brand";
import { SideNav, TabBar } from "@/components/Nav";
import ThemeToggle from "@/components/ThemeToggle";
import { Logout } from "@/components/Icons";

export const metadata = {
  title: { default: "Hajira, attendance register", template: "%s | Hajira" },
  description: "A simple attendance register for teachers.",
  applicationName: "Hajira",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Hajira", statusBarStyle: "black-translucent" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0e1938", colorScheme: "light dark" };

// Runs before first paint so the page never flashes the wrong theme.
const themeScript = `try{var t=localStorage.getItem('hajira-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'#070b18':'#0e1938')}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }) {
  const authed = isAuthed();
  return (
    <html lang="en" suppressHydrationWarning data-theme="light">
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        {authed ? (
          <div className="app">
            <aside className="sidebar">
              <Brand />
              <SideNav />
              <div className="sidebar-foot">
                <ThemeToggle />
                <form action={logout}><button className="side-btn"><Logout />Log out</button></form>
              </div>
            </aside>
            <header className="topbar">
              <Brand />
              <div className="topbar-actions">
                <ThemeToggle variant="icon" />
                <form action={logout}><button className="btn btn-quiet btn-icon" aria-label="Log out" title="Log out"><Logout /></button></form>
              </div>
            </header>
            <main className="main" id="main"><div className="page">{children}</div></main>
            <TabBar />
          </div>
        ) : children}
      </body>
    </html>
  );
}
