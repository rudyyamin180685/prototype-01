import { useState, useEffect } from 'react';
import { Bell, X, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AlertsPanel({ onClose }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(response.data);
    } catch (error) {
      toast.error('Failed to fetch alerts');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (alertId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/alerts/${alertId}`, 
        { is_read: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAlerts(alerts.map(a => a.id === alertId ? { ...a, is_read: true } : a));
    } catch (error) {
      toast.error('Failed to mark alert as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/alerts/mark-all-read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(alerts.map(a => ({ ...a, is_read: true })));
      toast.success('All alerts marked as read');
    } catch (error) {
      toast.error('Failed to mark all alerts as read');
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/alerts/${alertId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(alerts.filter(a => a.id !== alertId));
      toast.success('Alert deleted');
    } catch (error) {
      toast.error('Failed to delete alert');
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="w-5 h-5 text-danger" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      case 'info':
        return <Bell className="w-5 h-5 text-info" />;
      default:
        return <CheckCircle className="w-5 h-5 text-success" />;
    }
  };

  const unreadCount = alerts.filter(a => !a.is_read).length;

  return (
    <div className="h-full flex flex-col bg-background border-l border-border" data-testid="alerts-panel">
      <div className="p-4 border-b border-border flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-heading font-semibold text-foreground">Alerts</h2>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-danger text-white text-xs font-mono">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              data-testid="mark-all-read-button"
              onClick={handleMarkAllRead}
              variant="ghost"
              size="sm"
              className="text-xs"
            >
              Mark all read
            </Button>
          )}
          <button
            data-testid="close-alerts-panel"
            onClick={onClose}
            className="p-1 hover:bg-accent rounded transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="text-center text-muted-foreground py-8">Loading alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No alerts</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                data-testid={`alert-item-${alert.id}`}
                className={`p-4 border rounded-lg transition-colors ${
                  alert.is_read
                    ? 'border-border bg-card/50'
                    : 'border-primary/30 bg-primary/5'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {getSeverityIcon(alert.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-sm font-heading font-semibold text-foreground">
                        {alert.zone_name}
                      </h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase ${
                        alert.severity === 'critical'
                          ? 'bg-danger/20 text-danger'
                          : alert.severity === 'warning'
                          ? 'bg-warning/20 text-warning'
                          : 'bg-info/20 text-info'
                      }`}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-sm text-foreground mb-2">{alert.message}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground font-mono">
                        {format(new Date(alert.timestamp), 'MMM dd, HH:mm:ss')}
                      </p>
                      <div className="flex items-center gap-2">
                        {!alert.is_read && (
                          <Button
                            data-testid={`mark-read-${alert.id}`}
                            onClick={() => handleMarkAsRead(alert.id)}
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 px-2"
                          >
                            Mark read
                          </Button>
                        )}
                        <Button
                          data-testid={`delete-alert-${alert.id}`}
                          onClick={() => handleDeleteAlert(alert.id)}
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 px-2 text-destructive hover:text-destructive"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
