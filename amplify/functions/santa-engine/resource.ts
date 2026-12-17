import { defineFunction } from '@aws-amplify/backend';

export const santaEngine = defineFunction({
  name: 'santa-engine',
  entry: './handler.ts',
  timeoutSeconds: 15,
  resourceGroupName: 'data',
});
