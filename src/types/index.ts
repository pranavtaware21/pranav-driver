import {
  Driver,
  DriverLead,
  DriverPipeline,
  DriverShortage,
  OperatorDebitLog,
  DriverAlignment,
  User,
} from "@prisma/client";

// Extended types with relations
export type DriverWithRelations = Driver & {
  pipeline?: DriverPipeline | null;
  shortagesAsOld?: DriverShortage[];
  shortagesAsNew?: DriverShortage[];
  alignments?: DriverAlignment[];
};

export type DriverShortageWithRelations = DriverShortage & {
  oldDriver?: Driver | null;
  newDriver?: Driver | null;
  debitLogs?: OperatorDebitLog[];
};

export type DriverPipelineWithRelations = DriverPipeline & {
  driver?: Driver | null;
};

export type OperatorDebitLogWithRelations = OperatorDebitLog & {
  shortage?: DriverShortage;
};

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  count?: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// Filter types
export interface DriverFilters {
  status?: string;
  team?: string;
  origin?: string;
  search?: string;
}

export interface LeadFilters {
  status?: string;
  source?: string;
  team?: string;
  search?: string;
}

export interface PipelineFilters {
  alignmentStatus?: string;
  onboardingStatus?: string;
  team?: string;
  search?: string;
}

export interface ShortageFilters {
  status?: string;
  verificationStatus?: string;
  hub?: string;
  operator?: string;
  search?: string;
}

// Dashboard stats
export interface DashboardStats {
  totalDrivers: number;
  activeDrivers: number;
  inactiveDrivers: number;
  totalLeads: number;
  interestedLeads: number;
  pipelineCount: number;
  pendingPipeline: number;
  openShortages: number;
  closedShortages: number;
}

// Re-export Prisma types
export type {
  Driver,
  DriverLead,
  DriverPipeline,
  DriverShortage,
  OperatorDebitLog,
  DriverAlignment,
  User,
};
