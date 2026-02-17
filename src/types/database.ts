export type UserRole = 'user' | 'admin' | 'superadmin';
export type Gender = 'Laki-laki' | 'Perempuan';
export type AttendanceStatus = 'hadir' | 'izin' | 'sakit';
export type LeaveType = 'izin' | 'sakit';
export type LeaveStatus = 'pending' | 'delivered' | 'approved' | 'rejected';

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
  created_at: string;
  // Joined data
  profiles?: Profile;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  attachment_url: string | null;
  status: LeaveStatus;
  delivered_by: string | null;
  delivered_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_notes: string | null;
  created_at: string;
  // Joined data
  profiles?: Profile;
  reviewer?: Profile;
  deliverer?: Profile;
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
  total_days: number;
}
