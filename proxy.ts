import { NextResponse, type NextRequest } from "next/server";
import {
  bolumeErisir,
  OTURUM_COOKIE,
  OTURUM_COOKIE_AYARI,
  oturumDogrula,
  oturumImzala,
  oturumYenilenmeli,
  rolAnasayfasi,
} from "@/lib/auth/token";
import { bakimdaMi } from "@/lib/bakim-durumu";

// İyimser yönlendirme: asıl yetki kontrolü her sayfa ve server action içinde yapılır.
const KORUNAN: Record<string, string> = {
  "/ogrenci": "/giris/ogrenci",
  "/ogretmen": "/giris/personel",
  "/idare": "/giris/personel",
  "/sistem": "/giris/personel",
};

const BAKIM_SAYFASI = "/bakim";
/** Bakım sırasında da açık kalan adresler: sistem yöneticisinin girişi ve çıkış. */
const BAKIMDA_ACIK = ["/giris/personel", "/cikis", "/gizlilik"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(OTURUM_COOKIE)?.value;
  const oturum = await oturumDogrula(token);

  // Bakım modu (sistem panelinden açılıp kapatılır): sistem yöneticisi siteyi normal görür, diğer herkes bakım ekranını.
  if (await bakimdaMi()) {
    // Giriş ve çıkış sayfaları bakımda olduğu gibi açılır: giriş yapmış biri de başka hesapla girebilir veya çıkabilir.
    if (BAKIMDA_ACIK.includes(pathname)) return NextResponse.next();
    const serbest = pathname === BAKIM_SAYFASI || oturum?.rol === "sistem";
    if (!serbest) {
      // Adres değişmez; ziyaretçi hangi sayfayı açarsa açsın bakım ekranını görür.
      const yanit = NextResponse.rewrite(new URL(BAKIM_SAYFASI, request.url));
      yanit.headers.set("Retry-After", "3600");
      yanit.headers.set("Cache-Control", "no-store");
      return yanit;
    }
  } else if (pathname === BAKIM_SAYFASI) {
    // Bakım bittiyse eski bakım adresi ana sayfaya döner.
    return NextResponse.redirect(new URL("/", request.url));
  }

  // İlk şifre ekranı her role açıktır ama oturum ister.
  if (pathname === "/ilk-sifre" && !oturum) return NextResponse.redirect(new URL("/", request.url));

  const bolum = Object.keys(KORUNAN).find((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (bolum) {
    if (!oturum) return NextResponse.redirect(new URL(KORUNAN[bolum], request.url));
    if (!bolumeErisir(oturum.rol, bolum)) return NextResponse.redirect(new URL(rolAnasayfasi(oturum.rol), request.url));
    const yanit = NextResponse.next();
    // Oturum kullanıldıkça uzar. Şifre sürümü (sv) aynen taşınır: şifre değişince veya diğer cihazlardan çıkılınca
    // uzatılmış oturum da geçersiz olur. Yalnızca GET: form işlemleri çerezi kendisi yazabilir.
    if (request.method === "GET" && token && oturumYenilenmeli(token)) {
      yanit.cookies.set(OTURUM_COOKIE, await oturumImzala(oturum), OTURUM_COOKIE_AYARI);
    }
    return yanit;
  }

  // Giriş yapmış kullanıcıyı giriş ekranlarından kendi paneline gönder.
  if (oturum && (pathname === "/" || pathname.startsWith("/giris"))) {
    return NextResponse.redirect(new URL(rolAnasayfasi(oturum.rol), request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tüm sayfalar (bakım modu için); API ve zamanlanmış görevler, Next dosyaları, ikonlar, service worker
  // ve manifest hariç. Oturum yönlendirmeleri yine yalnızca yukarıdaki bölümlerde çalışır.
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo.png|icon-192.png|icon-512.png|icon-maskable-512.png|sw.js|manifest.webmanifest).*)",
  ],
};
