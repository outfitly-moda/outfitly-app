import { env } from 'cloudflare:workers';
import { handleOutfitly } from '../../../../lib/outfitly-integration.mjs';
export function POST(request: Request) { return handleOutfitly(request, env); }
