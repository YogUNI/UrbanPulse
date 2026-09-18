export type UserRole = 'citizen' | 'admin' | 'officer';

export type ReportStatus =
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'in_progress'
  | 'resolved';

export type ConfirmationType = 'confirm' | 'deny';

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  avatar_url?: string | null;
  created_at: string;
}


export interface Category {
  id: string;
  name: string;
  priority_weight: number;
  created_at: string;
}

export interface ReportLocationGeoJSON {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface Report {
  id: string;
  user_id: string;
  category_id: string;
  assigned_officer_id: string | null;
  title: string;
  description: string;
  location: ReportLocationGeoJSON | string;
  status: ReportStatus;
  confirmation_count: number;
  priority_score: number;
  created_at: string;
  verified_at: string | null;
  resolved_at: string | null;
  // Joined fields
  category_name?: string;
  reporter_name?: string;
  officer_name?: string | null;
  photo_urls?: string[];
}

export interface Confirmation {
  id: string;
  report_id: string;
  user_id: string;
  type: ConfirmationType;
  created_at: string;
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

export interface ReportPhoto {
  id: string;
  report_id: string;
  url: string;
  uploaded_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  error: string | null;
  message?: string;
}
