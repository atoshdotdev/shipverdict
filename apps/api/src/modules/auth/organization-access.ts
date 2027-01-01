import type { OrganizationPermission } from '@shipverdict/contracts';
import { createAccessControl } from 'better-auth/plugins/access';
import type { Database } from '../../database/index.ts';

export const organizationAccess = createAccessControl({
  organization: ['read', 'update', 'delete'],
  member: ['read', 'update', 'delete', 'suspend', 'reactivate', 'managePrivileged'],
  invitation: ['create', 'cancel'],
  auditLog: ['read'],
});

const adminPermissions = {
  organization: ['read', 'update'],
  member: ['read', 'delete', 'suspend', 'reactivate'],
  invitation: ['create', 'cancel'],
  auditLog: ['read'],
} as const;

export const organizationRoles = {
  member: organizationAccess.newRole({ organization: ['read'], member: ['read'] }),
  admin: organizationAccess.newRole(adminPermissions),
  owner: organizationAccess.newRole({
    ...adminPermissions,
    organization: ['read', 'update', 'delete'],
    member: [...adminPermissions.member, 'update', 'managePrivileged'],
  }),
};

type OrganizationRole = keyof typeof organizationRoles;

export function isOrganizationRole(role: string): role is OrganizationRole {
  return Object.hasOwn(organizationRoles, role);
}

export function organizationPermissions(role: OrganizationRole): OrganizationPermission[] {
  const { authorize } = organizationRoles[role];
  const grants = {
    'organization:read': authorize({ organization: ['read'] }).success,
    'organization:update': authorize({ organization: ['update'] }).success,
    'member:read': authorize({ member: ['read'] }).success,
    'auditLog:read': authorize({ auditLog: ['read'] }).success,
    'invitation:create': authorize({ invitation: ['create'] }).success,
  } satisfies Record<OrganizationPermission, boolean>;
  return (Object.keys(grants) as OrganizationPermission[]).filter((key) => grants[key]);
}

export function canManageInvitation(
  actorRole: string,
  targetRole: string | null,
  action: 'create' | 'cancel',
) {
  if (!isOrganizationRole(actorRole)) return false;

  const { authorize } = organizationRoles[actorRole];

  return (
    authorize({ invitation: [action] }).success &&
    (targetRole === 'member' ||
      (targetRole === 'admin' && authorize({ member: ['managePrivileged'] }).success))
  );
}

const memberActions = {
  'member:update': 'update',
  'member:delete': 'delete',
  'member:suspend': 'suspend',
  'member:reactivate': 'reactivate',
} as const;

export type OrganizationAction =
  | { action: 'organization:read' | 'organization:update' | 'member:read' | 'auditLog:read' }
  | { action: 'invitation:create'; role: Exclude<OrganizationRole, 'owner'> }
  | { action: 'invitation:cancel'; invitationId: string }
  | { action: 'member:update'; memberId: string; role: OrganizationRole }
  | { action: 'member:delete' | 'member:suspend' | 'member:reactivate'; memberId: string };

export async function canInOrganization(
  db: Pick<Database, 'query'>,
  userId: string,
  organizationId: string,
  request: OrganizationAction,
): Promise<boolean> {
  const actor = await db.query.members.findFirst({
    where: { organizationId, userId },
    columns: { role: true },
  });

  if (!actor || !isOrganizationRole(actor.role)) return false;

  const { authorize } = organizationRoles[actor.role];
  const canManagePrivileged = authorize({ member: ['managePrivileged'] }).success;
  const canManage = (role: string | null) =>
    role === 'member' || ((role === 'admin' || role === 'owner') && canManagePrivileged);

  switch (request.action) {
    case 'organization:read':
    case 'organization:update':
    case 'member:read':
    case 'auditLog:read':
      return organizationPermissions(actor.role).includes(request.action);
    case 'invitation:create':
      return canManageInvitation(actor.role, request.role, 'create');
    case 'invitation:cancel': {
      const invitation = await db.query.invitations.findFirst({
        where: { organizationId, id: request.invitationId },
        columns: { role: true },
      });

      return !!invitation && canManageInvitation(actor.role, invitation.role, 'cancel');
    }
    case 'member:update':
    case 'member:delete':
    case 'member:suspend':
    case 'member:reactivate': {
      const action = memberActions[request.action];

      if (!authorize({ member: [action] }).success) return false;

      if (request.action === 'member:update' && !canManage(request.role)) return false;
      const target = await db.query.members.findFirst({
        where: { organizationId, id: request.memberId },
        columns: { role: true },
      });

      return !!target && canManage(target.role);
    }
    default:
      return false;
  }
}
