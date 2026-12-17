import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import type { Schema } from '../../data/resource';
import { repairDropoutChain, solveConstrainedDraw } from './solver';

type DataClientEnv = Parameters<typeof getAmplifyDataClientConfig>[0];

type GiftStatus = 'PENDING' | 'ORDERED' | 'SHIPPED' | 'DELIVERED';

interface AppSyncResolverEvent {
  info?: {
    fieldName?: string;
  };
  arguments?: Record<string, unknown>;
  identity?: {
    sub?: string;
  };
}

let cachedClient: ReturnType<typeof generateClient<Schema>> | null = null;

async function getDataClient() {
  if (cachedClient) return cachedClient;
  const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(
    process.env as unknown as DataClientEnv
  );
  Amplify.configure(resourceConfig, libraryOptions);
  cachedClient = generateClient<Schema>({ authMode: 'iam' });
  return cachedClient;
}

async function listAll<T>(
  fetchPage: (nextToken?: string | null) => Promise<{
    data?: T[];
    nextToken?: string | null;
    errors?: Array<{ message: string }>;
  }>
): Promise<T[]> {
  const items: T[] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res = await fetchPage(nextToken);
    if (res.errors?.length) {
      throw new Error(res.errors.map((e) => e.message).join('; '));
    }
    if (res.data?.length) {
      items.push(...res.data);
    }
    nextToken = res.nextToken;
  } while (nextToken);
  return items;
}

function requireCallerSub(event: AppSyncResolverEvent): string {
  const sub = event.identity?.sub;
  if (!sub) {
    throw new Error('UNAUTHORIZED: Missing Cognito identity sub.');
  }
  return sub;
}

async function handleRunDraw(
  client: ReturnType<typeof generateClient<Schema>>,
  groupId: string,
  callerSub: string
) {
  const groupRes = await client.models.Group.get({ id: groupId });
  if (groupRes.errors?.length) {
    throw new Error(groupRes.errors.map((e) => e.message).join('; '));
  }
  const group = groupRes.data;
  if (!group) {
    throw new Error('GROUP_NOT_FOUND');
  }
  if (group.hostUserId !== callerSub) {
    throw new Error('FORBIDDEN_HOST_ONLY: Only the group host can run the draw.');
  }

  const allMembers = await listAll((nextToken) =>
    client.models.Member.list({
      filter: { groupId: { eq: groupId } },
      nextToken,
    })
  );
  const activeMembers = allMembers.filter((m) => m.isActive !== false);

  if (activeMembers.length < 2) {
    throw new Error('NEED_AT_LEAST_TWO_MEMBERS');
  }

  const exclusions = await listAll((nextToken) =>
    client.models.Exclusion.list({
      filter: { groupId: { eq: groupId } },
      nextToken,
    })
  );

  // Compute constrained draw in isolated Lambda memory before mutating DynamoDB
  const pairs = solveConstrainedDraw(
    activeMembers.map((m) => m.id),
    exclusions.map((ex) => ({
      fromMemberId: ex.fromMemberId,
      toMemberId: ex.toMemberId,
    }))
  );

  const existingAssignments = await listAll((nextToken) =>
    client.models.Assignment.list({
      filter: { groupId: { eq: groupId } },
      nextToken,
    })
  );
  await Promise.all(
    existingAssignments.map((a) => client.models.Assignment.delete({ id: a.id }))
  );

  const memberById = new Map(activeMembers.map((m) => [m.id, m]));
  await Promise.all(
    pairs.map((pair) => {
      const giver = memberById.get(pair.giverMemberId);
      if (!giver) {
        throw new Error(`MEMBER_NOT_FOUND: ${pair.giverMemberId}`);
      }
      return client.models.Assignment.create({
        groupId,
        giverUserId: giver.userId,
        giverMemberId: pair.giverMemberId,
        receiverMemberId: pair.receiverMemberId,
        giftStatus: 'PENDING',
        updatedAtLabel: 'Just drawn',
      });
    })
  );

  await client.models.Group.update({
    id: groupId,
    status: 'DRAWN',
  });

  // Zero-Peek guarantee: never return the assignment pairs to any caller, including host
  return { ok: true, assignedCount: pairs.length };
}

