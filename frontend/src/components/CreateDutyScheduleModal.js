import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function CreateDutyScheduleModal({ onClose, onScheduleCreated }) {
  const [personnel, setPersonnel] = useState([]);
  const [formData, setFormData] = useState({
    personnel_id: '',
    shift_name: '',
    start_time: '',
    end_time: '',
    notes: ''
  });

  useEffect(() => {
    fetchPersonnel();
  }, []);

  const fetchPersonnel = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/personnel`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPersonnel(response.data);
    } catch (error) {
      console.error('Failed to fetch personnel');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.personnel_id || !formData.shift_name || !formData.start_time || !formData.end_time) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const submitData = {
        ...formData,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
        notes: formData.notes || null
      };

      await axios.post(`${API}/duty-schedules`, submitData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Duty schedule created successfully');
      onScheduleCreated();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create schedule');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" style={{ zIndex: 9999 }} data-testid="create-duty-schedule-modal">
      <div className="bg-zinc-900 border-2 border-primary/50 rounded-lg max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl">
        <div className="p-6 border-b border-border flex items-center justify-between flex-shrink-0 bg-zinc-900">
          <h2 className="text-xl font-heading font-semibold text-foreground">Create Duty Schedule</h2>
          <button
            data-testid="close-modal"
            onClick={onClose}
            className="p-1 hover:bg-accent rounded transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="personnel_id" className="text-foreground">Personnel *</Label>
              <select
                id="personnel_id"
                data-testid="personnel-select"
                value={formData.personnel_id}
                onChange={(e) => setFormData({ ...formData, personnel_id: e.target.value })}
                required
                className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
              >
                <option value="">Select Personnel</option>
                {personnel.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - {p.employee_id}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="shift_name" className="text-foreground">Shift Name *</Label>
              <Input
                id="shift_name"
                data-testid="shift-name-input"
                type="text"
                placeholder="e.g., Morning Shift, Night Patrol"
                value={formData.shift_name}
                onChange={(e) => setFormData({ ...formData, shift_name: e.target.value })}
                required
                className="bg-input/50 border-transparent focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_time" className="text-foreground">Start Time *</Label>
                <Input
                  id="start_time"
                  data-testid="start-time-input"
                  type="datetime-local"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  required
                  className="bg-input/50 border-transparent focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end_time" className="text-foreground">End Time *</Label>
                <Input
                  id="end_time"
                  data-testid="end-time-input"
                  type="datetime-local"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  required
                  className="bg-input/50 border-transparent focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="text-foreground">Notes (Optional)</Label>
              <textarea
                id="notes"
                data-testid="notes-input"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                placeholder="Additional notes or instructions"
                className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
              />
            </div>

            <div className="flex gap-3 pt-4 pb-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                data-testid="submit-schedule"
                type="submit"
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Create Schedule
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
