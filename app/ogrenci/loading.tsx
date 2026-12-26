import { Iskelet, BaslikIskeleti, DersKutulariIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti />
      <DersKutulariIskeleti adet={4} />
    </Iskelet>
  );
}
