import { useState, useEffect } from "react";
import { listBalanceTransactions, getShopBySlug, getBalance } from "../../../api/shops";
import { exportBalances } from "../../../api/finance";
import { Button } from "../../../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../../components/ui/table";
import { ExportDialog } from "../../../components/export-dialog";
import { Download, ChevronLeft, ChevronRight } from "lucide-react";
import { usePageContext } from "vike-react/usePageContext";
import { BalanceTransaction, Balance } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { Shop } from "@buf/loopmart_loopmart.bufbuild_es/shop/v1/shop_pb";
import { ExportFormat } from "@buf/loopmart_loopmart.bufbuild_es/finance/v1/finance_pb";

export default function FinancePage() {
  const pageContext = usePageContext();
  const shopSlug = pageContext.routeParams?.["shop-slug"];

  const [shop, setShop] = useState<Shop | null>(null);
  const [transactions, setTransactions] = useState<BalanceTransaction[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  const fetchTransactions = async (startingAfter?: string, endingBefore?: string) => {
    try {
      setLoading(true);
      setError(null);

      if (!shop?.id) {
        throw new Error("Shop ID not found");
      }

      const result = await listBalanceTransactions(shop.id, {
        limit: 20,
        startingAfter,
        endingBefore,
      });

      setTransactions(result.transactions || []);
      setHasMore(result.hasMore || false);
    } catch (err) {
      console.error("Failed to fetch balance transactions:", err);
      setError("Failed to load balance transactions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function fetchShopData() {
      if (!shopSlug) return;

      try {
        const shopData = await getShopBySlug(shopSlug);
        if (!shopData) {
          setError("Shop not found");
          return;
        }
        setShop(shopData);
      } catch (err) {
        console.error("Failed to fetch shop:", err);
        setError("Failed to load shop data. Please try again.");
      }
    }

    fetchShopData();
  }, [shopSlug]);

  useEffect(() => {
    if (shop) {
      fetchTransactions();
      fetchBalance();
    }
  }, [shop]);

  const fetchBalance = async () => {
    if (!shop?.id) return;

    try {
      const balanceData = await getBalance(shop.id);
      console.log("Fetched balance data:", balanceData);
      setBalances(balanceData || []);
    } catch (err) {
      console.error("Failed to fetch balance:", err);
    }
  };

  const formatAmount = (amount: bigint | number, currency: string = "EUR") => {
    const numAmount = typeof amount === "bigint" ? Number(amount) : amount;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(numAmount / 100);
  };

  const formatDate = (timestamp: bigint | number) => {
    const numTimestamp = typeof timestamp === "bigint" ? Number(timestamp) : timestamp;
    return new Date(numTimestamp * 1000).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getTotalFees = (transaction: BalanceTransaction) => {
    return typeof transaction.fee === "bigint" ? Number(transaction.fee) : transaction.fee;
  };

  const handleNextPage = () => {
    if (transactions.length > 0) {
      const lastTransactionId = transactions[transactions.length - 1].id;
      setPreviousCursors([...previousCursors, cursor || ""]);
      setCursor(lastTransactionId);
      fetchTransactions(lastTransactionId);
    }
  };

  const handlePreviousPage = () => {
    if (previousCursors.length > 0) {
      const newPreviousCursors = [...previousCursors];
      const prevCursor = newPreviousCursors.pop();
      setPreviousCursors(newPreviousCursors);
      setCursor(prevCursor || null);

      if (prevCursor) {
        fetchTransactions(undefined, prevCursor);
      } else {
        fetchTransactions();
      }
    }
  };

  const handleExport = async (startDate: Date | null, endDate: Date | null) => {
    if (!shop?.id) return;

    try {
      setIsExporting(true);
      const response = await exportBalances(
        shop.id,
        startDate || undefined,
        endDate || undefined,
        ExportFormat.CSV
      );

      // Create blob and download
      const blob = new Blob([response.data], { type: response.contentType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to export:', err);
      // You might want to show an error toast here
    } finally {
      setIsExporting(false);
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="space-y-4">
          <div className="h-8 bg-gray-200 rounded animate-pulse" />
          <div className="h-64 bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <h2 className="text-lg font-semibold text-red-600 mb-2">Error</h2>
          <p className="text-gray-600">{error}</p>
          <Button onClick={() => fetchTransactions()} className="mt-4" variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Finance</h1>
          <p className="text-gray-600">View your balance transactions and fees</p>
        </div>
        <ExportDialog onExport={handleExport} isLoading={isExporting} />
      </div>

      {/* Balance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {balances.map((balance) => (
          <div key={balance.currency}>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Balance</h3>
            <div className="space-y-0.5">
              <div>
                <p className="text-2xl font-bold">{formatAmount(balance.available, balance.currency)}</p>
              </div>
              {balance.pending > 0 && (
                <div>
                  <p className="text-sm text-gray-500">
                    {formatAmount(balance.pending, balance.currency)} incoming
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Transactions Table */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Balance Transactions</h2>
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No transactions found</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Fees</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Available On</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-medium">
                      {formatAmount(transaction.amount, transaction.currency)}
                    </TableCell>
                    <TableCell className="text-red-600">
                      -{formatAmount(getTotalFees(transaction), transaction.currency)}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatAmount(transaction.net, transaction.currency)}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="font-medium text-sm">{transaction.description || "Transaction"}</p>
                        <p className="text-xs text-gray-500">
                          <span className="capitalize">{transaction.type}</span> • {transaction.status}
                          {transaction.source && ` • ${transaction.source}`}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">{formatDate(transaction.created)}</TableCell>
                    <TableCell className="text-sm text-gray-600">{formatDate(transaction.availableOn)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                variant="outline"
                onClick={handlePreviousPage}
                disabled={previousCursors.length === 0}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <span className="text-sm text-gray-500">Showing {transactions.length} transactions</span>

              <Button
                variant="outline"
                onClick={handleNextPage}
                disabled={!hasMore}
                className="flex items-center gap-2"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

