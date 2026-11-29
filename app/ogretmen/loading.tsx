import { Iskelet, BaslikIskeleti, KartIzgarasiIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti eylem={1} />
      <TabloIskeleti satir={2} baslik className="mb-6" />
      <KartIzgarasiIskeleti adet={4} />
    </Iskelet>
  );
}
