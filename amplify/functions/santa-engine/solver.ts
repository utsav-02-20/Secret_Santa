export interface ExclusionEdge {
  fromMemberId: string;
  toMemberId: string;
}

export interface AssignmentPair {
  giverMemberId: string;
  receiverMemberId: string;
}

export interface DropoutRepairResult {
  updated: AssignmentPair[];
  removedGiver: string;
  affectedGivers: string[];
}

function buildBlockedSet(
  exclusions: ExclusionEdge[],
  bidirectional: boolean
): Set<string> {
  const blocked = new Set<string>();
  for (const ex of exclusions) {
    blocked.add(`${ex.fromMemberId}->${ex.toMemberId}`);
    if (bidirectional) {
      blocked.add(`${ex.toMemberId}->${ex.fromMemberId}`);
    }
  }
  return blocked;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Computes a randomized Secret Santa derangement using Minimum Remaining Values (MRV)
 * backtracking with forward checking while respecting all exclusion edges.
 */
export function solveConstrainedDraw(
  memberIds: string[],
  exclusions: ExclusionEdge[],
  bidirectional = true
): AssignmentPair[] {
  const uniqueMemberIds = Array.from(new Set(memberIds));
  if (uniqueMemberIds.length < 2) {
    throw new Error('NEED_AT_LEAST_TWO_MEMBERS');
  }

  const blocked = buildBlockedSet(exclusions, bidirectional);
  const allowed = new Map<string, string[]>();

  for (const giver of uniqueMemberIds) {
    const opts = uniqueMemberIds.filter(
      (receiver) => receiver !== giver && !blocked.has(`${giver}->${receiver}`)
    );
    if (opts.length === 0) {
      throw new Error(`IMPOSSIBLE_EXCLUSIONS: No valid match available for ${giver}`);
    }
    allowed.set(giver, opts);
  }

  const assigned = new Map<string, string>();
  const usedReceivers = new Set<string>();

  function backtrack(): boolean {
    if (assigned.size === uniqueMemberIds.length) {
      return true;
    }

    // MRV heuristic: select the unassigned giver with the fewest valid unassigned receivers
    let bestGiver: string | null = null;
    let bestOptions: string[] = [];

    for (const giver of uniqueMemberIds) {
      if (assigned.has(giver)) continue;
      const remaining = (allowed.get(giver) ?? []).filter(
        (receiver) => !usedReceivers.has(receiver)
      );
      if (remaining.length === 0) {
        return false;
      }
      if (bestGiver === null || remaining.length < bestOptions.length) {
        bestGiver = giver;
        bestOptions = remaining;
      }
    }

    if (!bestGiver) {
      return false;
    }

    for (const receiver of shuffle(bestOptions)) {
      assigned.set(bestGiver, receiver);
      usedReceivers.add(receiver);
      if (backtrack()) {
        return true;
      }
      usedReceivers.delete(receiver);
      assigned.delete(bestGiver);
    }

    return false;
  }

  if (!backtrack()) {
    throw new Error(
      'IMPOSSIBLE_EXCLUSIONS: Constraint graph has no valid Secret Santa matching.'
    );
  }

  return Array.from(assigned.entries()).map(
    ([giverMemberId, receiverMemberId]) => ({
      giverMemberId,
      receiverMemberId,
    })
  );
}

/**
 * Repairs an active Secret Santa assignment graph when one member drops out:
 * - Case 1: Direct splice A -> C when A -> B -> C is valid.
 * - Case 2: Local 2-edge swap with one other giver X -> D (A -> D and X -> C).
 */
export function repairDropoutChain(
  assignments: AssignmentPair[],
  droppedMemberId: string,
  exclusions: ExclusionEdge[],
  bidirectional = true
): DropoutRepairResult {
  const blocked = buildBlockedSet(exclusions, bidirectional);
  const isAllowed = (giver: string, receiver: string) =>
    giver !== receiver && !blocked.has(`${giver}->${receiver}`);

  const incoming = assignments.find((a) => a.receiverMemberId === droppedMemberId);
  const outgoing = assignments.find((a) => a.giverMemberId === droppedMemberId);

  if (!incoming || !outgoing) {
    throw new Error('DROPPED_MEMBER_NOT_IN_DRAW');
  }

  const giverA = incoming.giverMemberId;
  const receiverC = outgoing.receiverMemberId;

  // Case 1: Direct splice A -> C
  if (isAllowed(giverA, receiverC)) {
    return {
      updated: [{ giverMemberId: giverA, receiverMemberId: receiverC }],
      removedGiver: droppedMemberId,
      affectedGivers: [giverA],
    };
  }

  // Case 2: Single local swap with one active giver X -> D
  for (const candidate of assignments) {
    const giverX = candidate.giverMemberId;
    const receiverD = candidate.receiverMemberId;
    if (giverX === giverA || giverX === droppedMemberId) {
      continue;
    }

    if (isAllowed(giverA, receiverD) && isAllowed(giverX, receiverC)) {
      return {
        updated: [
          { giverMemberId: giverA, receiverMemberId: receiverD },
          { giverMemberId: giverX, receiverMemberId: receiverC },
        ],
        removedGiver: droppedMemberId,
        affectedGivers: [giverA, giverX],
      };
    }
  }

  throw new Error(
    'REPAIR_REQUIRES_REDRAW: No single-swap repair satisfies exclusions.'
  );
}
