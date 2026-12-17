import { describe, expect, it } from 'vitest';
import {
  repairDropoutChain,
  solveConstrainedDraw,
  type AssignmentPair,
  type ExclusionEdge,
} from './solver';

describe('solveConstrainedDraw', () => {
  it('solves a 6-city group with 2 bidirectional exclusions cleanly', () => {
    const members = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
    const exclusions: ExclusionEdge[] = [
      { fromMemberId: 'u1', toMemberId: 'u3' },
      { fromMemberId: 'u2', toMemberId: 'u4' },
    ];

    for (let run = 0; run < 20; run++) {
      const pairs = solveConstrainedDraw(members, exclusions);
      expect(pairs).toHaveLength(6);

      const givers = new Set(pairs.map((p) => p.giverMemberId));
      const receivers = new Set(pairs.map((p) => p.receiverMemberId));
      expect(givers.size).toBe(6);
      expect(receivers.size).toBe(6);

      for (const pair of pairs) {
        expect(pair.giverMemberId).not.toBe(pair.receiverMemberId);
        const pairSet = [pair.giverMemberId, pair.receiverMemberId].sort().join('-');
        expect(pairSet).not.toBe('u1-u3');
        expect(pairSet).not.toBe('u2-u4');
      }
    }
  });

  it('throws NEED_AT_LEAST_TWO_MEMBERS when fewer than 2 members are provided', () => {
    expect(() => solveConstrainedDraw(['u1'], [])).toThrow(
      'NEED_AT_LEAST_TWO_MEMBERS'
    );
  });

  it('throws IMPOSSIBLE_EXCLUSIONS when a member has no valid receiver', () => {
    const members = ['A', 'B', 'C'];
    const exclusions: ExclusionEdge[] = [
      { fromMemberId: 'A', toMemberId: 'B' },
      { fromMemberId: 'A', toMemberId: 'C' },
    ];

    expect(() => solveConstrainedDraw(members, exclusions)).toThrow(
      /IMPOSSIBLE_EXCLUSIONS/
    );
  });

  it('throws IMPOSSIBLE_EXCLUSIONS when global graph has no valid matching despite non-empty local candidates', () => {
    const members = ['u1', 'u2', 'u3', 'u4'];
    // u1, u2, u3 are mutually excluded from each other, so all 3 can only give to u4
    const exclusions: ExclusionEdge[] = [
      { fromMemberId: 'u1', toMemberId: 'u2' },
      { fromMemberId: 'u1', toMemberId: 'u3' },
      { fromMemberId: 'u2', toMemberId: 'u3' },
    ];

    expect(() => solveConstrainedDraw(members, exclusions)).toThrow(
      /IMPOSSIBLE_EXCLUSIONS/
    );
  });
});

describe('repairDropoutChain', () => {
  const baseAssignments: AssignmentPair[] = [
    { giverMemberId: 'Aarav', receiverMemberId: 'Rohan' },
    { giverMemberId: 'Rohan', receiverMemberId: 'Priya' },
    { giverMemberId: 'Priya', receiverMemberId: 'Ananya' },
    { giverMemberId: 'Ananya', receiverMemberId: 'Kabir' },
    { giverMemberId: 'Kabir', receiverMemberId: 'Meera' },
    { giverMemberId: 'Meera', receiverMemberId: 'Aarav' },
  ];

  it('performs direct splice A -> B -> C to A -> C affecting only 1 giver', () => {
    const result = repairDropoutChain(baseAssignments, 'Rohan', []);

    expect(result.removedGiver).toBe('Rohan');
    expect(result.affectedGivers).toEqual(['Aarav']);
    expect(result.updated).toEqual([
      { giverMemberId: 'Aarav', receiverMemberId: 'Priya' },
    ]);
  });

  it('performs a single local 2-edge swap when direct splice (A, C) is excluded', () => {
    const exclusions: ExclusionEdge[] = [
      { fromMemberId: 'Aarav', toMemberId: 'Priya' },
    ];

    const result = repairDropoutChain(baseAssignments, 'Rohan', exclusions);

    expect(result.removedGiver).toBe('Rohan');
    expect(result.affectedGivers).toHaveLength(2);
    expect(result.affectedGivers[0]).toBe('Aarav');

    // Apply updates and verify everyone else kept their exact original match
    const updatedMap = new Map(
      baseAssignments
        .filter((a) => a.giverMemberId !== 'Rohan')
        .map((a) => [a.giverMemberId, a.receiverMemberId])
    );
    for (const u of result.updated) {
      updatedMap.set(u.giverMemberId, u.receiverMemberId);
    }

    expect(updatedMap.size).toBe(5);
    expect(new Set(updatedMap.values()).size).toBe(5);
    expect(updatedMap.get('Aarav')).not.toBe('Priya');
    expect(updatedMap.get('Aarav')).not.toBe('Aarav');
    expect(updatedMap.get('Meera')).toBe('Aarav');
  });

  it('handles 2-cycle dropout A <-> B via local swap with another giver', () => {
    const twoCyclePlusPair: AssignmentPair[] = [
      { giverMemberId: 'A', receiverMemberId: 'B' },
      { giverMemberId: 'B', receiverMemberId: 'A' },
      { giverMemberId: 'C', receiverMemberId: 'D' },
      { giverMemberId: 'D', receiverMemberId: 'C' },
    ];

    const result = repairDropoutChain(twoCyclePlusPair, 'B', []);
    expect(result.affectedGivers).toEqual(['A', 'C']);
    expect(result.updated).toEqual([
      { giverMemberId: 'A', receiverMemberId: 'D' },
      { giverMemberId: 'C', receiverMemberId: 'A' },
    ]);
  });

  it('throws DROPPED_MEMBER_NOT_IN_DRAW if member is not part of assignments', () => {
    expect(() =>
      repairDropoutChain(baseAssignments, 'Unknown', [])
    ).toThrow('DROPPED_MEMBER_NOT_IN_DRAW');
  });

  it('throws REPAIR_REQUIRES_REDRAW when no single-swap repair satisfies exclusions', () => {
    const smallCycle: AssignmentPair[] = [
      { giverMemberId: 'A', receiverMemberId: 'B' },
      { giverMemberId: 'B', receiverMemberId: 'A' },
    ];

    expect(() => repairDropoutChain(smallCycle, 'B', [])).toThrow(
      /REPAIR_REQUIRES_REDRAW/
    );
  });
});
