"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ColumnDef } from "@tanstack/react-table";
import { Download } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { OperatorDebitLogWithRelations } from "@/types";

const debitColors: Record<string, "default" | "success" | "warning" | "destructive"> = {
  PENDING: "default",
  DEBIT_APPLICABLE: "destructive",
  DEBIT_ALREADY_DONE: "warning",
  NO_DEBIT: "success",
};

const columns: ColumnDef<OperatorDebitLogWithRelations>[] = [
  {
    accessorKey: "logDate",
    header: "Log Date",
    cell: ({ row }) => formatDate(row.original.logDate),
  },
  {
    accessorKey: "busNo",
    header: "Bus No",
    cell: ({ row }) => row.original.busNo || "-",
  },
  {
    accessorKey: "regNumber",
    header: "Reg Number",
    cell: ({ row }) => row.original.regNumber || "-",
  },
  {
    accessorKey: "business",
    header: "Business",
    cell: ({ row }) => row.original.business || "-",
  },
  {
    accessorKey: "operator",
    header: "Operator",
    cell: ({ row }) => row.original.operator || "-",
  },
  {
    accessorKey: "currentRoute",
    header: "Route",
    cell: ({ row }) => row.original.currentRoute || "-",
  },
  {
    accessorKey: "oldDriverName",
    header: "Old Driver",
    cell: ({ row }) => row.original.oldDriverName || "-",
  },
  {
    accessorKey: "newDriverName",
    header: "New Driver",
    cell: ({ row }) => row.original.newDriverName || "-",
  },
  {
    accessorKey: "debitDecision",
    header: "Debit Decision",
    cell: ({ row }) => (
      <Badge variant={debitColors[row.original.debitDecision] || "default"}>
        {row.original.debitDecision.replace(/_/g, " ")}
      </Badge>
    ),
  },
  {
    accessorKey: "debitReason",
    header: "Reason",
    cell: ({ row }) => row.original.debitReason || "-",
  },
  {
    accessorKey: "debitAmount",
    header: "Amount",
    cell: ({ row }) =>
      row.original.debitAmount
        ? `₹${Number(row.original.debitAmount).toLocaleString()}`
        : "-",
  },
];

export default function DebitLogsPage() {
  const [logs, setLogs] = useState<OperatorDebitLogWithRelations[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/debit-logs");
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch debit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleExport = () => {
    // Convert data to CSV
    const headers = [
      "Log Date",
      "Bus No",
      "Reg Number",
      "Business",
      "Operator",
      "Route",
      "Old Driver",
      "New Driver",
      "Debit Decision",
      "Reason",
      "Amount",
    ];

    const rows = logs.map((log) => [
      formatDate(log.logDate),
      log.busNo || "",
      log.regNumber || "",
      log.business || "",
      log.operator || "",
      log.currentRoute || "",
      log.oldDriverName || "",
      log.newDriverName || "",
      log.debitDecision,
      log.debitReason || "",
      log.debitAmount ? Number(log.debitAmount).toString() : "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `debit-logs-${new Date().toISOString().split("T")[0]}.csv`);
    link.click();
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Operator Debit Logs</h1>
          <p className="text-muted-foreground">
            Audit trail of debit decisions for driver shortages
          </p>
        </div>
        <Button onClick={handleExport} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        searchKey="operator"
        searchPlaceholder="Search by operator..."
      />
    </div>
  );
}
