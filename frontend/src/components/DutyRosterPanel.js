import { useState, useEffect } from 'react';
import { Clock, X, Plus, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import axios from 'axios';
import { toast } from 'sonner';
import { format, isAfter, isBefore, addMinutes } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DutyRosterPanel({ onClose, onCreateSchedule, userRole }) {
  const [schedules, setSchedules] = useState([]);
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [schedulesRes, violationsRes] = await Promise.all([
        axios.get(`${API}/duty-schedules`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/duty-violations`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setSchedules(schedulesRes.data);
      setViolations(violationsRes.data);
    } catch (error) {
      toast.error('Failed to fetch duty data');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (scheduleId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/duty-schedules/${scheduleId}/check-in`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Checked in successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to check in');
    }
  };

  const handleCheckOut = async (scheduleId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/duty-schedules/${scheduleId}/check-out`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Checked out successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to check out');
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/duty-schedules/${scheduleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSchedules(schedules.filter(s => s.id !== scheduleId));
      toast.success('Schedule deleted');
    } catch (error) {
      toast.error('Failed to delete schedule');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-info/20 text-info';
      case 'on_duty':
        return 'bg-success/20 text-success';
      case 'completed':
        return 'bg-muted text-muted-foreground';
      case 'missed':
        return 'bg-danger/20 text-danger';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const isLate = (schedule) => {
    if (schedule.status !== 'scheduled') return false;
    const startTime = new Date(schedule.start_time);
    const now = new Date();
    return isAfter(now, addMinutes(startTime, 15));
  };

  const filteredSchedules = schedules.filter(schedule => {
    if (filter === 'all') return true;
    if (filter === 'active') return schedule.status === 'on_duty';
    if (filter === 'upcoming') return schedule.status === 'scheduled';
    if (filter === 'violations') return violations.some(v => v.duty_id === schedule.id);
    return schedule.status === filter;
  });

  const canModify = userRole === 'admin' || userRole === 'manager';

  return (
    <div className="h-full flex flex-col bg-background border-l border-border" data-testid="duty-roster-panel">
      <div className="p-4 border-b border-border flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-heading font-semibold text-foreground">Duty Roster</h2>
          {violations.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-danger text-white text-xs font-mono">
              {violations.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {canModify && (
            <Button
              data-testid="create-schedule-button"
              onClick={onCreateSchedule}
              size="sm"
              className="gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              New Schedule
            </Button>
          )}
          <button
            data-testid="close-duty-roster"
            onClick={onClose}
            className="p-1 hover:bg-accent rounded transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="p-4 border-b border-border flex gap-2 overflow-x-auto">
        {['all', 'upcoming', 'active', 'violations', 'completed'].map((status) => (
          <button
            key={status}
            data-testid={`filter-${status}`}
            onClick={() => setFilter(status)}
            className={`px-3 py-1 rounded text-sm font-body whitespace-nowrap transition-colors ${
              filter === status
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="text-center text-muted-foreground py-8">Loading schedules...</div>
        ) : filteredSchedules.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No {filter !== 'all' ? filter : ''} schedules found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSchedules.map((schedule) => {
              const scheduleViolations = violations.filter(v => v.duty_id === schedule.id);
              const late = isLate(schedule);
              
              return (
                <div
                  key={schedule.id}
                  data-testid={`schedule-item-${schedule.id}`}
                  className={`p-4 border rounded-lg transition-colors ${
                    late || scheduleViolations.length > 0
                      ? 'border-danger/50 bg-danger/5'
                      : 'border-border bg-card hover:border-primary/30'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="text-sm font-heading font-semibold text-foreground">
                        {schedule.shift_name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">{schedule.personnel_name}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase ${getStatusColor(schedule.status)}`}>
                      {schedule.status === 'on_duty' ? 'ON DUTY' : schedule.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground mb-3 space-y-1">
                    <p className="font-mono">
                      {format(new Date(schedule.start_time), 'MMM dd, HH:mm')} - {format(new Date(schedule.end_time), 'HH:mm')}
                    </p>
                    {schedule.checked_in_at && (
                      <p className="text-success flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Checked in: {format(new Date(schedule.checked_in_at), 'HH:mm')}
                      </p>
                    )}
                    {schedule.checked_out_at && (
                      <p className="text-foreground flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Checked out: {format(new Date(schedule.checked_out_at), 'HH:mm')}
                      </p>
                    )}
                    {late && (
                      <p className="text-danger flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        Late check-in
                      </p>
                    )}
                  </div>

                  {scheduleViolations.length > 0 && (
                    <div className="mb-3 p-2 bg-danger/10 border border-danger/30 rounded">
                      <p className="text-xs text-danger font-semibold mb-1">Violations:</p>
                      {scheduleViolations.map(v => (
                        <p key={v.id} className="text-xs text-danger">{v.description}</p>
                      ))}
                    </div>
                  )}

                  {schedule.notes && (
                    <p className="text-xs text-muted-foreground mb-3 italic">{schedule.notes}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {schedule.status === 'scheduled' && !late && (
                      <Button
                        data-testid={`checkin-${schedule.id}`}
                        onClick={() => handleCheckIn(schedule.id)}
                        size="sm"
                        variant="outline"
                        className="text-xs h-7"
                      >
                        Check In
                      </Button>
                    )}
                    {schedule.status === 'on_duty' && (
                      <Button
                        data-testid={`checkout-${schedule.id}`}
                        onClick={() => handleCheckOut(schedule.id)}
                        size="sm"
                        variant="outline"
                        className="text-xs h-7"
                      >
                        Check Out
                      </Button>
                    )}
                    {canModify && userRole === 'admin' && schedule.status !== 'completed' && (
                      <Button
                        data-testid={`delete-schedule-${schedule.id}`}
                        onClick={() => {
                          if (window.confirm('Delete this schedule?')) {
                            handleDeleteSchedule(schedule.id);
                          }
                        }}
                        size="sm"
                        variant="ghost"
                        className="text-xs h-7 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
