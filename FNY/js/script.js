var eventType = prompt('Is the event casual, semi-formal or formal?');
var tempFahr = prompt('What is the temperature?');
var result = 'Since it is ' + tempFahr + ' and you are going to a ' + eventType + ' event, you should wear '


  if (eventType == 'casual' && tempFahr < 54) {
    console.log (result + 'something comfy and a coat.');
  } else if (eventType == 'casual' && tempFahr >= 54 && tempFahr <= 70) {
    console.log (result + 'something comfy and a jacket.');
  } else if (eventType == 'casual' && tempFahr > 70) {
    console.log (result + 'something comfy and no jacket.');
  }
 
  if (eventType == 'semi-formal' && tempFahr < 54) {
    console.log (result + 'a polo and a coat.');
  } else if (eventType == 'semi-formal' && tempFahr >= 54 && tempFahr <= 70) {
    console.log (result + 'a polo and a jacket.');
  } else if (eventType == 'semi-formal' && tempFahr > 70) {
    console.log (result + 'a polo and no jacket.');
  }
  if (eventType == 'formal' && tempFahr < 54) {
    console.log (result + 'a suit and a coat.');
  } else if (eventType == 'formal' && tempFahr >= 54 && tempFahr <= 70) {
    console.log (result + 'a suit and a jacket.');
  } else if (eventType == 'formal' && tempFahr > 70) {
    console.log (result + 'a suit and no jacket.');
  }
const businessEmail = 'booking@example.com';

const bookingForm = document.querySelector('#bookingForm');
const formStatus = document.querySelector('#formStatus');
const preferredDate = document.querySelector('#preferredDate');

if (preferredDate) {
  preferredDate.min = new Date().toISOString().split('T')[0];
}

function getFieldValue(formData, fieldName) {
  return formData.get(fieldName)?.toString().trim() || 'Not provided';
}

function buildEmailBody(formData) {
  return [
    `Customer name: ${getFieldValue(formData, 'customerName')}`,
    `Contact email: ${getFieldValue(formData, 'customerEmail')}`,
    `Phone number: ${getFieldValue(formData, 'customerPhone')}`,
    `Service address: ${getFieldValue(formData, 'serviceAddress')}`,
    `Requested service: ${getFieldValue(formData, 'serviceType')}`,
    `Preferred date: ${getFieldValue(formData, 'preferredDate')}`,
    `Notes: ${getFieldValue(formData, 'jobNotes')}`,
  ].join('\n');
}

function handleBookingSubmit(event) {
  event.preventDefault();

  const formData = new FormData(bookingForm);
  const serviceType = getFieldValue(formData, 'serviceType');
  const subject = encodeURIComponent(`New ${serviceType} booking request`);
  const body = encodeURIComponent(buildEmailBody(formData));

  formStatus.textContent = 'Opening your email app with the booking details. Please send the email to finish the request.';
  window.location.href = `mailto:${businessEmail}?subject=${subject}&body=${body}`;
}

if (bookingForm) {
  bookingForm.addEventListener('submit', handleBookingSubmit);
}