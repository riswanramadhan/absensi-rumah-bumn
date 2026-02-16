"use client"

import { use } from 'react';
import { AttendanceButton } from '@/components/attendance/AttendanceButton';

export default function AttendanceTypePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = use(params);
  const attendanceType = type === 'check-out' ? 'check-out' : 'check-in';

  return <AttendanceButton type={attendanceType} />;
}
