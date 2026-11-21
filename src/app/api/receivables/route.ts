import {NextResponse} from 'next/server';import {receivables} from '@/lib/finance';
export async function GET(){try{return NextResponse.json(await receivables(250))}catch(e){return NextResponse.json({error:String(e)},{status:503})}}
