import { Iskelet, BaslikIskeleti, DetayKartiIskeleti, FormKartiIskeleti, FotoIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-4">
        <DetayKartiIskeleti />
        <FotoIskeleti />
        <FormKartiIskeleti alan={1} />
      </div>
    </Iskelet>
  );
}
