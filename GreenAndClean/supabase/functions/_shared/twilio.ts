import { getRequiredEnv } from './env.ts';

function getTwilioAuthHeader() {
  const accountSid = getRequiredEnv('TWILIO_ACCOUNT_SID');
  const authToken = getRequiredEnv('TWILIO_AUTH_TOKEN');
  const credentials = btoa(`${accountSid}:${authToken}`);

  return `Basic ${credentials}`;
}

export async function sendSms(to: string, body: string) {
  const accountSid = getRequiredEnv('TWILIO_ACCOUNT_SID');
  const from = getRequiredEnv('TWILIO_FROM_PHONE');
  const payload = new URLSearchParams({ Body: body, From: from, To: to });

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: getTwilioAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: payload,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Twilio failed to send SMS');
  }

  return result;
}
