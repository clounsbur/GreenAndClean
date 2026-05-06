const requestDetails = document.querySelector('#requestDetails');
const reviewForm = document.querySelector('#reviewForm');
const reviewAction = document.querySelector('#reviewAction');
const responseMessage = document.querySelector('#responseMessage');
const suggestedTime = document.querySelector('#suggestedTime');
const suggestedTimeLabel = document.querySelector('#suggestedTimeLabel');
const reviewStatus = document.querySelector('#reviewStatus');
const reviewSubmitButton = reviewForm?.querySelector('button[type="submit"]');
const token = new URLSearchParams(window.location.search).get('token');

function getReviewEndpoint() {
  return window.GreenCleanConfig?.reviewEndpoint || '';
}

function isConfiguredEndpoint(endpoint) {
  return endpoint && !endpoint.includes('YOUR_PROJECT_REF');
}

function setReviewStatus(message, type = 'info') {
  reviewStatus.textContent = message;
  reviewStatus.dataset.status = type;
}

function setDetailsMessage(message, type = 'info') {
  const statusMessage = document.createElement('p');
  statusMessage.className = 'form-status';
  statusMessage.dataset.status = type;
  statusMessage.textContent = message;
  requestDetails.replaceChildren(statusMessage);
}

function formatValue(value) {
  return value || 'Not provided';
}

function renderBookingDetails(booking) {
  const fields = [
    ['Status', booking.status],
    ['Customer', booking.customer_name],
    ['Phone', booking.customer_phone],
    ['Email', booking.customer_email],
    ['Service', booking.service_type],
    ['Preferred date', booking.preferred_date],
    ['Preferred time', booking.preferred_time],
    ['Address', booking.service_address],
    ['Notes', booking.job_notes],
  ];
  const detailsList = document.createElement('dl');
  detailsList.className = 'request-list';

  fields.forEach(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');

    term.textContent = label;
    description.textContent = formatValue(value);
    row.append(term, description);
    detailsList.append(row);
  });

  requestDetails.replaceChildren(detailsList);
}

function updateReviewFields() {
  const isSuggesting = reviewAction.value === 'suggest';
  suggestedTimeLabel.hidden = !isSuggesting;
  suggestedTime.required = isSuggesting;
  responseMessage.required = reviewAction.value !== 'confirm';
}

async function loadBooking() {
  const endpoint = getReviewEndpoint();

  if (!token) {
    setDetailsMessage('Missing review token.', 'error');
    return;
  }

  if (!isConfiguredEndpoint(endpoint)) {
    setDetailsMessage('The review service is not connected yet. Please update js/config.js with your Supabase function URL.', 'error');
    return;
  }

  try {
    const response = await fetch(`${endpoint}?token=${encodeURIComponent(token)}`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Unable to load request.');
    }

    renderBookingDetails(result.booking);
    reviewForm.hidden = false;
  } catch (error) {
    setDetailsMessage(error.message, 'error');
  }
}

async function handleReviewSubmit(event) {
  event.preventDefault();

  const endpoint = getReviewEndpoint();
  reviewSubmitButton.disabled = true;
  setReviewStatus('Sending customer text...', 'info');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token,
        action: reviewAction.value,
        responseMessage: responseMessage.value.trim(),
        suggestedTime: suggestedTime.value.trim(),
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Unable to send customer text.');
    }

    setReviewStatus(result.message || 'Customer text sent.', 'success');
    await loadBooking();
  } catch (error) {
    setReviewStatus(error.message || 'Something went wrong. Please try again.', 'error');
  } finally {
    reviewSubmitButton.disabled = false;
  }
}

if (reviewAction) {
  reviewAction.addEventListener('change', updateReviewFields);
  updateReviewFields();
}

if (reviewForm) {
  reviewForm.addEventListener('submit', handleReviewSubmit);
}

loadBooking();
