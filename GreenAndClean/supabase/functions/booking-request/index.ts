import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getRequiredEnv } from '../_shared/env.ts';
import { supabaseRestQuery } from '../_shared/database.ts';
import { sendSms } from '../_shared/twilio.ts';

type BookingPayload = {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  serviceAddress?: string;
  serviceType?: string;
  preferredDate?: string;
  preferredTime?: string;
  jobNotes?: string;
  smsConsent?: boolean;
};

const requiredTextFields: Array<keyof BookingPayload> = [
  'customerName',
  'customerEmail',
  'customerPhone',
  'serviceAddress',
  'serviceType',
  'preferredDate',
];

function requireValidPayload(payload: BookingPayload) {
  const missingFields = requiredTextFields.filter((field) => !payload[field]?.toString().trim());

  if (missingFields.length > 0) {
    return `Missing required fields: ${missingFields.join(', ')}`;
  }

  if (!payload.smsConsent) {
    return 'Customer must consent to receive booking-related text messages.';
  }

  return null;
}

function generateReviewToken() {
  const tokenBytes = new Uint8Array(24);
  crypto.getRandomValues(tokenBytes);

  return Array.from(tokenBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const payload = await request.json() as BookingPayload;
    const validationError = requireValidPayload(payload);

    if (validationError) {
      return jsonResponse({ error: validationError }, 400);
    }

    const reviewToken = generateReviewToken();
    const siteUrl = getRequiredEnv('PUBLIC_SITE_URL').replace(/\/$/, '');
    const reviewUrl = `${siteUrl}/review.html?token=${reviewToken}`;

    const [booking] = await supabaseRestQuery({
      method: 'POST',
      path: 'booking_requests',
      prefer: 'return=representation',
      body: {
        review_token: reviewToken,
        customer_name: payload.customerName?.trim(),
        customer_email: payload.customerEmail?.trim(),
        customer_phone: payload.customerPhone?.trim(),
        service_address: payload.serviceAddress?.trim(),
        service_type: payload.serviceType?.trim(),
        preferred_date: payload.preferredDate,
        preferred_time: payload.preferredTime?.trim() || null,
        job_notes: payload.jobNotes?.trim() || null,
        sms_consent: payload.smsConsent,
      },
    });

    const ownerMessage = [
      'New Green & Clean request:',
      `${booking.service_type} for ${booking.customer_name}`,
      `Date: ${booking.preferred_date}${booking.preferred_time ? ` at ${booking.preferred_time}` : ''}`,
      `Review: ${reviewUrl}`,
    ].join('\n');

    await sendSms(getRequiredEnv('OWNER_PHONE'), ownerMessage);

    await supabaseRestQuery({
      method: 'PATCH',
      path: `booking_requests?id=eq.${booking.id}`,
      body: { owner_notified_at: new Date().toISOString() },
    });

    return jsonResponse({
      message: 'Request received. We will review it and text you back soon.',
      requestId: booking.id,
    }, 201);
  } catch (error) {
    console.error(error);
    return jsonResponse({ error: 'Unable to submit booking request right now.' }, 500);
  }
});
