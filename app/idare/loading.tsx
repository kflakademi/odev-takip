import { Iskelet, BaslikIskeleti, DetayKartiIskeleti, IstatistikIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti />
      <div className="space-y-6">
        <IstatistikIskeleti />
        <DetayKartiIskeleti cubuk />
        <TabloIskeleti satir={3} sutun={6} baslik />
        <TabloIskeleti satir={3} sutun={6} baslik />
      </div>
    </Iskelet>
  );
}
