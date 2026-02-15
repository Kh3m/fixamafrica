import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface AuditLogEntry {
  id: string;
  admin_user_id: string;
  admin_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, any> | null;
  created_at: string;
}

export function useAuditLog(filters?: {
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  return useQuery({
    queryKey: ['admin', 'audit-log', filters],
    queryFn: async () => {
      let query = supabase
        .from('admin_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (filters?.entityType && filters.entityType !== 'all') {
        query = query.eq('entity_type', filters.entityType);
      }
      if (filters?.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }
      if (filters?.dateTo) {
        query = query.lte('created_at', new Date(filters.dateTo + 'T23:59:59').toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as AuditLogEntry[];
    },
  });
}

export function useLogAdminAction() {
  const { user, profile } = useAuth();

  return async (
    action: string,
    entityType: string,
    entityId?: string,
    details?: Record<string, any>
  ) => {
    if (!user) return;

    const { error } = await supabase.from('admin_audit_log').insert({
      admin_user_id: user.id,
      admin_name: profile?.full_name || user.email || 'Unknown',
      action,
      entity_type: entityType,
      entity_id: entityId || null,
      details: details || null,
    });

    if (error) {
      console.error('Failed to log admin action:', error);
    }
  };
}
