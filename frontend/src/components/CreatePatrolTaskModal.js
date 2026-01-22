import { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function CreatePatrolTaskModal({ onClose, onTaskCreated }) {
  const [personnel, setPersonnel] = useState([]);
  const [formData, setFormData] = useState({
    task_name: '',
    description: '',
    assigned_to: '',
    priority: 'medium',
    due_date: '',
    checkpoints: []
  });
  const [newCheckpoint, setNewCheckpoint] = useState({
    name: '',
    latitude: 40.7128,
    longitude: -74.0060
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

  const handleAddCheckpoint = () => {
    if (!newCheckpoint.name) {
      toast.error('Please enter checkpoint name');
      return;
    }

    setFormData({
      ...formData,
      checkpoints: [...formData.checkpoints, { ...newCheckpoint, id: Date.now().toString() }]
    });
    setNewCheckpoint({
      name: '',
      latitude: 40.7128,
      longitude: -74.0060
    });
  };

  const handleRemoveCheckpoint = (id) => {
    setFormData({
      ...formData,
      checkpoints: formData.checkpoints.filter(cp => cp.id !== id)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.checkpoints.length === 0) {
      toast.error('Please add at least one checkpoint');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const submitData = {
        ...formData,
        assigned_to: formData.assigned_to || null,
        due_date: formData.due_date ? new Date(formData.due_date).toISOString() : null
      };

      await axios.post(`${API}/patrol-tasks`, submitData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Patrol task created successfully');
      onTaskCreated();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create task');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" style={{ zIndex: 9999 }} data-testid="create-patrol-task-modal">
      <div className="bg-zinc-900 border-2 border-primary/50 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl">
        <div className="p-6 border-b border-border flex items-center justify-between flex-shrink-0 bg-zinc-900">
          <h2 className="text-xl font-heading font-semibold text-foreground">Create Patrol Task</h2>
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
              <Label htmlFor="task_name" className="text-foreground">Task Name</Label>
              <Input
                id="task_name"
                data-testid="task-name-input"
                type="text"
                value={formData.task_name}
                onChange={(e) => setFormData({ ...formData, task_name: e.target.value })}
                required
                className="bg-input/50 border-transparent focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-foreground">Description</Label>
              <textarea
                id="description"
                data-testid="description-input"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                rows={3}
                className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="assigned_to" className="text-foreground">Assign To (Optional)</Label>
                <select
                  id="assigned_to"
                  data-testid="assigned-to-select"
                  value={formData.assigned_to}
                  onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                  className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
                >
                  <option value="">Unassigned</option>
                  {personnel.map(p => (
                    <option key={p.id} value={p.id}>{p.name} - {p.employee_id}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority" className="text-foreground">Priority</Label>
                <select
                  id="priority"
                  data-testid="priority-select"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="due_date" className="text-foreground">Due Date (Optional)</Label>
              <Input
                id="due_date"
                data-testid="due-date-input"
                type="datetime-local"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="bg-input/50 border-transparent focus:border-primary"
              />
            </div>

            <div className="border-t border-border pt-4">
              <Label className="text-foreground mb-3 block">Checkpoints</Label>
              
              <div className="space-y-3 mb-3">
                {formData.checkpoints.map((cp) => (
                  <div key={cp.id} className="flex items-center gap-2 p-2 bg-muted rounded">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">{cp.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {cp.latitude.toFixed(6)}, {cp.longitude.toFixed(6)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCheckpoint(cp.id)}
                      className="p-1 hover:bg-destructive/20 rounded"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 p-3 border border-border rounded">
                <Input
                  data-testid="checkpoint-name-input"
                  type="text"
                  placeholder="Checkpoint name"
                  value={newCheckpoint.name}
                  onChange={(e) => setNewCheckpoint({ ...newCheckpoint, name: e.target.value })}
                  className="bg-input/50 border-transparent focus:border-primary"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    data-testid="checkpoint-lat-input"
                    type="number"
                    step="any"
                    placeholder="Latitude"
                    value={newCheckpoint.latitude}
                    onChange={(e) => setNewCheckpoint({ ...newCheckpoint, latitude: parseFloat(e.target.value) })}
                    className="bg-input/50 border-transparent focus:border-primary"
                  />
                  <Input
                    data-testid="checkpoint-lng-input"
                    type="number"
                    step="any"
                    placeholder="Longitude"
                    value={newCheckpoint.longitude}
                    onChange={(e) => setNewCheckpoint({ ...newCheckpoint, longitude: parseFloat(e.target.value) })}
                    className="bg-input/50 border-transparent focus:border-primary"
                  />
                </div>
                <Button
                  data-testid="add-checkpoint-button"
                  type="button"
                  onClick={handleAddCheckpoint}
                  variant="outline"
                  size="sm"
                  className="w-full gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Add Checkpoint
                </Button>
              </div>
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
                data-testid="submit-task"
                type="submit"
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Create Task
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
