import 'server-only';

import { createServiceClient } from './supabase/server';
import { getCurrentProfile } from './supabase/ssr';

/**
 * The admin gate. Call at the top of every admin Route Handler and every
 * /admin Server Component.
 *
 * This runs *in addition to* the middleware check, not instead of it. The
 * middleware is a convenience that redirects browsers; this is the actual
 * authorization boundary. A Route Handler that trusts the middleware alone is
 * one config change away from being open: middleware matchers are easy to
 * mis-scope, and a request that reaches the handler by any other path -- an
 * internal fetch, a rewrite, a future edge case -- would sail straight through.
 *
 * Returns the admin's profile, or throws AdminAuthError.
 */
export class AdminAuthError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AdminAuthError';
    this.status = status;
  }
}

export async function requireAdmin() {
  const profile = await getCurrentProfile();

  if (!profile) {
    throw new AdminAuthError('Not signed in.', 401);
  }
  if (!profile.is_admin) {
    // Deliberately the same shape of message as the 401. Telling a signed-in
    // non-admin that "this exists but you may not have it" is a small
    // information leak; telling them nothing costs nothing.
    throw new AdminAuthError('Not authorized.', 403);
  }

  return profile;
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
