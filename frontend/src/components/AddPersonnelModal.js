import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AddPersonnelModal({ onClose, onAdd }) {
  const [formData, setFormData] = useState({
    name: '',
    employee_id: '',
    department: '',
    role: '',
    latitude: 40.7128,
    longitude: -74.0060,
    floor: 1
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" style={{ zIndex: 9999 }} data-testid="add-personnel-modal">
      <div className="bg-zinc-900 border-2 border-primary/50 rounded-lg max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl">
        <div className="p-6 border-b border-border flex items-center justify-between flex-shrink-0 bg-zinc-900">
          <h2 className="text-xl font-heading font-semibold text-foreground">Add Personnel</h2>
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
            <Label htmlFor="name" className="text-foreground">Full Name</Label>
            <Input
              id="name"
              data-testid="name-input"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="employee_id" className="text-foreground">Employee ID</Label>
            <Input
              id="employee_id"
              data-testid="employee-id-input"
              type="text"
              value={formData.employee_id}
              onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="department" className="text-foreground">Department</Label>
            <Input
              id="department"
              data-testid="department-input"
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role" className="text-foreground">Role</Label>
            <Input
              id="role"
              data-testid="role-input"
              type="text"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="latitude" className="text-foreground">Latitude</Label>
              <Input
                id="latitude"
                data-testid="latitude-input"
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                required
                className="bg-input/50 border-transparent focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="longitude" className="text-foreground">Longitude</Label>
              <Input
                id="longitude"
                data-testid="longitude-input"
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                required
                className="bg-input/50 border-transparent focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="floor" className="text-foreground">Floor</Label>
            <Input
              id="floor"
              data-testid="floor-input"
              type="number"
              value={formData.floor}
              onChange={(e) => setFormData({ ...formData, floor: parseInt(e.target.value) })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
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
              data-testid="submit-personnel"
              type="submit"
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Add Personnel
            </Button>
          </div>
          </div>
        </form>
      </div>
    </div>
  );
}
