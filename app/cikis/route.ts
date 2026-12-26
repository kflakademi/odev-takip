import { NextResponse, type NextRequest } from "next/server";
import { OTURUM_COOKIE } from "@/lib/auth/token";

/** Geçersiz veya süresi dolmuş oturum çerezini siler ve ilgili giriş ekranına yönlendirir. */
export function GET(request: NextRequest) {
  const hedef = request.nextUrl.searchParams.get("hedef");
  const yol = hedef === "ogrenci" ? "/giris/ogrenci" : hedef === "personel" ? "/giris/personel" : "/";
  const yanit = NextResponse.redirect(new URL(yol, request.url));
  yanit.cookies.delete(OTURUM_COOKIE);
  return yanit;
}
