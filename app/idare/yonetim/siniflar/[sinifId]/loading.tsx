import { Iskelet, BaslikIskeleti, FormKartiIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <FormKartiIskeleti alan={1} />
          <FormKartiIskeleti alan={3} izgara />
        </div>
        <TabloIskeleti satir={5} baslik />
        <TabloIskeleti satir={2} sutun={3} baslik />
      </div>
    </Iskelet>
  );
}
