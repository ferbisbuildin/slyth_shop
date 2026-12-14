import { cache } from 'react';
import { createServiceClient } from './supabase/server';
import { getVerifiedUser } from './supabase/ssr';

/**
 * The admin gate. Call at the top of every admin Route Handler, Server Action,
 * and /admin Server Component.
 *
 * This runs *in addition to* the middleware check, not instead of it. The
 * middleware is a convenience that redirects browsers; this is the actual
 * authorization boundary.
 *
 * Zero-trust verification:
 * 1. Authenticates session cryptographically via auth.getUser().
 * 2. Queries public.profiles via service-role client to verify is_admin === true
 *    directly from database state, immune to client cookie tampering.
 */
export class AdminAuthError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AdminAuthError';
    this.status = status;
  }
}

export const requireAdmin = cache(async function requireAdmin() {
  const user = await getVerifiedUser();

  if (!user) {
    throw new AdminAuthError('Not signed in.', 401);
  }

  const supabase = createServiceClient();
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    throw new AdminAuthError('Not signed in.', 401);
  }

  if (!profile.is_admin) {
    // Deliberately the same shape of message as the 401. Telling a signed-in
    // non-admin that "this exists but you may not have it" is a small
    // information leak; telling them nothing costs nothing.
    throw new AdminAuthError('Not authorized.', 403);
  }

  return profile;
});

/**
 * Reusable alias matching architectural security specification.
 */
export async function requireAdminSession() {
  return requireAdmin();
}

/**
 * Wrap an admin Route Handler so an AdminAuthError becomes the right response
 * instead of a 500.
 */
export function withAdmin(handler) {
  return async (request, context) => {
    let admin;
    try {
      admin = await requireAdmin();
    } catch (err) {
      if (err instanceof AdminAuthError) {
        return Response.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
    return handler(request, { ...context, admin });
  };
}

/**
 * Append to the audit log. Never throws into the caller: a failed audit write
 * must not roll back the action the admin actually took, but it must be loud in
 * the server logs, because an unaudited privileged action is the thing we are
 * trying to prevent.
 */
export async function audit(admin, action, { targetType = null, targetId = null, detail = null } = {}) {
  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from('admin_audit_log').insert({
      actor_id: admin.id,
      actor_email: admin.email,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      detail,
    });
    if (error) throw error;
  } catch (err) {
    console.error('[audit] FAILED TO RECORD ADMIN ACTION', {
      action,
      targetType,
      targetId,
      actor: admin?.email,
      error: err?.message ?? err,
    });
  }
}
