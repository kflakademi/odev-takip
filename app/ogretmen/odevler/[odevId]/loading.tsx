import { Iskelet, BaslikIskeleti, DetayKartiIskeleti, FiltreIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri eylem={4} />
      <div className="space-y-4">
        <DetayKartiIskeleti cubuk />
        <FiltreIskeleti adet={5} />
        <TabloIskeleti satir={6} />
      </div>
    </Iskelet>
  );
}
