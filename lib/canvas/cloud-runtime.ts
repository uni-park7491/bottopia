import 'server-only';
import { getCurrentUser } from '../auth';
import { guardMutation } from '../request-guard';
import { createAdminClient } from '../supabase/admin';
import { createCloudStore } from './cloud-store.ts';
import { createCloudHandlers } from './cloud-server.ts';

export const cloudStore = () => createCloudStore(createAdminClient());
export const cloudHandlers = () => createCloudHandlers({ currentUser: getCurrentUser, guard: guardMutation, store: cloudStore, siteUrl: process.env.NEXT_PUBLIC_SITE_URL });
