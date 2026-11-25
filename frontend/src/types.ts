export type UserRole = 'citizen' | 'admin' | 'officer';

export type ReportStatus =
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'in_progress'
  | 'resolved';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar_url?: string | null;
}


export interface Category {
  id: string;
  name: string;
  priority_weight: number;
}

export interface ReportLocationGeoJSON {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat]
}

export interface Report {
  id: string;
  user_id: string;
  category_id: string;
  assigned_officer_id: string | null;
  title: string;
  description: string;
  location: ReportLocationGeoJSON;
  status: ReportStatus;
  confirmation_count: number;
  priority_score: number;
  created_at: string;
  verified_at: string | null;
  resolved_at: string | null;
  category_name?: string;
  category_weight?: number;
  reporter_name?: string;
  officer_name?: string | null;
  photo_urls?: string[];
}

export interface ReportStatusHistory {
  id: string;
  report_id: string;
  status: ReportStatus;
  changed_by: string | null;
  changed_at: string;
  notes: string | null;
  changer_name?: string | null;
}

export interface AppNotification {
  id: string;
  report_id: string | null;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'status_change' | 'assignment';
  is_read: boolean;
  created_at: string;
}

export interface ReportComment {
  id: string;
  report_id: string;
  user_id: string;
  message: string;
  created_at: string;
  user_name: string;
  user_role: UserRole;
}

export interface HotspotCluster {
  cluster_id: number;
  center: { lat: number; lng: number };
  report_count: number;
  dominant_category: string;
  total_confirmations: number;
}

export interface Testimonial {
  id: string;
  name: string;
  city: string;
  role: string;
  report_type: string;
  comment: string;
  rating: number;
  resolved_time: string;
  is_active: boolean;
  created_at?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error: string | null;
  message?: string;
}
