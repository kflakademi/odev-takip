import { Iskelet, BaslikIskeleti, FormKartiIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="grid gap-6 lg:grid-cols-3">
        <FormKartiIskeleti alan={1} />
        <FormKartiIskeleti alan={3} />
        <FormKartiIskeleti alan={3} />
      </div>
      <div className="mt-6 space-y-6">
        <TabloIskeleti satir={3} sutun={5} baslik />
        <TabloIskeleti satir={3} baslik />
      </div>
    </Iskelet>
  );
}
