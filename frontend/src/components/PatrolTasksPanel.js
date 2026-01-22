import { useState, useEffect } from 'react';
import { ClipboardList, X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function PatrolTasksPanel({ onClose, onCreateTask, userRole }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/patrol-tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(response.data);
    } catch (error) {
      toast.error('Failed to fetch patrol tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (taskId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const updateData = { status: newStatus };
      if (newStatus === 'completed') {
        updateData.completed_at = new Date().toISOString();
      }
      
      await axios.put(`${API}/patrol-tasks/${taskId}`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setTasks(tasks.map(t => 
        t.id === taskId 
          ? { ...t, status: newStatus, completed_at: updateData.completed_at }
          : t
      ));
      toast.success(`Task marked as ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/patrol-tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(tasks.filter(t => t.id !== taskId));
      toast.success('Task deleted');
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-warning/20 text-warning';
      case 'in_progress':
        return 'bg-info/20 text-info';
      case 'completed':
        return 'bg-success/20 text-success';
      case 'cancelled':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-danger';
      case 'medium':
        return 'text-warning';
      case 'low':
        return 'text-info';
      default:
        return 'text-muted-foreground';
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const canModify = userRole === 'admin' || userRole === 'manager';

  return (
    <div className="h-full flex flex-col bg-background border-l border-border" data-testid="patrol-tasks-panel">
      <div className="p-4 border-b border-border flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-heading font-semibold text-foreground">Patrol Tasks</h2>
        </div>
        <div className="flex items-center gap-2">
          {canModify && (
            <Button
              data-testid="create-task-button"
              onClick={onCreateTask}
              size="sm"
              className="gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              New Task
            </Button>
          )}
          <button
            data-testid="close-patrol-tasks"
            onClick={onClose}
            className="p-1 hover:bg-accent rounded transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="p-4 border-b border-border flex gap-2 overflow-x-auto">
        {['all', 'pending', 'in_progress', 'completed'].map((status) => (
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
            {status.replace('_', ' ').charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
          </button>
        ))}
      </div>

      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="text-center text-muted-foreground py-8">Loading tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No {filter !== 'all' ? filter : ''} tasks found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                data-testid={`task-item-${task.id}`}
                className="p-4 border border-border rounded-lg bg-card hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-sm font-heading font-semibold text-foreground">
                    {task.task_name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mb-3">{task.description}</p>

                {task.assigned_name && (
                  <p className="text-xs text-foreground mb-2">
                    <span className="text-muted-foreground">Assigned to:</span> {task.assigned_name}
                  </p>
                )}

                <div className="text-xs text-muted-foreground mb-3">
                  <p>Checkpoints: {task.checkpoints.length}</p>
                  {task.due_date && (
                    <p>Due: {format(new Date(task.due_date), 'MMM dd, yyyy HH:mm')}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {task.status === 'pending' && (
                    <Button
                      data-testid={`start-task-${task.id}`}
                      onClick={() => handleUpdateStatus(task.id, 'in_progress')}
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                    >
                      Start
                    </Button>
                  )}
                  {task.status === 'in_progress' && (
                    <Button
                      data-testid={`complete-task-${task.id}`}
                      onClick={() => handleUpdateStatus(task.id, 'completed')}
                      size="sm"
                      variant="outline"
                      className="text-xs h-7"
                    >
                      Complete
                    </Button>
                  )}
                  {canModify && task.status !== 'completed' && (
                    <Button
                      data-testid={`cancel-task-${task.id}`}
                      onClick={() => handleUpdateStatus(task.id, 'cancelled')}
                      size="sm"
                      variant="ghost"
                      className="text-xs h-7"
                    >
                      Cancel
                    </Button>
                  )}
                  {canModify && userRole === 'admin' && (
                    <Button
                      data-testid={`delete-task-${task.id}`}
                      onClick={() => {
                        if (window.confirm('Delete this task?')) {
                          handleDeleteTask(task.id);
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
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
