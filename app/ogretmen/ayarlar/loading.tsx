import { Iskelet, BaslikIskeleti, FormKartiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-4">
        <FormKartiIskeleti alan={3} izgara />
        <FormKartiIskeleti alan={3} />
        <FormKartiIskeleti alan={0} />
      </div>
    </Iskelet>
  );
}
