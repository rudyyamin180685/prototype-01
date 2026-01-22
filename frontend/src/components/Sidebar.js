import { MapPin, Users, LogOut, Plus, Shield, Bell, ClipboardList, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Sidebar({ user, onLogout, onAddPersonnel, onAddZone, onShowAlerts, onShowPatrolTasks, onShowDutyRoster }) {
  const canModify = user.role === 'admin' || user.role === 'manager';
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000); // Poll every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/alerts/unread/count`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  return (
    <div className="w-64 bg-background border-r border-border flex flex-col" data-testid="sidebar">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3 mb-2">
          <MapPin className="w-8 h-8 text-primary" />
          <h1 className="text-xl font-heading font-bold text-foreground">RTLS</h1>
        </div>
        <p className="text-xs text-muted-foreground">Real-Time Locating System</p>
      </div>

      <div className="flex-1 p-4">
        <div className="mb-6">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-3 font-heading">Quick Actions</h3>
          <div className="space-y-2">
            <Button
              data-testid="view-alerts-button"
              onClick={onShowAlerts}
              variant="outline"
              className="w-full justify-start gap-2 text-foreground hover:bg-accent relative"
            >
              <Bell className="w-4 h-4" />
              Alerts
              {unreadCount > 0 && (
                <span className="absolute right-2 px-1.5 py-0.5 rounded-full bg-danger text-white text-xs font-mono">
                  {unreadCount}
                </span>
              )}
            </Button>
            <Button
              data-testid="view-patrol-tasks-button"
              onClick={onShowPatrolTasks}
              variant="outline"
              className="w-full justify-start gap-2 text-foreground hover:bg-accent"
            >
              <ClipboardList className="w-4 h-4" />
              Patrol Tasks
            </Button>
            <Button
              data-testid="view-duty-roster-button"
              onClick={onShowDutyRoster}
              variant="outline"
              className="w-full justify-start gap-2 text-foreground hover:bg-accent"
            >
              <Clock className="w-4 h-4" />
              Duty Roster
            </Button>
            {canModify && (
              <>
                <Button
                  data-testid="add-personnel-button"
                  onClick={onAddPersonnel}
                  variant="outline"
                  className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                >
                  <Plus className="w-4 h-4" />
                  Add Personnel
                </Button>
                <Button
                  data-testid="add-zone-button"
                  onClick={onAddZone}
                  variant="outline"
                  className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                >
                  <Shield className="w-4 h-4" />
                  Add Zone
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="p-4 border border-border rounded-lg bg-card">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-heading font-semibold text-foreground">{user.full_name}</h3>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-1 rounded text-xs bg-primary/20 text-primary font-mono capitalize">
              {user.role}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <Button
          data-testid="logout-button"
          onClick={onLogout}
          variant="ghost"
          className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}
