import { Iskelet, BaslikIskeleti, FormKartiIskeleti, TabloIskeleti } from "@/components/shared/iskeletler";

export default function Yukleniyor() {
  return (
    <Iskelet>
      <BaslikIskeleti geri />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <TabloIskeleti satir={2} sutun={3} baslik className="lg:col-span-2" />
        <FormKartiIskeleti alan={4} />
      </div>
    </Iskelet>
  );
}
