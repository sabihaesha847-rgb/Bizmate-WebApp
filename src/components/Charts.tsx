import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {formatBDT} from '../utils/formatters';
import type {RevenuePoint, SalesBarPoint} from '../types/business';

export function RevenueAreaChart({
  data,
  currencySymbol = '৳',
  heightClass = 'h-[220px]',
}: {
  data: RevenuePoint[];
  currencySymbol?: string;
  heightClass?: string;
}) {
  return (
    <div className={`${heightClass} w-full min-w-0`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{top: 10, right: 12, left: 0, bottom: 0}}>
          <defs>
            <linearGradient id="bizmateRevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={{stroke: '#E2E8F0'}}
            tickLine={false}
            tick={{fill: '#475569', fontSize: 12}}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={54}
            tick={{fill: '#475569', fontSize: 12}}
            tickFormatter={(v: number) => `${currencySymbol}${Math.round(v / 100000)}L`}
          />
          <Tooltip
            formatter={(value) => [formatBDT(Number(value), currencySymbol), 'Collected']}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
              fontSize: '13px',
            }}
          />
          <Area
            type="monotone"
            dataKey="collected"
            stroke="#0EA5E9"
            strokeWidth={2.5}
            fill="url(#bizmateRevGrad)"
            activeDot={{r: 5, fill: '#0EA5E9', stroke: '#FFFFFF', strokeWidth: 2}}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesBarChart({
  data,
  currencySymbol = '৳',
}: {
  data: SalesBarPoint[];
  currencySymbol?: string;
}) {
  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{top: 10, right: 12, left: 0, bottom: 0}} barGap={6}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="period"
            axisLine={{stroke: '#E2E8F0'}}
            tickLine={false}
            tick={{fill: '#475569', fontSize: 12}}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={54}
            tick={{fill: '#475569', fontSize: 12}}
            tickFormatter={(v: number) => `${currencySymbol}${(v / 100000).toFixed(1)}L`}
          />
          <Tooltip
            formatter={(value, name) => [
              formatBDT(Number(value), currencySymbol),
              name === 'actual' ? 'Actual' : 'Target',
            ]}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
              fontSize: '13px',
            }}
          />
          <Bar dataKey="actual" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={30} />
          <Bar dataKey="target" fill="#BAE6FD" radius={[4, 4, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PaymentDonutChart({
  data,
  totalCount,
}: {
  data: Array<{name: string; value: number; color: string}>;
  totalCount: number;
}) {
  return (
    <div className="relative w-[164px] h-[164px] shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={74}
            strokeWidth={0}
            startAngle={90}
            endAngle={-270}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${value} invoices`, String(name)]}
            contentStyle={{borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px'}}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[20px] font-bold text-primary-text tabular-nums leading-tight">
          {totalCount}
        </span>
        <span className="text-[12px] text-secondary-text">Invoices</span>
      </div>
    </div>
  );
}

export function BreakEvenLineChart({
  data,
  breakEvenQty,
  currencySymbol = '৳',
}: {
  data: Array<{units: number; revenue: number; cost: number}>;
  breakEvenQty: number;
  currencySymbol?: string;
}) {
  return (
    <div className="h-[200px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{top: 8, right: 12, left: 0, bottom: 0}}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="units"
            axisLine={{stroke: '#E2E8F0'}}
            tickLine={false}
            tick={{fill: '#475569', fontSize: 12}}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={58}
            tick={{fill: '#475569', fontSize: 11}}
            tickFormatter={(v: number) => `${currencySymbol}${Math.round(v / 1000)}k`}
          />
          <Tooltip
            labelFormatter={(v) => `${v} units`}
            formatter={(val, name) => [
              formatBDT(Number(val), currencySymbol),
              name === 'revenue' ? 'Revenue' : 'Total Cost',
            ]}
            contentStyle={{borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px'}}
          />
          {breakEvenQty > 0 && (
            <ReferenceLine x={breakEvenQty} stroke="#0284C7" strokeDasharray="3 3" />
          )}
          <Line type="monotone" dataKey="revenue" stroke="#16A34A" strokeWidth={2.2} dot={false} />
          <Line type="monotone" dataKey="cost" stroke="#DC2626" strokeWidth={2.2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
