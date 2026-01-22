import { Users, Shield, Activity } from 'lucide-react';

export default function StatsCards({ personnel, zones }) {
  const activeCount = personnel.filter(p => p.status === 'active').length;

  return (
    <div className="flex gap-4" data-testid="stats-cards">
      <div className="flex items-center gap-3 px-4 py-2 border border-border rounded-lg bg-card">
        <Users className="w-5 h-5 text-primary" />
        <div>
          <p className="text-xs text-muted-foreground">Total Personnel</p>
          <p className="text-lg font-heading font-bold text-foreground">{personnel.length}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 px-4 py-2 border border-border rounded-lg bg-card">
        <Activity className="w-5 h-5 text-success" />
        <div>
          <p className="text-xs text-muted-foreground">Active Now</p>
          <p className="text-lg font-heading font-bold text-foreground">{activeCount}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 px-4 py-2 border border-border rounded-lg bg-card">
        <Shield className="w-5 h-5 text-info" />
        <div>
          <p className="text-xs text-muted-foreground">Zones</p>
          <p className="text-lg font-heading font-bold text-foreground">{zones.length}</p>
        </div>
      </div>
    </div>
  );
}
