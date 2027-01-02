import { previewInvitation, type Member, type MembershipChange } from '@shipverdict/contracts';

export function memberChanges(member: Member): MembershipChange[] {
  const changes: MembershipChange[] = [];
  const roles: Member['role'][] = ['owner', 'admin', 'member'];
  for (const action of member.allowedActions) {
    if (action === 'member:leave') changes.push({ action });
    else if (action === 'member:update') {
      for (const role of roles) {
        if (role !== member.role) changes.push({ action, memberId: member.id, role });
      }
    } else changes.push({ action, memberId: member.id });
  }

  return changes;
}

export function invitationReference(hash: string) {
  return previewInvitation.body.safeParse({ invitationId: hash }).data?.invitationId;
}
