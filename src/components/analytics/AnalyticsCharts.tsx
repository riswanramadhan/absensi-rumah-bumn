"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const COLORS = ['#2563eb', '#f59e0b', '#ef4444', '#6b7280', '#8b5cf6', '#10b981'];

interface DailyData {
  day: string;
  hadir: number;
  izin: number;
  sakit: number;
}

interface DivisionData {
  name: string;
  fullName: string;
  total: number;
  hadir: number;
  izin: number;
  sakit: number;
}

interface StatusData {
  name: string;
  value: number;
}

interface TopPerformer {
  name: string;
  division: string;
  hadir: number;
}

interface AnalyticsChartsProps {
  dailyData: DailyData[];
  divisionData: DivisionData[];
  statusSummary: StatusData[];
  topPerformers: TopPerformer[];
}

export default function AnalyticsCharts({
  dailyData,
  divisionData,
  statusSummary,
  topPerformers,
}: AnalyticsChartsProps) {
  return (
    <>
      {/* Daily Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Tren Kehadiran Harian</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="hadir" stroke="#2563eb" name="Hadir" strokeWidth={2} />
                <Line type="monotone" dataKey="izin" stroke="#f59e0b" name="Izin" strokeWidth={2} />
                <Line type="monotone" dataKey="sakit" stroke="#ef4444" name="Sakit" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Pie */}
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusSummary}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                    }
                  >
                    {statusSummary.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Performers */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Kehadiran</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topPerformers.map((p, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.division}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{p.hadir} hari</p>
                  </div>
                </div>
              ))}
              {topPerformers.length === 0 && (
                <p className="text-center text-muted-foreground py-8">Belum ada data</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Per Division */}
      <Card>
        <CardHeader>
          <CardTitle>Kehadiran per Divisi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divisionData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" fontSize={12} />
                <YAxis type="category" dataKey="name" width={110} fontSize={11} />
                <Tooltip
                  labelFormatter={(label) => {
                    const item = divisionData.find((d) => d.name === label);
                    return item?.fullName || label;
                  }}
                />
                <Legend />
                <Bar dataKey="hadir" fill="#2563eb" name="Hadir" stackId="a" />
                <Bar dataKey="izin" fill="#f59e0b" name="Izin" stackId="a" />
                <Bar dataKey="sakit" fill="#ef4444" name="Sakit" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
