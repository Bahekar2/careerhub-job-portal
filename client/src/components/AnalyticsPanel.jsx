import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from 'recharts';
import api from '../api/client';
import Spinner from './Spinner';
import { useLiveUpdates } from '../context/SocketContext';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/format';

const PALETTE = ['#0E6B5C', '#C98A00', '#3B82F6', '#DC2626', '#7C3AED', '#0891B2'];

const Stat = ({ label, value }) => (
  <div className="panel p-4">
    <p className="text-2xl font-extrabold">{value}</p>
    <p className="text-sm text-ink/60">{label}</p>
  </div>
);
const Chart = ({ title, children }) => (
  <section className="panel p-4">
    <h3 className="mb-3 text-sm font-bold">{title}</h3>
    <div className="h-64">{children}</div>
  </section>
);

function StatusPie({ data }) {
  const rows = data.map((d) => ({ ...d, label: STATUS_LABELS[d.name] || d.name }));
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={rows} dataKey="value" nameKey="label" innerRadius={50} outerRadius={85} paddingAngle={2}>
          {rows.map((r) => <Cell key={r.name} fill={STATUS_COLORS[r.name] || '#94A3B8'} />)}
        </Pie>
        <Tooltip /><Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
const Timeline = ({ data, name }) => (
  <ResponsiveContainer>
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="#12202B22" />
      <XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} />
      <Tooltip /><Line type="monotone" dataKey="value" name={name} stroke="#0E6B5C" strokeWidth={2.5} dot />
    </LineChart>
  </ResponsiveContainer>
);

export default function AnalyticsPanel() {
  const [data, setData] = useState(null);
  const { tick } = useLiveUpdates(); // refresh when a real-time event arrives

  useEffect(() => { api.get('/analytics').then((r) => setData(r.data)); }, [tick]);
  if (!data) return <Spinner />;
  const { role, totals } = data;
  const empty = !data.byStatus.length && role !== 'admin';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Object.entries(totals).map(([k, v]) => (
          <Stat key={k} label={k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())} value={v} />
        ))}
      </div>
      {empty ? (
        <p className="panel p-6 text-sm text-ink/70">Charts appear once there are applications to show.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart title="Applications by status"><StatusPie data={data.byStatus} /></Chart>
          <Chart title={role === 'admin' ? 'Jobs posted per month' : 'Applications per month'}>
            <Timeline data={data.timeline} name={role === 'admin' ? 'Jobs' : 'Applications'} />
          </Chart>
          {role === 'recruiter' && (
            <Chart title="Applications and views per job">
              <ResponsiveContainer>
                <BarChart data={data.perJob}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#12202B22" />
                  <XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip /><Legend />
                  <Bar dataKey="applications" fill="#0E6B5C" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="views" fill="#C98A00" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Chart>
          )}
          {role === 'admin' && (
            <>
              <Chart title="Users by role">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={data.usersByRole} dataKey="value" nameKey="name" outerRadius={85}>
                      {data.usersByRole.map((r, i) => <Cell key={r.name} fill={PALETTE[i % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Chart>
              <Chart title="Most requested skills">
                <ResponsiveContainer>
                  <BarChart data={data.topSkills} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#12202B22" />
                    <XAxis type="number" allowDecimals={false} fontSize={12} />
                    <YAxis type="category" dataKey="name" fontSize={12} width={90} />
                    <Tooltip /><Bar dataKey="value" name="Jobs" fill="#0E6B5C" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Chart>
            </>
          )}
        </div>
      )}
    </div>
  );
}
