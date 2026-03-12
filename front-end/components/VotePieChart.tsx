'use client';

import { memo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#9c6644'];

function VotePieChart({ data }: { data: { name: string; value: number }[] }) {
  const hasVotes = data.some(entry => entry.value > 0);

  return (
    <div className="w-full h-96 flex items-center justify-center">
      {hasVotes ? (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              dataKey="value"
              isAnimationActive={true}
              animationDuration={800}
              animationEasing="ease-out"
              data={data}
              cx="50%"
              cy="50%"
              outerRadius={120}
              label={({ name, percent, value }) =>
                value > 0 && typeof percent === 'number'
                  ? `${name}: ${(percent * 100).toFixed(0)}%`
                  : ''
              }
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length > 0) {
                  const { name, value } = payload[0];
                  const label = value === 1 ? 'voto' : 'votos';
                  return (
                    <div className="bg-white border border-gray-300 rounded-md px-3 py-2 shadow-sm">
                      <p className="text-sm text-gray-800">{`${name} ${value} ${label}`}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend
              layout="horizontal"
              verticalAlign="bottom"
              align="center"
              formatter={(value) => (
                <span className="text-gray-700 text-sm">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-gray-600 text-lg font-medium">Nenhum voto registado ainda.</p>
      )}
    </div>
  );
}

export default memo(VotePieChart);
