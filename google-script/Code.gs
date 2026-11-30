/** Run setup() once from the Apps Script project bound to your Google Form. */
function setup() {
  const form = FormApp.getActiveForm();
  if (!form) throw new Error('Open Apps Script from your Google Form, then run setup again.');
  const name = form.getItemById(283174906);
  const notes = form.getItemById(875498870);
  if (!name || !notes) throw new Error('The expected questions were not found.');
  PropertiesService.getScriptProperties().setProperty('FORM_ID', form.getId());
  console.log('Ready. Deploy as a Web app: Execute as Me; Who has access: Anyone.');
}

/** POST contains the name and notes; status checks never expose those values. */
function doPost(e) {
  const p = e && e.parameter || {};
  const id = String(p.requestId || '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) return text_('Invalid request.');
  const name = String(p.name || '').trim();
  const notes = String(p.notes || '').trim();
  if (!name || name.length > 80 || notes.length > 2000 || String(p.website || '')) return text_('Invalid reply.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return text_('Busy; retry this same request.');
  try {
    const properties = PropertiesService.getScriptProperties();
    const key = 'receipt:' + id;
    if (properties.getProperty(key)) return text_('Request already received.');
    const formId = properties.getProperty('FORM_ID');
    if (!formId) return text_('Run setup first.');
    const form = FormApp.openById(formId);
    if (!form.isAcceptingResponses()) {
      properties.setProperty(key, JSON.stringify({ status: 'error', at: Date.now() }));
      return text_('Replies are closed.');
    }
    // Reserve the ID before writing so retries cannot create another response.
    properties.setProperty(key, JSON.stringify({ status: 'pending', at: Date.now() }));
    try {
      form.createResponse()
        .withItemResponse(form.getItemById(283174906).asTextItem().createResponse(name))
        .withItemResponse(form.getItemById(875498870).asParagraphTextItem().createResponse(notes || 'None'))
        .submit();
      properties.setProperty(key, JSON.stringify({ status: 'saved', at: Date.now() }));
    } catch (error) {
      // Keep an uncertain request pending. A retry must not risk a duplicate reply.
      console.error('Could not confirm the form response. Check Google Forms responses.');
    }
    return text_('Received.');
  } finally {
    lock.releaseLock();
  }
}

/** JSONP returns only the receipt status for a random, unguessable request ID. */
function doGet(e) {
  const p = e && e.parameter || {};
  const callback = String(p.callback || '');
  const id = String(p.requestId || '');
  if (!/^rsvp_[a-f0-9]+$/.test(callback) || !/^[a-f0-9-]{36}$/i.test(id)) return text_('RSVP service.');
  const properties = PropertiesService.getScriptProperties();
  let status = properties.getProperty('FORM_ID') ? 'waiting' : 'not_configured';
  const receipt = properties.getProperty('receipt:' + id);
  if (receipt) status = JSON.parse(receipt).status;
  return ContentService.createTextOutput(callback + '(' + JSON.stringify({ status: status }) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function text_(message) {
  return ContentService.createTextOutput(message);
}
