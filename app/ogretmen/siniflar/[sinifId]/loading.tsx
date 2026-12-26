import { Iskelet, BaslikIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <TabloIskeleti satir={6} />
    </Iskelet>
  );
}
