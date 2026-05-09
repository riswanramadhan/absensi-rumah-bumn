export type UserRole = 'peserta_magang' | 'administrator_sistem' | 'pimpinan_sistem';
export type Gender = 'Laki-laki' | 'Perempuan';
export type AttendanceStatus = 'hadir' | 'izin' | 'sakit' | 'tanpa_keterangan';
export type LeaveType = 'izin' | 'sakit';
export type LeaveStatus = 'pending_verifikasi' | 'hold' | 'verified' | 'approved' | 'rejected';
export type LeaveRequestMode = 'date_range' | 'partial_day';

export type NotificationType = 'leave_submitted' | 'leave_approved' | 'leave_rejected' | 'leave_hold' | 'leave_verified';

export interface Profile {
  id: string;
  full_name: string;
  username: string;
  university: string;
  semester: number;
  major: string;
  birth_place: string;
  birth_date: string;
  gender: Gender;
  phone: string;
  address: string;
  division: string;
  position: string;
  role: UserRole;
  avatar_url: string | null;
  instagram_username: string | null;
  password_changed_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Attendance {
  id: string;
  user_id: string;
  date: string;
  check_in_time: string | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  check_in_photo: string | null;
  check_out_time: string | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;
  check_out_photo: string | null;
  status: AttendanceStatus;
  is_late?: boolean | null;
  late_minutes?: number | null;
  auto_marked: boolean | null;
  marked_at: string | null;
  created_at: string;
  // Joined data
  profiles?: Profile;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  type: LeaveType;
  request_mode: LeaveRequestMode;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  duration_minutes: number | null;
  affects_attendance: boolean;
  proof_latitude: number | null;
  proof_longitude: number | null;
  proof_accuracy: number | null;
  proof_captured_at: string | null;
  reason: string;
  attachment_url: string | null;
  status: LeaveStatus;
  hold_note: string | null;
  hold_by: string | null;
  hold_at: string | null;
  verified_by: string | null;
  verified_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  admin_notes: string | null;
  reviewer_notes: string | null;
  is_edited: boolean | null;
  edit_history: Record<string, unknown>[] | null;
  edited_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  // Joined data
  profiles?: Profile;
  reviewer?: Profile;
  hold_by_profile?: Profile;
  verified_by_profile?: Profile;
  approved_by_profile?: Profile;
  rejected_by_profile?: Profile;
}

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface DistanceResult {
  valid: boolean;
  distance: number;
}

export interface AttendanceStats {
  total_hadir: number;
  total_izin: number;
  total_sakit: number;
  total_tanpa_keterangan: number;
  total_days: number;
}
