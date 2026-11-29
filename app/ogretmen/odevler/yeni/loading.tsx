import { BaslikIskeleti, Iskelet, OdevFormuIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      {/* Sayfayla aynı: ortalanmış tek sütun. */}
      <div className="mx-auto w-full max-w-xl">
        <BaslikIskeleti geri aciklama={false} />
        <OdevFormuIskeleti />
      </div>
    </Iskelet>
  );
}
