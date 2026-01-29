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
import { Plus, CheckCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { DriverPipelineWithRelations } from "@/types";

const onboardingColors: Record<string, "default" | "success" | "warning" | "destructive" | "info"> = {
  PENDING: "warning",
  READY: "info",
  ONBOARDED: "success",
  DROPPED: "destructive",
};

const alignmentColors: Record<string, "default" | "success" | "info"> = {
  OPEN: "default",
  ALIGNED: "info",
  CLOSED: "success",
};

export default function PipelinePage() {
  const [pipeline, setPipeline] = useState<DriverPipelineWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    team: "",
    preferredHub: "",
    location: "",
    source: "",
  });

  const fetchPipeline = async () => {
    try {
      const res = await fetch("/api/pipeline");
      const data = await res.json();
      if (data.success) {
        setPipeline(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch pipeline:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPipeline();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setIsDialogOpen(false);
        setFormData({
          name: "",
          mobile: "",
          team: "",
          preferredHub: "",
          location: "",
          source: "",
        });
        fetchPipeline();
      }
    } catch (error) {
      console.error("Failed to create pipeline entry:", error);
    }
  };

  const handleOnboard = async (pipelineId: string) => {
    try {
      const res = await fetch(`/api/pipeline/${pipelineId}/onboard`, {
        method: "PUT",
      });
      const data = await res.json();
      if (data.success) {
        fetchPipeline();
      }
    } catch (error) {
      console.error("Failed to onboard:", error);
    }
  };

  const columns: ColumnDef<DriverPipelineWithRelations>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => row.original.driver?.name || row.original.name || "-",
    },
    {
      accessorKey: "mobile",
      header: "Mobile",
      cell: ({ row }) => row.original.driver?.mobile || row.original.mobile || "-",
    },
    {
      accessorKey: "team",
      header: "Team",
      cell: ({ row }) => row.original.team || "-",
    },
    {
      accessorKey: "preferredHub",
      header: "Preferred Hub",
      cell: ({ row }) => row.original.preferredHub || "-",
    },
    {
      accessorKey: "alignmentStatus",
      header: "Alignment",
      cell: ({ row }) => (
        <Badge variant={alignmentColors[row.original.alignmentStatus] || "default"}>
          {row.original.alignmentStatus}
        </Badge>
      ),
    },
    {
      accessorKey: "onboardingStatus",
      header: "Onboarding",
      cell: ({ row }) => (
        <Badge variant={onboardingColors[row.original.onboardingStatus] || "default"}>
          {row.original.onboardingStatus}
        </Badge>
      ),
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => row.original.source || "-",
    },
    {
      accessorKey: "entryDate",
      header: "Entry Date",
      cell: ({ row }) => formatDate(row.original.entryDate),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const entry = row.original;
        if (entry.onboardingStatus !== "ONBOARDED" && entry.onboardingStatus !== "DROPPED") {
          return (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOnboard(entry.id)}
            >
              <CheckCircle className="mr-1 h-3 w-3" />
              Onboard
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
          <h1 className="text-3xl font-bold">Onboarding Pipeline</h1>
          <p className="text-muted-foreground">Track driver onboarding progress</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add to Pipeline
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add to Pipeline</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label htmlFor="mobile">Mobile</Label>
                <Input
                  id="mobile"
                  value={formData.mobile}
                  onChange={(e) =>
                    setFormData({ ...formData, mobile: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label htmlFor="team">Team</Label>
                <Input
                  id="team"
                  value={formData.team}
                  onChange={(e) =>
                    setFormData({ ...formData, team: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="preferredHub">Preferred Hub</Label>
                <Input
                  id="preferredHub"
                  value={formData.preferredHub}
                  onChange={(e) =>
                    setFormData({ ...formData, preferredHub: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="source">Source</Label>
                <Input
                  id="source"
                  value={formData.source}
                  onChange={(e) =>
                    setFormData({ ...formData, source: e.target.value })
                  }
                />
              </div>
              <Button type="submit" className="w-full">
                Add to Pipeline
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        columns={columns}
        data={pipeline}
        searchKey="name"
        searchPlaceholder="Search pipeline..."
      />
    </div>
  );
}
