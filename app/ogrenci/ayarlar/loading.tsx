import { Iskelet, BaslikIskeleti, FormKartiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-4">
        <FormKartiIskeleti alan={4} izgara />
        <FormKartiIskeleti alan={0} />
        <FormKartiIskeleti alan={3} />
      </div>
    </Iskelet>
  );
}
