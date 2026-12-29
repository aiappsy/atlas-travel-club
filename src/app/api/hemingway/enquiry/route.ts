import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, updateDoc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';

export const dynamic = 'force-dynamic';

const GMAIL_USER = process.env.GMAIL_USER || process.env.SENDER_EMAIL || 'paljuritzen@gmail.com';
const GMAIL_PASS = (process.env.GMAIL_APP_PASSWORD || 'fdywbphwfsruudha').replace(/\s+/g, '');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET() {
  try {
    const q = query(
      collection(db, 'hemingway_enquiries'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    const enquiries = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    return NextResponse.json({ success: true, enquiries }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    console.error('[HEMINGWAY ENQUIRY GET] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load enquiries.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Enquiry id is required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    const updates: Record<string, string> = {
      updatedAt: new Date().toISOString(),
    };
    if (body.vettingStatus !== undefined) updates.vettingStatus = String(body.vettingStatus);
    if (body.creditTier !== undefined) updates.creditTier = String(body.creditTier);
    if (body.proposedRetainer !== undefined) updates.proposedRetainer = String(body.proposedRetainer);
    if (body.settlementRule !== undefined) updates.settlementRule = String(body.settlementRule);
    if (body.vettingNotes !== undefined) updates.vettingNotes = String(body.vettingNotes);

    await updateDoc(doc(db, 'hemingway_enquiries', id), updates);
    return NextResponse.json({ success: true }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    console.error('[HEMINGWAY ENQUIRY PATCH] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update enquiry.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const contact = String(body.contact || '').trim();
    const residence = String(body.residence || 'Not specified').trim();
    const company = String(body.company || 'Not specified').trim();
    const language = String(body.language || 'English').trim();
    const profile = String(body.profile || 'Individual Executive').trim();
    const cadence = String(body.cadence || 'Not specified').trim();
    const focus = String(body.focus || 'Full A–Z Concierge').trim();
    const message = String(body.message || '').trim();

    if (!name || !contact) {
      return NextResponse.json(
        { success: false, error: 'Name and contact details are required.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // 1. Save backup record in Firestore
    try {
      await addDoc(collection(db, 'hemingway_enquiries'), {
        name,
        contact,
        residence,
        company,
        language,
        profile,
        cadence,
        focus,
        message,
        vettingStatus: 'pending_review',
        creditTier: 'unverified',
        proposedRetainer: '',
        settlementRule: 'Cleared funds prior to booking',
        vettingNotes: '',
        source: 'thehemingway.web.app',
        createdAt: new Date().toISOString(),
        timestamp: serverTimestamp(),
      });
    } catch (fsErr) {
      console.warn('[HEMINGWAY ENQUIRY] Firestore backup skipped:', fsErr);
    }

    // 2. Deliver directly to pal@atlastravelclub.com via Gmail SMTP
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_PASS,
      },
    });

    const isEmail = contact.includes('@');
    await transporter.sendMail({
      from: `"The Hemingway Desk" <${GMAIL_USER}>`,
      to: 'pal@atlastravelclub.com',
      ...(isEmail ? { replyTo: contact } : {}),
      subject: `Private Enquiry — The Hemingway (${name})`,
      text: [
        'New Private Enquiry received via The Hemingway (thehemingway.web.app)',
        '------------------------------------------------------------',
        `Name:               ${name}`,
        `Contact:            ${contact}`,
        `Residence:          ${residence}`,
        `Company / Entity:   ${company}`,
        `Preferred Language: ${language}`,
        `Traveller Profile:  ${profile}`,
        `Annual Cadence:     ${cadence}`,
        `Primary Focus:      ${focus}`,
        '',
        'Note:',
        message || '(No additional message provided)',
      ].join('\n'),
    });

    return NextResponse.json(
      { success: true, message: 'Private enquiry delivered to Paul Alexander.' },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('[HEMINGWAY ENQUIRY] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to deliver enquiry.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
