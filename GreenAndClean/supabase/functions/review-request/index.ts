import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { supabaseRestQuery } from '../_shared/database.ts';
import { sendSms } from '../_shared/twilio.ts';

type ReviewPayload = {
  token?: string;
  action?: 'confirm' | 'deny' | 'suggest';
  responseMessage?: string;
  suggestedTime?: string;
};

const statusByAction = {
  confirm: 'confirmed',
  deny: 'denied',
  suggest: 'change_suggested',
} as const;

function getTokenFromUrl(request: Request) {
  const url = new URL(request.url);
  return url.searchParams.get('token')?.trim();
}

async function findBookingByToken(token: string) {
  const bookings = await supabaseRestQuery({
    path: `booking_requests?review_token=eq.${token}&select=id,customer_name,customer_email,customer_phone,service_address,service_type,preferred_date,preferred_time,job_notes,status,owner_response,suggested_time,created_at`,
  });

  return bookings[0];
}

function buildCustomerMessage(booking: Record<string, string>, payload: ReviewPayload) {
  if (payload.action === 'confirm') {
    return `Green & Clean confirmed your ${booking.service_type} request for ${booking.preferred_date}${booking.preferred_time ? ` at ${booking.preferred_time}` : ''}. ${payload.responseMessage || 'We will see you then!'}`;
  }

  if (payload.action === 'suggest') {
    return `Green & Clean can help with your ${booking.service_type} request, but suggests this change: ${payload.suggestedTime}. ${payload.responseMessage || 'Please reply if that works for you.'}`;
  }

  return `Green & Clean cannot take your ${booking.service_type} request. ${payload.responseMessage || 'Sorry for the inconvenience.'}`;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (request.method === 'GET') {
      const token = getTokenFromUrl(request);

      if (!token) {
        return jsonResponse({ error: 'Missing review token' }, 400);
      }

      const booking = await findBookingByToken(token);

      if (!booking) {
        return jsonResponse({ error: 'Request not found' }, 404);
      }

      return jsonResponse({ booking });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    const payload = await request.json() as ReviewPayload;
    const token = payload.token?.trim();

    if (!token || !payload.action || !statusByAction[payload.action]) {
      return jsonResponse({ error: 'Missing review token or action' }, 400);
    }

    if (payload.action !== 'confirm' && !payload.responseMessage?.trim()) {
      return jsonResponse({ error: 'Please include a message for the customer.' }, 400);
    }

    if (payload.action === 'suggest' && !payload.suggestedTime?.trim()) {
      return jsonResponse({ error: 'Please include the suggested appointment time.' }, 400);
    }

    const booking = await findBookingByToken(token);

    if (!booking) {
      return jsonResponse({ error: 'Request not found' }, 404);
    }

    const customerMessage = buildCustomerMessage(booking, payload);
    await sendSms(booking.customer_phone, customerMessage);

    await supabaseRestQuery({
      method: 'PATCH',
      path: `booking_requests?id=eq.${booking.id}`,
      body: {
        status: statusByAction[payload.action],
        owner_response: payload.responseMessage?.trim() || null,
        suggested_time: payload.suggestedTime?.trim() || null,
        customer_notified_at: new Date().toISOString(),
      },
    });

    return jsonResponse({ message: 'Customer text sent and request updated.' });
  } catch (error) {
    console.error(error);
    return jsonResponse({ error: 'Unable to review request right now.' }, 500);
  }
});
