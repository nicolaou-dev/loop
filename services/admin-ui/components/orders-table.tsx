"use client";

import * as React from "react";
import {
  useReactTable,
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  RowSelectionState,
  flexRender,
} from "@tanstack/react-table";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronsLeftIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Order } from "@buf/loopmart_loopmart.bufbuild_es/order/v1/order_pb";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";
import { formatCentsAsEuros } from "@/lib/price-utils";

const formatMoney = (cents: bigint | number | undefined) => {
  if (!cents) return "€0.00";
  return formatCentsAsEuros(cents);
};

const formatDate = (dateString: string) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString();
};

const getStatusColor = (status: number) => {
  switch (status) {
    case 1: // UNFULFILLED
      return "border-yellow-100 bg-yellow-100 text-yellow-800";
    case 2: // FULFILLED
      return "border-green-100 bg-green-100 text-green-800";
    case 3: // CANCELLED
      return "border-red-100 bg-red-100 text-red-800";
    case 4: // REFUNDED
      return "border-purple-100 bg-purple-100 text-purple-800";
    default:
      return "border-gray-100 bg-gray-100 text-gray-800";
  }
};

const getStatusText = (status: number) => {
  switch (status) {
    case 1: return "Unfulfilled";
    case 2: return "Fulfilled";
    case 3: return "Cancelled";
    case 4: return "Refunded";
    default: return "Unknown";
  }
};

const columns: ColumnDef<TableOrder>[] = [
  {
    accessorKey: "id",
    header: "Order ID",
    cell: ({ row }) => (
      <div className="font-mono text-sm">
        #{row.original.id.slice(-8)}
      </div>
    ),
  },
  {
    accessorKey: "customer",
    header: "Customer",
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.customer?.name}</div>
        <div className="text-sm text-muted-foreground">{row.original.customer?.email}</div>
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const status = getValue<number>();
      return (
        <Badge
          variant="outline"
          className={cn("px-2 capitalize", getStatusColor(status))}
        >
          {getStatusText(status)}
        </Badge>
      );
    },
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => (
      <div className="font-medium">
        {formatMoney(row.original.total)}
      </div>
    ),
  },
  {
    accessorKey: "items",
    header: "Items",
    cell: ({ row }) => (
      <div className="text-sm">
        {row.original.items.length} item{row.original.items.length !== 1 ? 's' : ''}
      </div>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ getValue }) => (
      <div className="text-sm">
        {formatDate(getValue<string>())}
      </div>
    ),
  },
];

export type TableOrder = Order;

export function OrdersTable({ data }: { data: TableOrder[] }) {
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: 10 });
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.['shop-slug'] || 'admin';

  const table = useReactTable({
    data,
    columns,
    state: { rowSelection, pagination },
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
  });

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} colSpan={header.colSpan} style={{ width: header.column.getSize() }}>
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              onClick={() => navigate(`/${shopSlug}/orders/${row.original.id}`)}
              key={row.id}
              data-state={row.getIsSelected() ? "selected" : undefined}
              className="cursor-pointer hover:bg-gray-50"
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-4 border-t">
        <span className="text-sm text-gray-500">
          Showing {table.getRowModel().rows.length} of {data.length} orders
        </span>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="flex items-center gap-2"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            Previous
          </Button>
          
          <span className="text-sm text-gray-500 px-2">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          
          <Button 
            variant="outline" 
            onClick={() => table.nextPage()} 
            disabled={!table.getCanNextPage()}
            className="flex items-center gap-2"
          >
            Next
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}