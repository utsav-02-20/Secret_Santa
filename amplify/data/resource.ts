import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { santaEngine } from '../functions/santa-engine/resource';

const schema = a
  .schema({
    Group: a
      .model({
        name: a.string().required(),
        inviteCode: a.string().required(),
        budgetInr: a.integer().default(1000),
        exchangeDate: a.string().default('2026-12-24'),
        hostUserId: a.string().required(),
        status: a.enum(['OPEN', 'DRAWN', 'COMPLETED']),
        members: a.hasMany('Member', 'groupId'),
        exclusions: a.hasMany('Exclusion', 'groupId'),
        assignments: a.hasMany('Assignment', 'groupId'),
        qaMessages: a.hasMany('QaMessage', 'groupId'),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read', 'create']),
        allow.ownerDefinedIn('hostUserId').to(['update', 'delete']),
      ]),

    Member: a
      .model({
        groupId: a.id().required(),
        group: a.belongsTo('Group', 'groupId'),
        userId: a.string().required(),
        displayName: a.string().required(),
        email: a.string().required(),
        city: a.string().required(),
        pinCode: a.string(),
        fullAddress: a.string(),
        role: a.enum(['HOST', 'MEMBER']),
        isActive: a.boolean().default(true),
        wishlistItems: a.hasMany('WishlistItem', 'memberId'),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read']),
        allow.ownerDefinedIn('userId').to(['create', 'update', 'delete']),
      ]),

    WishlistItem: a
      .model({
        groupId: a.id().required(),
        memberId: a.id().required(),
        member: a.belongsTo('Member', 'memberId'),
        userId: a.string().required(),
        title: a.string().required(),
        priceInr: a.integer().required(),
        note: a.string(),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read']),
        allow.ownerDefinedIn('userId').to(['create', 'update', 'delete']),
      ]),

    Exclusion: a
      .model({
        groupId: a.id().required(),
        group: a.belongsTo('Group', 'groupId'),
        fromMemberId: a.id().required(),
        toMemberId: a.id().required(),
        hostUserId: a.string().required(),
      })
      .authorization((allow) => [
        allow.authenticated().to(['read']),
        allow.ownerDefinedIn('hostUserId').to(['create', 'delete']),
      ]),

    Assignment: a
      .model({
        groupId: a.id().required(),
        group: a.belongsTo('Group', 'groupId'),
        giverUserId: a.string().required(), // Cognito sub of the Secret Santa
        giverMemberId: a.id().required(),
        receiverMemberId: a.id().required(),
        giftStatus: a.enum(['PENDING', 'ORDERED', 'SHIPPED', 'DELIVERED']),
        revealedAt: a.datetime(),
        updatedAtLabel: a.string(),
      })
      .authorization((allow) => [
        // ZERO-PEEK RULE: Only the giver can read their own row.
        // Writes happen exclusively through the santa-engine Lambda IAM role.
        allow.ownerDefinedIn('giverUserId').to(['read']),
      ]),

    QaMessage: a
      .model({
        groupId: a.id().required(),
        group: a.belongsTo('Group', 'groupId'),
        assignmentId: a.id().required(),
        senderRole: a.enum(['SANTA', 'RECIPIENT']),
        visibleToUserId: a.string().required(), // Recipient's userId or Santa's userId
        authorUserId: a.string().required(),
        body: a.string().required(),
      })
      .authorization((allow) => [
        allow.ownerDefinedIn('visibleToUserId').to(['read']),
        allow.ownerDefinedIn('authorUserId').to(['read', 'create']),
      ]),

    // Custom Lambda-backed Mutations
    runDraw: a
      .mutation()
      .arguments({ groupId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(santaEngine)),

    repairDropout: a
      .mutation()
      .arguments({
        groupId: a.id().required(),
        droppedMemberId: a.id().required(),
      })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(santaEngine)),

    updateGiftStatus: a
      .mutation()
      .arguments({
        assignmentId: a.id().required(),
        giftStatus: a.enum(['PENDING', 'ORDERED', 'SHIPPED', 'DELIVERED']),
        markRevealed: a.boolean(),
      })
      .returns(a.ref('Assignment'))
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(santaEngine)),
  })
  .authorization((allow) => [
    // Grant santa-engine Lambda privileged backend access to write Assignments
    allow.resource(santaEngine),
  ]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
