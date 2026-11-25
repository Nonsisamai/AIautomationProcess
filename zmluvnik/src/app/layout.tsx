import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zmluvník – kontrola zmluvy pred podpisom",
  description: "AI analýza rizík zmluvy a overenie advokátom za vopred známu cenu.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#1f4fd1", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser().catch(() => null);
  return (
    <html lang="sk">
      <body>
        <header className="site">
          <div className="container">
            <Link href="/" className="brand">Zmluvník</Link>
            <nav className="main">
              {user?.role === "client" && <Link href="/moje">Moje zmluvy</Link>}
              {user?.role === "client" && <Link href="/kontrola/nova">Nová kontrola</Link>}
              {user?.role === "lawyer" && <Link href="/advokat">Pre advokáta</Link>}
              {user?.role === "admin" && <Link href="/admin">Administrácia</Link>}
              <Link href="/overenie">Overiť certifikát</Link>
              {user ? (
                <form action={logout}><button className="linkbtn" type="submit">Odhlásiť ({user.name})</button></form>
              ) : (
                <>
                  <Link href="/prihlasenie">Prihlásenie</Link>
                  <Link href="/registracia" className="btn">Začať</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main><div className="container">{children}</div></main>
        <footer className="site">
          <div className="container row">
            <span>Zmluvník neposkytuje právne služby. AI analýza má informačný charakter; právne posúdenie poskytujú výlučne advokáti.</span>
            <span>
              <Link href="/podmienky">Obchodné podmienky</Link> · <Link href="/ochrana-udajov">Ochrana údajov</Link> · <Link href="/pre-advokatov">Pre advokátov</Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
