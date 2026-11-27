import { env } from 'cloudflare:workers';
import { handleOutfitly } from '../../../../lib/outfitly-integration.mjs';
export function GET(request: Request) { return handleOutfitly(request, env); }
