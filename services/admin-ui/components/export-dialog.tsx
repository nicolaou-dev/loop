"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Download } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths, subWeeks, startOfDay, endOfDay } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

interface ExportDialogProps {
  onExport: (startDate: Date | null, endDate: Date | null) => void;
  isLoading?: boolean;
}

export function ExportDialog({ onExport, isLoading }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [dateRange, setDateRange] = useState("all");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const getDateRange = () => {
    const timeZone = "Europe/Nicosia";
    const now = new Date();
    const nowInCyprus = toZonedTime(now, timeZone);

    switch (dateRange) {
      case "today":
        const todayStart = startOfDay(nowInCyprus);
        const todayEnd = endOfDay(nowInCyprus);
        return {
          start: fromZonedTime(todayStart, timeZone),
          end: fromZonedTime(todayEnd, timeZone),
        };
      case "current-month":
        const currentMonthStart = startOfMonth(nowInCyprus);
        const currentMonthEnd = endOfMonth(nowInCyprus);
        return {
          start: fromZonedTime(currentMonthStart, timeZone),
          end: fromZonedTime(currentMonthEnd, timeZone),
        };
      case "last-4-weeks":
        const fourWeeksAgo = subWeeks(nowInCyprus, 4);
        return {
          start: fromZonedTime(startOfDay(fourWeeksAgo), timeZone),
          end: fromZonedTime(endOfDay(nowInCyprus), timeZone),
        };
      case "last-month":
        const lastMonthInCyprus = subMonths(nowInCyprus, 1);
        const lastMonthStart = startOfMonth(lastMonthInCyprus);
        const lastMonthEnd = endOfMonth(lastMonthInCyprus);
        return {
          start: fromZonedTime(lastMonthStart, timeZone),
          end: fromZonedTime(lastMonthEnd, timeZone),
        };
      case "custom":
        return {
          start: customStartDate ? fromZonedTime(startOfDay(new Date(customStartDate)), timeZone) : null,
          end: customEndDate ? fromZonedTime(endOfDay(new Date(customEndDate)), timeZone) : null,
        };
      case "all":
      default:
        return {
          start: null,
          end: null,
        };
    }
  };

  const getDateRangeLabel = () => {
    const timeZone = "Europe/Nicosia";
    const now = new Date();
    const nowInCyprus = toZonedTime(now, timeZone);

    switch (dateRange) {
      case "today":
        return format(nowInCyprus, "MMM d");
      case "current-month":
        return `${format(startOfMonth(nowInCyprus), "MMM d")} - ${format(endOfMonth(nowInCyprus), "MMM d")}`;
      case "last-4-weeks":
        return `${format(subWeeks(nowInCyprus, 4), "MMM d")} - ${format(nowInCyprus, "MMM d")}`;
      case "last-month":
        const lastMonthInCyprus = subMonths(nowInCyprus, 1);
        return `${format(startOfMonth(lastMonthInCyprus), "MMM d")} - ${format(endOfMonth(lastMonthInCyprus), "MMM d")}`;
      case "custom":
        return "Custom range";
      case "all":
      default:
        return "All time";
    }
  };

  const handleExport = () => {
    const { start, end } = getDateRange();
    onExport(start, end);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Export Balance Transactions</DialogTitle>
          <DialogDescription>Choose a date range to export your balance transactions as CSV.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-3">
            <Label htmlFor="date-range">Date Range</Label>
            <RadioGroup value={dateRange} onValueChange={setDateRange}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="today" id="today" />
                <Label htmlFor="today">Today ({format(toZonedTime(new Date(), "Europe/Nicosia"), "MMM d")})</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="current-month" id="current-month" />
                <Label htmlFor="current-month">
                  Current Month ({format(startOfMonth(toZonedTime(new Date(), "Europe/Nicosia")), "MMM d")} - {format(endOfMonth(toZonedTime(new Date(), "Europe/Nicosia")), "MMM d")}
                  )
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="last-4-weeks" id="last-4-weeks" />
                <Label htmlFor="last-4-weeks">
                  Last 4 weeks ({format(subWeeks(toZonedTime(new Date(), "Europe/Nicosia"), 4), "MMM d")} - {format(toZonedTime(new Date(), "Europe/Nicosia"), "MMM d")})
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="last-month" id="last-month" />
                <Label htmlFor="last-month">
                  Last month ({format(startOfMonth(subMonths(toZonedTime(new Date(), "Europe/Nicosia"), 1)), "MMM d")} -{" "}
                  {format(endOfMonth(subMonths(toZonedTime(new Date(), "Europe/Nicosia"), 1)), "MMM d")})
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="all" />
                <Label htmlFor="all">All</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="custom" id="custom" />
                <Label htmlFor="custom">Custom</Label>
              </div>
            </RadioGroup>
          </div>

          {dateRange === "custom" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-date">Start Date</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end-date">End Date</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleExport} disabled={isLoading}>
            {isLoading ? "Exporting..." : "Export CSV"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

