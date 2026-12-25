import type { Action, ResourceDef, Role } from './types.js';

/** True when `role` may do `action` on this resource. Unlisted actions are open to every role. */
export function can(def: Pick<ResourceDef, 'permissions'>, action: Action, role: Role): boolean {
  const allowed = def.permissions?.[action];
  return !allowed || allowed.includes(role);
}
