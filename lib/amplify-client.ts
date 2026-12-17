'use client';

import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '@/amplify/data/resource';
import outputs from '@/lib/amplify-outputs-loader';

type AmplifyOutputsShape = {
  auth?: { user_pool_id?: string };
  data?: { url?: string };
};

const typedOutputs = outputs as AmplifyOutputsShape;

export const isAmplifyConfigured = Boolean(
  typedOutputs?.auth?.user_pool_id && typedOutputs?.data?.url
);

let configured = false;

export function ensureAmplifyConfigured(): boolean {
  if (!isAmplifyConfigured) return false;
  if (!configured) {
    Amplify.configure(outputs as Parameters<typeof Amplify.configure>[0], {
      ssr: true,
    });
    configured = true;
  }
  return true;
}

let cachedClient: ReturnType<typeof generateClient<Schema>> | null = null;

export function getAmplifyDataClient() {
  ensureAmplifyConfigured();
  if (!cachedClient) {
    cachedClient = generateClient<Schema>();
  }
  return cachedClient;
}
