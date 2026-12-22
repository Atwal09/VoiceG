import { SetMetadata } from '@nestjs/common';

export type AppRole =
  | 'user'
  | 'host'
  | 'agent'
  | 'agency_owner'
  | 'moderator'
  | 'finance'
  | 'super_admin';

export const ROLES_KEY = 'sgp_roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
