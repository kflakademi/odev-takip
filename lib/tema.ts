/** Tema seçiminin tarayıcıda saklandığı anahtar ("acik" | "koyu"; yoksa cihaz ayarı). */
export const TEMA_ANAHTARI = "tema";

/**
 * Sayfa çizilmeden önce <head> içinde çalışır: kayıtlı temayı (yoksa cihaz ayarını) uygular,
 * böylece koyu temada açılışta beyaz parlama olmaz. components/shared/tema-secici.tsx içindeki uygula() ile aynı kural.
 */
export const TEMA_BETIGI = `(function(){try{var t=localStorage.getItem("${TEMA_ANAHTARI}");var k=t==="koyu"||(t!=="acik"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",k);document.documentElement.style.colorScheme=k?"dark":"light"}catch(e){}})()`;
