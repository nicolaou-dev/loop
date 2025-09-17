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
import { Product } from "@buf/loopmart_loopmart.bufbuild_es/product/v1/product_pb";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";

const columns: ColumnDef<TableProduct>[] = [
  {
    accessorKey: "name",
    header: "Product",
    cell: ({ row }) => (
      <div className="flex items-center">
        <img src={row.original.imageUrl} alt={row.original.name} className="w-8 h-8 rounded-md mr-2 object-cover" />
        {row.original.name}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const status = getValue<"active" | "draft">();
      return (
        <Badge
          variant="outline"
          className={cn(
            "px-2 capitalize",
            status === "active"
              ? "border-green-100 bg-green-100 text-green-800"
              : "border-blue-100 bg-blue-100 text-blue-800",
          )}
        >
          {status}
        </Badge>
      );
    },
  },
  {
    accessorKey: "price",
    header: "Price",
  },
  {
    accessorKey: "variants",
    header: "Variants",
    cell: ({ row }) => {
      if (row.original.hasVariants && row.original.variants && row.original.variants.length > 0) {
        return (
          <Badge variant="secondary" className="text-xs">
            {row.original.variants.length} variant{row.original.variants.length !== 1 ? 's' : ''}
          </Badge>
        );
      }
      return <span className="text-gray-400 text-xs">No variants</span>;
    },
  },
  {
    accessorKey: "type",
    header: "Type",
  },
  {
    accessorKey: "brand",
    header: "Brand",
  },
];

export type TableProduct = Omit<Product, "$typeName" | "price"> & {
  status: string;
  type: string;
  brand: string;
  price: string;
  hasVariants: boolean;
};
export function DataTable({ data }: { data: TableProduct[] }) {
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
              onClick={() => navigate(`/${shopSlug}/products/${row.original.id}`)}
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
          Showing {table.getRowModel().rows.length} of {data.length} products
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
