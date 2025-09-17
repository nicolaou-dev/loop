import { useData } from "vike-react/useData";
import { Data } from "./+data";
import { OrdersTable } from "@/components/orders-table";

export default function Page() {
  const data = useData<Data>();
  const { orders = [], error } = data;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-gray-600">Manage your shop orders</p>
      </div>

      {/* Orders Table */}
      {error ? (
        <div className="text-center py-12">
          <p className="text-red-600">{error}</p>
        </div>
      ) : (
        <OrdersTable data={orders} />
      )}
    </div>
  );
}