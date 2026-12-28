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

    var folderId = eventFolder(eventId);
    var label = String(p.field || '').replace(/[^\w &\/-]/g, '').slice(0, 40);
    var safeName = String(p.filename || 'upload').replace(/[^\w.\- ()]/g, '_').slice(0, 80);
    var stamp = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd');
    var name = (label ? label + ' - ' : '') + stamp + ' - ' + safeName;

    var file = uploadFile(folderId, name, type, bytes);
    try {
      // So you and your assigned DJ can open it from the DJEP event.
      api('post', 'https://www.googleapis.com/drive/v3/files/' + file.id + '/permissions', { role: 'reader', type: 'anyone' });
    } catch (err) { console.warn('Link sharing blocked: ' + err); }

    return reply({ ok: true, url: file.webViewLink, name: file.name });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'Upload failed. Please try again.' });
  }
}

// ---- Drive API (works with the narrow drive.file permission) -------------

function api(method, url, body) {
  var res = UrlFetchApp.fetch(url, {
    method: method,
    contentType: 'application/json',
    payload: body ? JSON.stringify(body) : null,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  if (code >= 300) throw new Error('Drive API ' + code + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || '{}');
}

function folderAlive(id) {
  if (!id) return false;
  try {
    var f = api('get', 'https://www.googleapis.com/drive/v3/files/' + id + '?fields=id,trashed');
    return !f.trashed;
  } catch (err) {
    return false;
  }
}

function createFolder(name, parentId) {
  var body = { name: name, mimeType: 'application/vnd.google-apps.folder' };
  if (parentId) body.parents = [parentId];
  return api('post', 'https://www.googleapis.com/drive/v3/files?fields=id', body).id;
}

function uploadFile(folderId, name, type, bytes) {
  var boundary = 'djsp' + Utilities.getUuid().replace(/-/g, '');
  var meta = JSON.stringify({ name: name, parents: [folderId] });
  var head = Utilities.newBlob('--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta +
    '\r\n--' + boundary + '\r\nContent-Type: ' + type + '\r\n\r\n').getBytes();
  var tail = Utilities.newBlob('\r\n--' + boundary + '--').getBytes();
  var res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
    method: 'post',
    contentType: 'multipart/related; boundary=' + boundary,
    payload: head.concat(bytes, tail),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() >= 300) throw new Error('Upload ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText());
}

// Folder IDs are remembered in script properties, because drive.file cannot search Drive by name.
function eventFolder(eventId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties();
    var rootId = props.getProperty('ROOT_ID');
    if (!folderAlive(rootId)) {
      rootId = createFolder(ROOT_NAME);
      props.setProperty('ROOT_ID', rootId);
    }
    var key = 'EV_' + eventId;
    var id = props.getProperty(key);
    if (!folderAlive(id)) {
      id = createFolder('Event ' + eventId, rootId);
      props.setProperty(key, id);
    }
    return id;
  } finally {
    lock.releaseLock();
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
