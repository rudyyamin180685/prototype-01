import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AddZoneModal({ onClose, onAdd }) {
  const [formData, setFormData] = useState({
    name: '',
    zone_type: 'safe',
    floor: 1,
    coordinates: []
  });
  const [coordInput, setCoordInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    let coordinates = [];
    if (coordInput.trim()) {
      try {
        coordinates = JSON.parse(coordInput);
      } catch (err) {
        alert('Invalid coordinates format. Use: [[lat1, lng1], [lat2, lng2], ...]');
        return;
      }
    } else {
      coordinates = [
        [40.7128, -74.0060],
        [40.7138, -74.0060],
        [40.7138, -74.0050],
        [40.7128, -74.0050]
      ];
    }

    onAdd({ ...formData, coordinates });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" style={{ zIndex: 9999 }} data-testid="add-zone-modal">
      <div className="bg-zinc-900 border-2 border-primary/50 rounded-lg max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl">
        <div className="p-6 border-b border-border flex items-center justify-between flex-shrink-0 bg-zinc-900">
          <h2 className="text-xl font-heading font-semibold text-foreground">Add Zone</h2>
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
            <Label htmlFor="zone-name" className="text-foreground">Zone Name</Label>
            <Input
              id="zone-name"
              data-testid="zone-name-input"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="zone-type" className="text-foreground">Zone Type</Label>
            <select
              id="zone-type"
              data-testid="zone-type-select"
              value={formData.zone_type}
              onChange={(e) => setFormData({ ...formData, zone_type: e.target.value })}
              className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground"
            >
              <option value="safe">Safe Zone</option>
              <option value="restricted">Restricted Zone</option>
              <option value="danger">Danger Zone</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="zone-floor" className="text-foreground">Floor</Label>
            <Input
              id="zone-floor"
              data-testid="zone-floor-input"
              type="number"
              value={formData.floor}
              onChange={(e) => setFormData({ ...formData, floor: parseInt(e.target.value) })}
              required
              className="bg-input/50 border-transparent focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="coordinates" className="text-foreground">Coordinates (Optional)</Label>
            <textarea
              id="coordinates"
              data-testid="coordinates-input"
              value={coordInput}
              onChange={(e) => setCoordInput(e.target.value)}
              placeholder="[[40.7128, -74.0060], [40.7138, -74.0060], ...]"
              rows={3}
              className="w-full p-2 rounded-md bg-input/50 border-transparent focus:border-primary focus:ring-1 focus:ring-primary text-foreground font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">Leave empty to use default coordinates</p>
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
              data-testid="submit-zone"
              type="submit"
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Add Zone
            </Button>
          </div>
          </div>
        </form>
      </div>
    </div>
  );
}
