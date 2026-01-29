"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, XCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { DriverShortageWithRelations } from "@/types";

const statusColors: Record<string, "default" | "success" | "warning" | "info"> = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  CLOSED: "success",
};

const verificationColors: Record<string, "default" | "success" | "warning" | "info"> = {
  PENDING: "default",
  SOURCED_BY_CITYFLO: "success",
  SOURCED_BY_OPERATOR: "info",
  OLD_ONBOARDED_DRIVER: "warning",
  REPLACEMENT_PROVIDED: "success",
};

export default function ShortagesPage() {
  const [shortages, setShortages] = useState<DriverShortageWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    busNo: "",
    regNumber: "",
    business: "",
    type: "",
    hub: "",
    operator: "",
    oldDriverName: "",
    oldDriverContact: "",
    reasonForLeaving: "",
  });

  const fetchShortages = async () => {
    try {
      const res = await fetch("/api/shortages");
      const data = await res.json();
      if (data.success) {
        setShortages(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch shortages:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShortages();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/shortages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setIsDialogOpen(false);
        setFormData({
          busNo: "",
          regNumber: "",
          business: "",
          type: "",
          hub: "",
          operator: "",
          oldDriverName: "",
          oldDriverContact: "",
          reasonForLeaving: "",
        });
        fetchShortages();
      }
    } catch (error) {
      console.error("Failed to create shortage:", error);
    }
  };

  const handleClose = async (shortageId: string) => {
    try {
      const res = await fetch(`/api/shortages/${shortageId}/close`, {
        method: "PUT",
      });
      const data = await res.json();
      if (data.success) {
        fetchShortages();
      }
    } catch (error) {
      console.error("Failed to close shortage:", error);
    }
  };

  const columns: ColumnDef<DriverShortageWithRelations>[] = [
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
      accessorKey: "hub",
      header: "Hub",
      cell: ({ row }) => row.original.hub || "-",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={statusColors[row.original.status] || "default"}>
          {row.original.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      accessorKey: "verificationStatus",
      header: "Verification",
      cell: ({ row }) => (
        <Badge variant={verificationColors[row.original.verificationStatus] || "default"}>
          {row.original.verificationStatus.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      accessorKey: "oldDriverName",
      header: "Old Driver",
      cell: ({ row }) =>
        row.original.oldDriver?.name || row.original.oldDriverName || "-",
    },
    {
      accessorKey: "newDriverName",
      header: "New Driver",
      cell: ({ row }) =>
        row.original.newDriver?.name || row.original.newDriverName || "-",
    },
    {
      accessorKey: "operator",
      header: "Operator",
      cell: ({ row }) => row.original.operator || "-",
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const shortage = row.original;
        if (shortage.status !== "CLOSED") {
          return (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleClose(shortage.id)}
            >
              <XCircle className="mr-1 h-3 w-3" />
              Close
            </Button>
          );
        }
        return null;
      },
    },
  ];

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Driver Shortages</h1>
          <p className="text-muted-foreground">Manage driver shortages and replacements</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Report Shortage
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Report Driver Shortage</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="busNo">Bus No</Label>
                  <Input
                    id="busNo"
                    value={formData.busNo}
                    onChange={(e) =>
                      setFormData({ ...formData, busNo: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="regNumber">Reg Number</Label>
                  <Input
                    id="regNumber"
                    value={formData.regNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, regNumber: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="business">Business</Label>
                  <Select
                    value={formData.business}
                    onValueChange={(value) =>
                      setFormData({ ...formData, business: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select business" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="B2C">B2C</SelectItem>
                      <SelectItem value="B2B">B2B</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Input
                    id="type"
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="hub">Hub</Label>
                  <Input
                    id="hub"
                    value={formData.hub}
                    onChange={(e) =>
                      setFormData({ ...formData, hub: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="operator">Operator</Label>
                  <Input
                    id="operator"
                    value={formData.operator}
                    onChange={(e) =>
                      setFormData({ ...formData, operator: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="oldDriverName">Old Driver Name</Label>
                  <Input
                    id="oldDriverName"
                    value={formData.oldDriverName}
                    onChange={(e) =>
                      setFormData({ ...formData, oldDriverName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="oldDriverContact">Old Driver Contact</Label>
                  <Input
                    id="oldDriverContact"
                    value={formData.oldDriverContact}
                    onChange={(e) =>
                      setFormData({ ...formData, oldDriverContact: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="reasonForLeaving">Reason for Leaving</Label>
                <Input
                  id="reasonForLeaving"
                  value={formData.reasonForLeaving}
                  onChange={(e) =>
                    setFormData({ ...formData, reasonForLeaving: e.target.value })
                  }
                />
              </div>
              <Button type="submit" className="w-full">
                Report Shortage
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        columns={columns}
        data={shortages}
        searchKey="busNo"
        searchPlaceholder="Search by bus number..."
      />
    </div>
  );
}
