/*
 * DJ Spark Productions: brand theme for every page of the DJEP client portal.
 * Loaded from DJEP's "Custom Scripting Code" setting (Website Tools > Client Portal).
 * It only turns on for the clients in ONLY_CLIENTS, unless FOR_EVERYONE is true.
 * If anything goes wrong it leaves the page as DJEP made it.
 */
(function () {
  'use strict';
  var VERSION = '0.1.2';
  var FOR_EVERYONE = false;
  var ONLY_CLIENTS = ['449627']; // ZZ TEST Jordan Taylor

  if (window.__djsbBrand) return; // load once
  window.__djsbBrand = VERSION;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Some pages (Event Details, Make a Payment) don't show the client ID, so
  // remember it from the pages that do (Home is always the first page).
  function clientId() {
    var s = document.getElementById('clientIDspan');
    var id = s ? s.textContent.trim() : '';
    try {
      if (id) sessionStorage.setItem('djsbClient', id);
      else id = sessionStorage.getItem('djsbClient') || '';
    } catch (e) {}
    return id;
  }

  function eventInfo() {
    var idSpan = document.getElementById('upcomingeventid');
    var id = idSpan ? idSpan.textContent.trim() : '';
    if (!id) return null;
    var box = document.getElementById('info_' + id);
    var dateSpan = document.querySelector('.event_date_' + id);
    var info = { id: id, wedding: false, date: null };
    if (box) info.wedding = /Event Type:\s*Wedding/i.test(box.textContent);
    if (dateSpan) {
      var m = dateSpan.textContent.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) info.date = new Date(+m[3], +m[1] - 1, +m[2]);
    }
    return info;
  }

  function welcome(box) {
    var ev = eventInfo();
    var wedding = !ev || ev.wedding;
    var noun = wedding ? 'wedding' : 'event';
    var plan = wedding ? 'Wedding Plan' : 'Event Plan';

    box.innerHTML = '';
    box.classList.add('djsb-welcome');
    box.appendChild(el('p', 'djsb-eyebrow', 'DJ Spark Productions'));
    box.appendChild(el('h1', 'djep-h1 djsb-title', 'Welcome to your ' + noun + ' planning hub'));

    if (ev && ev.date) {
      var line = el('p', 'djsb-date');
      line.appendChild(el('span', null, ev.date.toLocaleDateString('en-US',
        { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })));
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var days = Math.round((ev.date - today) / 86400000);
      if (days > 1) line.appendChild(el('span', 'djsb-chip', days + ' days to go'));
      else if (days === 1) line.appendChild(el('span', 'djsb-chip', 'Tomorrow!'));
      else if (days === 0) line.appendChild(el('span', 'djsb-chip', 'Today!'));
      box.appendChild(line);
    }

    box.appendChild(el('p', 'djsb-lead', 'Everything for your ' + noun + ' lives here. Start with your ' +
      plan + '. It saves as you go, so you can come back and finish it any time.'));

    if (ev) {
      var cta = el('div', 'djsb-cta');
      var a1 = el('a', 'djsb-btn djsb-btn-primary djsb-plan-link', 'Open your ' + plan);
      a1.href = 'planmyevent.asp?eventid=' + encodeURIComponent(ev.id);
      var a2 = el('a', 'djsb-btn', 'Event details');
      a2.href = 'eventdetails.asp?eventid=' + encodeURIComponent(ev.id);
      cta.appendChild(a1);
      cta.appendChild(a2);
      box.appendChild(cta);
    }

    var steps = el('div', 'djsb-steps');
    [
      ['Plan your day', wedding ? 'Music, timeline and the moments that matter most.' : 'Music, timeline and the details that matter most.'],
      ['Check your details', 'Event info, your package and payments, all in My Events.'],
      ['Questions?', 'Reach us any time from Contact. We are happy to help.']
    ].forEach(function (s, i) {
      var d = el('div', 'djsb-step');
      d.appendChild(el('i', null, String(i + 1)));
      d.appendChild(el('b', null, s[0]));
      d.appendChild(el('span', null, s[1]));
      steps.appendChild(d);
    });
    box.appendChild(steps);
  }

  // "Plan My Event" goes straight into the plan's edit page, when the event has
  // a plan the couple can still edit. Otherwise the button keeps DJEP's link.
  function directPlanLinks() {
    var links = [].slice.call(document.querySelectorAll('a.djep-planeventbutton, a.djsb-plan-link'));
    var byEvent = {};
    links.forEach(function (a) {
      var m = (a.getAttribute('href') || '').match(/planmyevent\.asp\?eventid=(\d+)/i);
      if (m) (byEvent[m[1]] = byEvent[m[1]] || []).push(a);
    });
    Object.keys(byEvent).forEach(function (id) {
      var editUrl = 'planningforms.asp?action=edit_primary_planning_form&eventid=' + id;
      var xhr = new XMLHttpRequest();
      xhr.open('GET', 'planmyevent.asp?eventid=' + id);
      xhr.onload = function () {
        if (xhr.status !== 200) return;
        if (xhr.responseText.indexOf('action=edit_primary_planning_form&eventid=' + id) < 0 &&
            xhr.responseText.indexOf('action=edit_primary_planning_form&amp;eventid=' + id) < 0) return;
        byEvent[id].forEach(function (a) { a.href = editUrl; });
      };
      xhr.send();
    });
  }

  ready(function () {
    try {
      if (!FOR_EVERYONE && ONLY_CLIENTS.indexOf(clientId()) < 0) return;
      document.documentElement.classList.add('djsb');
      var box = document.querySelector('.djep-welcometextbox');
      if (box) welcome(box);
      directPlanLinks();
    } catch (err) {
      document.documentElement.classList.remove('djsb');
      if (window.console) console.warn('DJ Spark brand theme off:', err);
    }
  });
})();
