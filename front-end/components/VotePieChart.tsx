'use client';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#9c6644'];

export default function VotePieChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="w-full h-96 bg-white rounded-2xl shadow-lg p-4 border border-gray-200">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            dataKey="value"
            isAnimationActive={true}
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={120}
            label={({ name, percent, value }) =>
              value > 0 ? `${name}: ${(percent * 100).toFixed(0)}%` : ''
            }
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [`${value} votos`, '']}
            contentStyle={{ backgroundColor: '#f9fafb', borderRadius: '0.5rem', borderColor: '#d1d5db' }}
          />
          <Legend
            layout="horizontal"
            verticalAlign="bottom"
            align="center"
            formatter={(value) => <span className="text-gray-700 text-sm">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
