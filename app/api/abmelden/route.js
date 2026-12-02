import { abmelden, json } from '@/lib/auth';
export async function POST() { await abmelden(); return json({ ok: true }); }
