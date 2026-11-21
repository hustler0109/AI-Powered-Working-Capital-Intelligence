import {NextResponse} from 'next/server';import {dashboardMetrics} from '@/lib/finance';
export async function GET(){try{return NextResponse.json(await dashboardMetrics())}catch(e){return NextResponse.json({error:'Database query failed',detail:String(e)},{status:503})}}
