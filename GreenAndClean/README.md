# Green & Clean Yard Care

A lightweight yard-care booking site for lawn mowing, leaf cleanup, and snow removal. Customers can view services/pricing and submit booking requests. Requests are reviewed by a parent/guardian before a confirmation, denial, or suggested time change is texted back to the customer.

## Project structure


```text
.
├── index.html                         # Customer-facing landing page and booking form
├── review.html                        # Parent/guardian request review screen
├── styles.css                         # Shared site styles
├── js/
│   ├── config.js                      # Public Supabase Edge Function URLs
│   ├── script.js                      # Customer booking form behavior
│   └── review.js                      # Review page behavior
└── supabase/
    ├── config.toml                    # Local Supabase function settings
    ├── functions/
    │   ├── booking-request/           # Saves requests and texts owner review links
    │   └── review-request/           # Loads/reviews requests and texts customers
    └── migrations/                    # Database schema
```



## Local frontend preview

From the project root:


```powershell
py -m http.server 3002
```



Then open:


```text
http://localhost:3002/
```




## VS Code / Deno TypeScript setup

The files in `supabase/functions/` are Supabase Edge Functions. They run on Deno, so they use Deno globals such as `Deno.env.get(...)`. If VS Code shows `Cannot find name 'Deno'`, install the official **Deno** extension for VS Code and reopen the project folder. This repository includes `.vscode/settings.json` and `supabase/functions/deno.json` so VS Code only enables Deno for the Edge Function folder while leaving the regular website JavaScript alone.

If VS Code still shows the error after installing the extension, run **Developer: Reload Window** from the Command Palette.

## Setup checklist

### 1. Push the frontend to GitHub

This repo is intended to be pushed to:


```text
https://github.com/clounsbur/GreenAndClean
```



If your local checkout does not have a remote yet:


```bash
git remote add origin https://github.com/clounsbur/GreenAndClean.git
git push -u origin work
```



### 2. Create a Supabase project

1. Create a Supabase project.
2. Install and log in to the Supabase CLI.
3. Link the local folder to your Supabase project:


```bash
supabase link --project-ref YOUR_PROJECT_REF
```



4. Apply the database migration:


```bash
supabase db push
```



### 3. Configure Twilio

Create or choose a Twilio phone number and gather these values:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_PHONE`
- `OWNER_PHONE`

`OWNER_PHONE` should be the parent/guardian phone number that receives private review links.

### 4. Set Supabase Edge Function secrets

Replace the placeholders and run:


```bash
supabase secrets set \
  SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
  SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
  TWILIO_ACCOUNT_SID="YOUR_TWILIO_ACCOUNT_SID" \
  TWILIO_AUTH_TOKEN="YOUR_TWILIO_AUTH_TOKEN" \
  TWILIO_FROM_PHONE="+15551234567" \
  OWNER_PHONE="+15559876543" \
  PUBLIC_SITE_URL="https://YOUR_NETLIFY_SITE.netlify.app"
```



Never commit service-role keys, Twilio auth tokens, or personal phone numbers to the public GitHub repository.

### 5. Deploy Supabase Edge Functions


```bash
supabase functions deploy booking-request
supabase functions deploy review-request
```



The function JWT checks are disabled in `supabase/config.toml` so the public static site can submit requests without storing Supabase keys in browser JavaScript.

### 6. Point the frontend at Supabase

Edit `js/config.js`:


```js
window.GreenCleanConfig = {
  bookingEndpoint: 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/booking-request',
  reviewEndpoint: 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/review-request',
};
```


### 7. Deploy the frontend on Netlify

For a static Netlify deploy:

- Build command: leave blank
- Publish directory: `.`

After Netlify gives you the production URL, update the `PUBLIC_SITE_URL` Supabase secret so owner review links point to the live site.

## Booking workflow

1. Customer submits the booking form on `index.html`.
2. `js/script.js` posts the request to the `booking-request` Supabase Edge Function.
3. The function saves a pending row in `booking_requests`.
4. Twilio sends the owner a text with a private `review.html?token=...` link.
5. The owner opens the link, reviews details, and confirms, denies, or suggests a new time.
6. `review-request` sends the customer the selected response by text and updates the request status.

## SMS and privacy notes

- Customers must check the SMS consent checkbox before submitting a request.
- Do not use this workflow for marketing texts without separate consent.
- Use a parent/guardian phone number for `OWNER_PHONE`.
- Keep Twilio and Supabase secrets out of the browser and out of Git.
