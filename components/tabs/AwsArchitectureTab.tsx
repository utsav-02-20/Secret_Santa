'use client';

const ARCHITECTURE_TILES = [
  {
    name: 'Amplify Hosting',
    role: 'Edge CI/CD & SSR',
    detail:
      'Auto-deploys Next.js App Router from GitHub main with HTTPS and environment isolation.',
    badge: 'Frontend',
  },
  {
    name: 'Amazon Cognito',
    role: 'Identity & JWT Sub',
    detail:
      'Email login issues signed JWTs; event.identity.sub powers owner-scoped DynamoDB isolation.',
    badge: 'Auth',
  },
  {
    name: 'AWS Lambda',
    role: 'santa-engine (Node 20)',
    detail:
      'Runs randomized MRV backtracking draw and Zero-Leak dropout chain splice via IAM role.',
    badge: 'Compute',
  },
  {
    name: 'Amazon DynamoDB',
    role: 'AppSync GraphQL Store',
    detail:
      'Stores Group, Member, WishlistItem, Exclusion, Assignment, and QaMessage models.',
    badge: 'Database',
  },
];

const ZERO_PEEK_SNIPPET = `Assignment: a.model({
  groupId: a.id().required(),
  giverUserId: a.string().required(),     // Cognito sub of the Secret Santa
  giverMemberId: a.id().required(),
  receiverMemberId: a.id().required(),
  giftStatus: a.enum(['PENDING', 'ORDERED', 'SHIPPED', 'DELIVERED']),
}).authorization((allow) => [
  // ZERO-PEEK RULE: Even the group host cannot read anyone else's match.
  allow.ownerDefinedIn('giverUserId').to(['read']),
])`;

export function AwsArchitectureTab() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-warmBorder bg-white p-6">
        <span className="inline-flex rounded-full bg-pineSoft px-3 py-1 text-xs font-semibold text-pine">
          AWS Amplify Gen 2 Blueprint
        </span>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-ink">
          Zero-Peek Cloud Architecture
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-stoneMuted">
          Every Secret Santa match is computed inside an isolated AWS Lambda
          execution and protected at the AppSync + DynamoDB authorization layer.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_TILES.map((tile) => (
            <div
              key={tile.name}
              className="rounded-2xl border border-warmBorder bg-parchment p-4"
            >
              <span className="inline-flex rounded-full bg-crimsonSoft px-2.5 py-0.5 text-[11px] font-semibold text-crimson">
                {tile.badge}
              </span>
              <h2 className="mt-2.5 font-serif text-base font-semibold text-ink">
                {tile.name}
              </h2>
              <div className="text-xs font-semibold text-pine">{tile.role}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-stoneMuted">
                {tile.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-warmBorder bg-[#0F1713] text-[#F2F5F3]">
        <div className="flex items-center justify-between border-b border-[#25362E] px-5 py-3">
          <span className="font-mono text-xs font-semibold text-[#6EE79E]">
            amplify/data/resource.ts — Zero-Peek Authorization Rule
          </span>
          <span className="rounded-full bg-[#1E5631]/40 px-2.5 py-0.5 font-mono text-[10px] text-[#6EE79E]">
            IAM + Cognito Sub
          </span>
        </div>
        <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E2E8F0]">
          <code>{ZERO_PEEK_SNIPPET}</code>
        </pre>
      </div>
    </div>
  );
}
