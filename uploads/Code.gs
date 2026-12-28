/**
 * DJ Spark Productions: planning portal file uploads.
 *
 * The wedding planner (portal.js) posts a file here. It is saved into
 * "DJ Spark Portal Uploads / Event <DJEP event ID>" in the Drive of the account
 * that deployed this script, and its link is returned so the planner can store it
 * in the DJEP answer.
 *
 * Uses the narrow drive.file permission: this script can only see and change
 * files and folders it created itself, never the rest of your Drive.
 */

var ROOT_NAME = 'DJ Spark Portal Uploads';
var MAX_BYTES = 15 * 1024 * 1024; // 15 MB
var ALLOWED = {
  'application/pdf': true,
  'image/jpeg': true,
  'image/png': true,
  'image/webp': true,
  'image/gif': true,
  'image/heic': true,
  'image/heif': true
};

function doGet() {
  return reply({ ok: true, service: 'djsp-uploads' });
}

function doPost(e) {
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var eventId = String(p.eventId || '');
    if (!/^\d{4,9}$/.test(eventId)) return reply({ ok: false, error: 'This planner is missing its event number.' });

    var type = String(p.mimeType || '').toLowerCase();
    if (!ALLOWED[type]) return reply({ ok: false, error: 'Please upload a PDF or an image (JPG, PNG, HEIC).' });

    var bytes = Utilities.base64Decode(String(p.data || ''));
    if (!bytes.length) return reply({ ok: false, error: 'That file looks empty.' });
    if (bytes.length > MAX_BYTES) return reply({ ok: false, error: 'That file is over 15 MB. Please send a smaller version.' });

    var folder = eventFolder(eventId);
    var label = String(p.field || '').replace(/[^\w &\/-]/g, '').slice(0, 40);
    var safeName = String(p.filename || 'upload').replace(/[^\w.\- ()]/g, '_').slice(0, 80);
    var stamp = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd');
    var name = (label ? label + ' - ' : '') + stamp + ' - ' + safeName;

    var file = folder.createFile(Utilities.newBlob(bytes, type, name));
    try {
      // So you and your assigned DJ can open it from the DJEP event.
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (err) { /* Workspace policy may block link sharing; the file is still saved. */ }

    return reply({ ok: true, url: file.getUrl(), name: file.getName() });
  } catch (err) {
    return reply({ ok: false, error: 'Upload failed. Please try again.' });
  }
}

// Folder IDs are remembered in script properties, because drive.file cannot search Drive by name.
function eventFolder(eventId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties();
    var root = getById(props.getProperty('ROOT_ID'));
    if (!root) {
      root = DriveApp.createFolder(ROOT_NAME);
      props.setProperty('ROOT_ID', root.getId());
    }
    var key = 'EV_' + eventId;
    var folder = getById(props.getProperty(key));
    if (!folder) {
      folder = root.createFolder('Event ' + eventId);
      props.setProperty(key, folder.getId());
    }
    return folder;
  } finally {
    lock.releaseLock();
  }
}

function getById(id) {
  if (!id) return null;
  try {
    var f = DriveApp.getFolderById(id);
    return f.isTrashed() ? null : f;
  } catch (err) {
    return null;
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
