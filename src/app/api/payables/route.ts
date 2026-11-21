import {NextResponse} from 'next/server';import {payables} from '@/lib/finance';
export async function GET(){try{return NextResponse.json(await payables(250))}catch(e){return NextResponse.json({error:String(e)},{status:503})}}