async function handleRepairDropout(
  client: ReturnType<typeof generateClient<Schema>>,
  groupId: string,
  droppedMemberId: string,
  callerSub: string
) {
  const groupRes = await client.models.Group.get({ id: groupId });
  if (groupRes.errors?.length) {
    throw new Error(groupRes.errors.map((e) => e.message).join('; '));
  }
  const group = groupRes.data;
  if (!group) {
    throw new Error('GROUP_NOT_FOUND');
  }
  if (group.hostUserId !== callerSub) {
    throw new Error(
      'FORBIDDEN_HOST_ONLY: Only the group host can trigger dropout chain repair.'
    );
  }

  const [assignments, exclusions] = await Promise.all([
    listAll((nextToken) =>
      client.models.Assignment.list({
        filter: { groupId: { eq: groupId } },
        nextToken,
      })
    ),
    listAll((nextToken) =>
      client.models.Exclusion.list({
        filter: { groupId: { eq: groupId } },
        nextToken,
      })
    ),
  ]);

  const repair = repairDropoutChain(
    assignments.map((a) => ({
      giverMemberId: a.giverMemberId,
      receiverMemberId: a.receiverMemberId,
    })),
    droppedMemberId,
    exclusions.map((ex) => ({
      fromMemberId: ex.fromMemberId,
      toMemberId: ex.toMemberId,
    }))
  );

  const assignmentByGiver = new Map(
    assignments.map((a) => [a.giverMemberId, a])
  );

  const droppedAssignment = assignmentByGiver.get(repair.removedGiver);
  if (droppedAssignment) {
    await client.models.Assignment.delete({ id: droppedAssignment.id });
  }

  await client.models.Member.update({
    id: droppedMemberId,
    isActive: false,
  });

  await Promise.all(
    repair.updated.map((u) => {
      const target = assignmentByGiver.get(u.giverMemberId);
      if (!target) {
        throw new Error(`ASSIGNMENT_NOT_FOUND_FOR_GIVER: ${u.giverMemberId}`);
      }
      return client.models.Assignment.update({
        id: target.id,
        receiverMemberId: u.receiverMemberId,
        giftStatus: 'PENDING',
        revealedAt: null,
        updatedAtLabel: 'Chain repaired',
      });
    })
  );

  // Zero-Peek guarantee: return only affected count, never who got whom
  return { ok: true, affectedCount: repair.affectedGivers.length };
}

async function handleUpdateGiftStatus(
  client: ReturnType<typeof generateClient<Schema>>,
  assignmentId: string,
  callerSub: string,
  giftStatus?: GiftStatus,
  markRevealed?: boolean
) {
  const existing = await client.models.Assignment.get({ id: assignmentId });
  if (existing.errors?.length) {
    throw new Error(existing.errors.map((e) => e.message).join('; '));
  }
  const assignment = existing.data;
  if (!assignment) {
    throw new Error('ASSIGNMENT_NOT_FOUND');
  }
  if (assignment.giverUserId !== callerSub) {
    throw new Error(
      'FORBIDDEN_NOT_GIVER: Only the assigned Secret Santa can update this gift status.'
    );
  }

  const updatePayload: {
    id: string;
    giftStatus?: GiftStatus;
    revealedAt?: string;
    updatedAtLabel: string;
  } = {
    id: assignmentId,
    updatedAtLabel: markRevealed && !assignment.revealedAt
      ? 'Envelope opened'
      : 'Updated just now',
  };

  if (giftStatus) {
    updatePayload.giftStatus = giftStatus;
  }
  if (markRevealed && !assignment.revealedAt) {
    updatePayload.revealedAt = new Date().toISOString();
  }

  const updated = await client.models.Assignment.update(updatePayload);
  if (updated.errors?.length) {
    throw new Error(updated.errors.map((e) => e.message).join('; '));
  }
  return updated.data;
}

export const handler = async (event: AppSyncResolverEvent) => {
  const callerSub = requireCallerSub(event);
  const fieldName = event.info?.fieldName;
  const args = event.arguments ?? {};
  const client = await getDataClient();

  switch (fieldName) {
    case 'runDraw': {
      const groupId = String(args.groupId ?? '');
      if (!groupId) throw new Error('MISSING_GROUP_ID');
      return handleRunDraw(client, groupId, callerSub);
    }
    case 'repairDropout': {
      const groupId = String(args.groupId ?? '');
      const droppedMemberId = String(args.droppedMemberId ?? '');
      if (!groupId || !droppedMemberId) {
        throw new Error('MISSING_REPAIR_ARGUMENTS');
      }
      return handleRepairDropout(client, groupId, droppedMemberId, callerSub);
    }
    case 'updateGiftStatus': {
      const assignmentId = String(args.assignmentId ?? '');
      if (!assignmentId) throw new Error('MISSING_ASSIGNMENT_ID');
      const giftStatus = args.giftStatus as GiftStatus | undefined;
      const markRevealed = Boolean(args.markRevealed);
      return handleUpdateGiftStatus(
        client,
        assignmentId,
        callerSub,
        giftStatus,
        markRevealed
      );
    }
    default:
      throw new Error(`UNKNOWN_MUTATION: ${String(fieldName)}`);
  }
};
