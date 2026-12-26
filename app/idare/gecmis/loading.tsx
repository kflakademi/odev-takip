import { Iskelet, BaslikIskeleti, FiltreIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <FiltreIskeleti adet={8} />
      <TabloIskeleti satir={8} sutun={4} />
    </Iskelet>
  );
}
