import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { appNotifications, getRelease } from '../lib/release.ts';

export const GET: APIRoute = async () =>
  Response.json(appNotifications(await getCollection('notifications'), await getRelease()));
