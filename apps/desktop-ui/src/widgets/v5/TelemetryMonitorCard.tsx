import React from 'react';
import { Activity, BatteryCharging, Cpu } from 'lucide-react';
import { useMochiStore } from '../../store/useMochiStore';

const ArcGauge: React.FC<{
  label: string;
  valuePct: number;
  subLabel: string;
  color: string;
}> = ({ label, valuePct, subLabel, color }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(valuePct)));
  const r = 20;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-white/5 px-2 py-2 border border-white/8">
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg viewBox="0 0 52 52" className="w-12 h-12 -rotate-90">
          <circle
            cx="26"
            cy="26"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="4.5"
          />
          <circle
            cx="26"
            cy="26"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute font-mono text-[11px] font-bold text-white tabular-nums">
          {clamped}%
        </span>
      </div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">{label}</div>
      <div className="text-[9.5px] font-mono text-slate-400 tabular-nums truncate max-w-full">
        {subLabel}
      </div>
    </div>
  );
};

export const TelemetryMonitorCard: React.FC = () => {
  const metrics = useMochiStore((s) => s.systemMetrics);
  const perf = useMochiStore((s) => s.performanceMode);
  const powerEco = useMochiStore((s) => s.powerEcoSettings);

  const cpu = metrics?.cpu_percent ?? 0;
  const ramTotal = Math.max(1, metrics?.ram_total_mb ?? 16384);
  const ramUsed = metrics?.ram_used_mb ?? 0;
  const ramPct = (ramUsed / ramTotal) * 100;
  const batt = metrics?.battery_percent ?? 100;

  const fpsLabel =
    perf === 'high_60'
      ? '60 FPS'
      : perf === 'balanced_30'
      ? '30 FPS'
      : perf === 'eco_15'
      ? '15 FPS'
      : '0 FPS';
  const ecoBadge =
    powerEco?.eco_profile === 'ultra_battery'
      ? 'Ultra Hemat'
      : powerEco?.enable_windows_eco_qos
      ? 'EcoQoS'
      : 'Perf';

  return (
    <div className="h-full w-full p-3 flex flex-col justify-between gap-2 text-slate-100">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
          <Cpu className="w-3.5 h-3.5" />
          <span>Telemetri</span>
        </span>
        <div className="flex items-center gap-1">
          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9.5px] font-bold">
            {ecoBadge}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/18 text-sky-300 font-mono text-[10px] font-bold">
            <Activity className="w-2.5 h-2.5" />
            {fpsLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <ArcGauge label="CPU" valuePct={cpu} subLabel={`${Math.round(cpu)}% load`} color="#38BDF8" />
        <ArcGauge
          label="RAM"
          valuePct={ramPct}
          subLabel={`${(ramUsed / 1024).toFixed(1)}G`}
          color="#A78BFA"
        />
        <ArcGauge
          label={metrics?.is_charging ? 'PWR+' : 'BATT'}
          valuePct={batt}
          subLabel={metrics?.battery_percent != null ? `${batt}%` : 'AC Power'}
          color={metrics?.is_charging ? '#34D399' : '#FBBF24'}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 border-t border-white/10 pt-1">
        <span className="truncate">
          Fokus: {metrics?.active_process_name || 'Desktop'}
        </span>
        {metrics?.is_charging && (
          <span className="inline-flex items-center gap-0.5 text-emerald-400 shrink-0">
            <BatteryCharging className="w-3 h-3" /> AC
          </span>
        )}
      </div>
    </div>
  );
};
