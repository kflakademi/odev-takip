import {
  Iskelet,
  BaslikIskeleti,
  DetayKartiIskeleti,
  FiltreIskeleti,
  KartIzgarasiIskeleti,
  TabloIskeleti,
} from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri eylem={2} />
      <div className="space-y-6">
        <DetayKartiIskeleti cubuk />
        <KartIzgarasiIskeleti adet={3} />
        <div className="space-y-3">
          <FiltreIskeleti adet={5} />
          <TabloIskeleti satir={5} sutun={4} />
        </div>
      </div>
    </Iskelet>
  );
}
