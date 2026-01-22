import { X, MapPin, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

export default function PersonnelDetails({ personnel, onClose, onDelete, userRole }) {
  const canDelete = userRole === 'admin';

  return (
    <div className="h-full flex flex-col" data-testid="personnel-details">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="text-lg font-heading font-semibold text-foreground">Details</h2>
        <button
          data-testid="close-details"
          onClick={onClose}
          className="p-1 hover:bg-accent rounded transition-colors"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          <div className="text-center pb-4 border-b border-border">
            <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-heading font-bold text-primary">
                {personnel.name.charAt(0)}
              </span>
            </div>
            <h3 className="text-xl font-heading font-semibold text-foreground mb-1">
              {personnel.name}
            </h3>
            <p className="text-sm font-mono text-muted-foreground">{personnel.employee_id}</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Department
              </label>
              <p className="text-sm text-foreground">{personnel.department}</p>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Role
              </label>
              <p className="text-sm text-foreground capitalize">{personnel.role}</p>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Status
              </label>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  personnel.status === 'active' ? 'bg-success animate-pulse' : 'bg-muted-foreground'
                }`}></div>
                <span className="text-sm text-foreground capitalize">{personnel.status}</span>
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Floor
              </label>
              <p className="text-sm text-foreground">Floor {personnel.floor}</p>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Current Location
              </label>
              <div className="flex items-start gap-2 p-2 bg-muted/50 rounded">
                <MapPin className="w-4 h-4 text-primary mt-0.5" />
                <div className="font-mono text-xs text-foreground">
                  <div>Lat: {personnel.latitude.toFixed(6)}</div>
                  <div>Lng: {personnel.longitude.toFixed(6)}</div>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">
                Last Updated
              </label>
              <p className="text-sm text-foreground">
                {format(new Date(personnel.last_updated), 'MMM dd, yyyy HH:mm:ss')}
              </p>
            </div>
          </div>

          {canDelete && (
            <div className="pt-4 border-t border-border">
              <Button
                data-testid="delete-personnel-button"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete ${personnel.name}?`)) {
                    onDelete(personnel.id);
                  }
                }}
                variant="destructive"
                className="w-full gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Personnel
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
