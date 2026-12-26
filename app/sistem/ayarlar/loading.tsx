import { Iskelet, BaslikIskeleti, FormKartiIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-4">
        <FormKartiIskeleti alan={1} />
        <FormKartiIskeleti alan={0} />
        <FormKartiIskeleti alan={2} izgara />
        <FormKartiIskeleti alan={2} izgara />
        <FormKartiIskeleti alan={0} />
        <FormKartiIskeleti alan={1} />
      </div>
    </Iskelet>
  );
}
