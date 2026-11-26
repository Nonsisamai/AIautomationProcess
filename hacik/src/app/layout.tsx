import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { config, features } from "@/lib/config";
import { logout } from "@/app/actions/auth";
import { LogoMark } from "@/components/Logo";
import SetupNotice from "@/components/SetupNotice";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl),
  title: { default: "Háčik – kontrola zmluvy pred podpisom", template: "%s · Háčik" },
  description: "Nahrajte alebo odfoťte zmluvu. AI ukáže riziká a či je férová pre obe strany. Ak treba, overený advokát ju posúdi za vopred známu cenu.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Háčik", statusBarStyle: "default" },
  openGraph: { title: "Háčik", description: config.tagline, locale: "sk_SK", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0b6b5d", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const missing = features.missing();
  const dbReady = missing.length === 0;
  const user = dbReady ? await getUser().catch(() => null) : null;
  return (
    <html lang="sk">
      <body>
        {dbReady && !features.stripe() && <div className="banner">Pilotná prevádzka – poplatky platformy sa zatiaľ neúčtujú.</div>}
        {dbReady && features.stripeTest() && <div className="banner">Testovací režim platieb – žiadne skutočné peniaze sa nestrhávajú.</div>}
        <header className="site">
          <div className="container">
            <Link href={user ? (user.role === "lawyer" ? "/advokat" : user.role === "admin" ? "/admin" : "/prehlad") : "/"} className="brand">
              <LogoMark /> Háčik
            </Link>
            <nav className="main" aria-label="Hlavná navigácia">
              {user?.role === "client" && (<><Link href="/prehlad">Prehľad</Link><Link href="/kontrola/nova">Nová kontrola</Link></>)}
              {user?.role === "lawyer" && (<><Link href="/advokat">Zákazky</Link><Link href="/advokat/profil">Profil</Link></>)}
              {user?.role === "admin" && (<><Link href="/admin">Prehľad</Link><Link href="/admin/pouzivatelia">Používatelia</Link></>)}
              {!user && <Link href="/ukazka">Ukážka</Link>}
              {!user && <Link href="/pre-advokatov">Pre advokátov</Link>}
              {user ? (
                <>
                  <Link href="/upozornenia" className="bell" aria-label={`Upozornenia (${user.unread} neprečítaných)`}>
                    🔔{user.unread > 0 && <span className="count">{user.unread}</span>}
                  </Link>
                  <Link href="/ucet">Účet</Link>
                  <form action={logout}><button className="linkbtn" type="submit">Odhlásiť</button></form>
                </>
              ) : (
                <>
                  <Link href="/prihlasenie">Prihlásiť</Link>
                  <Link href="/registracia" className="btn small">Vyskúšať zadarmo</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>
          <div className="container">{dbReady ? children : <SetupNotice missing={missing} />}</div>
        </main>
        <footer className="site">
          <div className="container cols">
            <div>
              <strong>Háčik</strong>
              <p className="small">AI analýza má informačný charakter a nie je právnou službou. Právne služby poskytujú výlučne advokáti vo vlastnom mene.</p>
            </div>
            <div>
              <Link href="/podmienky">Obchodné podmienky</Link><br />
              <Link href="/ochrana-udajov">Ochrana osobných údajov</Link><br />
              <Link href="/podmienky-advokati">Podmienky pre advokátov</Link><br />
              <Link href="/overenie">Overiť potvrdenie advokáta</Link>
            </div>
            <div className="small">
              Prevádzkovateľ: {config.operator.name}, IČO {config.operator.id}<br />
              {config.operator.address}<br />
              Kontakt: {config.operator.email}
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
