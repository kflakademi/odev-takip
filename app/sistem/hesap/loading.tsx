import { Iskelet, BaslikIskeleti, FormKartiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri aciklama={false} />
      <div className="space-y-4">
        <FormKartiIskeleti alan={3} izgara />
        <FormKartiIskeleti alan={3} />
      </div>
    </Iskelet>
  );
}
