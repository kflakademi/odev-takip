import { Iskelet, BaslikIskeleti, DurumSecenekleriIskeleti, KartListesiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti />
      <DurumSecenekleriIskeleti />
      <KartListesiIskeleti adet={5} />
    </Iskelet>
  );
}
