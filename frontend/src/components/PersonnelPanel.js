import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

export default function PersonnelPanel({ personnel, onSelectPersonnel }) {
  const [search, setSearch] = useState('');

  const filteredPersonnel = personnel.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.employee_id.toLowerCase().includes(search.toLowerCase()) ||
    p.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col" data-testid="personnel-panel">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-heading font-semibold text-foreground mb-3">Personnel</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="personnel-search"
            type="text"
            placeholder="Search personnel..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-input/50 border-transparent focus:border-primary"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filteredPersonnel.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm py-8">No personnel found</p>
        ) : (
          filteredPersonnel.map((person) => (
            <div
              key={person.id}
              data-testid={`personnel-item-${person.id}`}
              onClick={() => onSelectPersonnel(person)}
              className="w-full p-3 border border-border rounded-lg hover:border-primary/50 transition-colors duration-200 cursor-pointer bg-card"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-heading font-semibold text-foreground text-sm">{person.name}</h3>
                <div className={`w-2 h-2 rounded-full mt-1 ${
                  person.status === 'active' ? 'bg-success animate-pulse' : 'bg-muted-foreground'
                }`}></div>
              </div>
              <p className="text-xs font-mono text-muted-foreground mb-1">{person.employee_id}</p>
              <p className="text-xs text-muted-foreground">{person.department}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
