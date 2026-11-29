import { Iskelet, BaslikIskeleti, FiltreIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <FiltreIskeleti adet={2} />
      <TabloIskeleti satir={4} sutun={5} />
    </Iskelet>
  );
}
