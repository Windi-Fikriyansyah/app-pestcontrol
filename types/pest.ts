export interface PestInspection {
  id: string;
  client_name: string;
  location: string;
  target_pest: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed';
  technician_name: string;
  treatment_type: string;
  created_at: string;
}

export interface DashboardStats {
  totalInspections: number;
  activeTreatments: number;
  criticalAlerts: number;
  completedJobs: number;
}

