import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProductSpecification } from '@/types/database';

interface SpecificationsEditorProps {
  specifications: ProductSpecification[];
  onChange: (specs: ProductSpecification[]) => void;
}

export function SpecificationsEditor({ specifications, onChange }: SpecificationsEditorProps) {
  const addSpecification = () => {
    onChange([...specifications, { key: '', value: '' }]);
  };

  const updateSpecification = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...specifications];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const removeSpecification = (index: number) => {
    onChange(specifications.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {specifications.map((spec, index) => (
        <div key={index} className="flex gap-2">
          <Input
            placeholder="Key (e.g., Weight)"
            value={spec.key}
            onChange={(e) => updateSpecification(index, 'key', e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Value (e.g., 5kg)"
            value={spec.value}
            onChange={(e) => updateSpecification(index, 'value', e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => removeSpecification(index)}
            className="text-destructive hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={addSpecification} className="gap-2">
        <Plus className="h-4 w-4" />
        Add Specification
      </Button>
    </div>
  );
}
