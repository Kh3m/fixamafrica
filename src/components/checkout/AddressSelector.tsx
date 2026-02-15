import { useEffect, useState } from 'react';
import { MapPin, Plus, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Link } from 'react-router-dom';

interface Address {
  id: string;
  label: string | null;
  street_address: string;
  city: string;
  state: string;
  postal_code: string | null;
  country: string;
  is_default: boolean | null;
}

interface AddressSelectorProps {
  userId: string;
  selectedAddressId: string | null;
  onSelectAddress: (address: Address | null) => void;
  onUseNewAddress: () => void;
}

export function AddressSelector({ 
  userId, 
  selectedAddressId, 
  onSelectAddress,
  onUseNewAddress 
}: AddressSelectorProps) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAddresses = async () => {
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false });
      
      setAddresses(data || []);
      setIsLoading(false);

      // Auto-select default address if none selected
      if (data && data.length > 0 && !selectedAddressId) {
        const defaultAddr = data.find(a => a.is_default) || data[0];
        onSelectAddress(defaultAddr);
      }
    };

    fetchAddresses();
  }, [userId, selectedAddressId, onSelectAddress]);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-20 bg-muted rounded-xl" />
        <div className="h-20 bg-muted rounded-xl" />
      </div>
    );
  }

  if (addresses.length === 0) {
    return (
      <div className="text-center py-6">
        <MapPin className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground mb-4">No saved addresses</p>
        <Link to="/profile">
          <Button variant="outline" size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Add Address in Profile
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <RadioGroup 
        value={selectedAddressId || ''} 
        onValueChange={(id) => {
          if (id === 'new') {
            onUseNewAddress();
          } else {
            const addr = addresses.find(a => a.id === id);
            onSelectAddress(addr || null);
          }
        }}
      >
        {addresses.map((address) => (
          <label
            key={address.id}
            className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
              selectedAddressId === address.id 
                ? 'border-primary bg-primary/5' 
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value={address.id} className="mt-1" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium">{address.label || 'Address'}</span>
                {address.is_default && (
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                    Default
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {address.street_address}, {address.city}, {address.state}
                {address.postal_code && `, ${address.postal_code}`}
              </p>
            </div>
            {selectedAddressId === address.id && (
              <Check className="h-5 w-5 text-primary shrink-0" />
            )}
          </label>
        ))}

        <label
          className={`flex items-center gap-4 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
            selectedAddressId === 'new' 
              ? 'border-primary bg-primary/5' 
              : 'border-border hover:border-primary/50'
          }`}
        >
          <RadioGroupItem value="new" />
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            <span className="font-medium">Use a different address</span>
          </div>
        </label>
      </RadioGroup>
    </div>
  );
}
