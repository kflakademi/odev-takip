import { Iskelet, BaslikIskeleti, DurumSecenekleriIskeleti, KartListesiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <DurumSecenekleriIskeleti />
      <KartListesiIskeleti adet={4} />
    </Iskelet>
  );
}
