/*
 * El Paso Dust Map
 * SCI 1301 Border Science capstone, UTEP.
 *
 * The globe is earth.nullschool.net by Cameron Beccario (Nullschool
 * Technologies Inc.), shown in an iframe. No nullschool code or imagery is
 * copied into this project.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------

  // true: show earth.nullschool.net inside this page.
  // false: do not embed it. The visitor opens each view in a new tab.
  var EMBED_GLOBE = true;

  var NULLSCHOOL = 'https://earth.nullschool.net/';
  var EL_PASO = { lon: -106.49, lat: 31.76 };

  // Pixels cut off the embedded page. The bottom strip holds nullschool's
  // "earth" menu button and the box with coordinates that nullschool shows when
  // the globe is clicked. Measured in the browser on 2026-12-02: together they
  // take the bottom 166px at phone and laptop sizes. The top strip holds
  // nullschool's "powered by Nullschool Technologies" label. The page's own
  // credit line under the globe names nullschool and links to it.
  var CROP_TOP = 24;
  var CROP_BOTTOM = 176;

  // Address format, checked in the browser on 2026-12-02:
  // #<date>/particulates/surface/level/overlay=<name>/orthographic=<lon>,<lat>,<zoom>
  // <date> is YYYY/MM/DD/HHMMZ (UTC) or the word "current".

  // The timeline has one stop for every day of this year, at 2100Z.
  // 2100Z is 3:00 PM in El Paso during daylight time and 2:00 PM in winter.
  var YEAR = 2025;
  var DAY_COUNT = 365;
  var DAY_MS = 86400000;
  var YEAR_START = Date.UTC(YEAR, 0, 1);
  var DAYLIGHT_TIME = { from: [3, 9], to: [11, 2] }; // March 9 to November 2, 2025

  // Days marked on the timeline. Dust over El Paso was checked on the globe
  // for each storm day.
  var MARKS = [
    { month: 3, day: 4, kind: 'storm' },
    { month: 3, day: 18, kind: 'storm' },
    { month: 4, day: 27, kind: 'storm' },
    { month: 12, day: 2, kind: 'clear' }
  ];

  // Overlay names are the ones nullschool uses in its own menu and address.
  var OVERLAYS = {
    // low and high are the labels at the two ends of the color key.
    // text is read out by screen readers in place of the color key.
    dust: { param: 'duexttau', low: 'Less dust', high: 'More dust',
      text: 'Color shows dust in the air: dark blue and purple mean little dust, green and yellow mean more.' },
    pm10: { param: 'pm10', low: 'Fewer particles', high: 'More particles',
      text: 'Color shows PM10, small particles near the ground: blue means few, yellow and red mean many.' }
  };

  var AQI_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality' +
    '?latitude=31.76&longitude=-106.49&current=us_aqi,pm10,dust&timezone=auto';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug',
    'Sep', 'Oct', 'Nov', 'Dec'];

  // Our team's count of dusty days at El Paso International Airport,
  // 2015-2025 combined, January to December.
  var DUSTY_DAYS = [9, 28, 32, 29, 31, 28, 29, 21, 7, 3, 5, 4];
  var PEAK_MONTH = 2; // March

  // Category names, ranges and one-line meanings are from AirNow "AQI Basics".
  var AQI_LEVELS = [
    { max: 50, name: 'Good', color: '#00e400', ink: '#000000',
      meaning: 'Air quality is satisfactory, and air pollution poses little or no risk.' },
    { max: 100, name: 'Moderate', color: '#ffff00', ink: '#000000',
      meaning: 'Air quality is acceptable. However, there may be a risk for some people, particularly those who are unusually sensitive to air pollution.' },
    { max: 150, name: 'Unhealthy for Sensitive Groups', color: '#ff7e00', ink: '#000000',
      meaning: 'Members of sensitive groups may experience health effects. The general public is less likely to be affected.' },
    { max: 200, name: 'Unhealthy', color: '#ff0000', ink: '#ffffff',
      meaning: 'Some members of the general public may experience health effects; members of sensitive groups may experience more serious health effects.' },
    { max: 300, name: 'Very Unhealthy', color: '#8f3f97', ink: '#ffffff',
      meaning: 'Health alert: The risk of health effects is increased for everyone.' },
    { max: Infinity, name: 'Hazardous', color: '#7e0023', ink: '#ffffff',
      meaning: 'Health warning of emergency conditions: everyone is more likely to be affected.' }
  ];

  function $(id) { return document.getElementById(id); }

  function setPressed(group, pressedButton) {
    Array.prototype.forEach.call(group.querySelectorAll('button'), function (button) {
      button.setAttribute('aria-pressed', button === pressedButton ? 'true' : 'false');
    });
  }

  // ---------------------------------------------------------------------
  // Globe: earth.nullschool.net in an iframe, with a timeline slider
  // ---------------------------------------------------------------------
  var frame = $('globe-frame');
  var overlayGroup = $('overlays');
  var slider = $('day-slider');

  if (!EMBED_GLOBE) {
    frame.innerHTML = '<p class="no-embed">Pick a day below, then <a id="open-view" target="_blank" rel="noopener" ' +
      'href="' + NULLSCHOOL + '">open the globe at earth.nullschool.net in a new tab</a>. ' +
      'Come back to this tab for the questions.</p>';
  }
  var currentDay = null; // null means "right now". Otherwise 0 (January 1) to 364.
  var currentOverlay = 'dust';
  var loadTimer = null;

  function dayIndex(month, day) {
    return Math.round((Date.UTC(YEAR, month - 1, day) - YEAR_START) / DAY_MS);
  }

  function twoDigits(number) { return (number < 10 ? '0' : '') + number; }

  function dayInfo(day) {
    if (day === null) { return { label: 'Right now', time: 'current', when: 'the newest data' }; }
    var date = new Date(YEAR_START + day * DAY_MS);
    var label = MONTHS[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + YEAR;
    var daylight = day >= dayIndex(DAYLIGHT_TIME.from[0], DAYLIGHT_TIME.from[1]) &&
      day < dayIndex(DAYLIGHT_TIME.to[0], DAYLIGHT_TIME.to[1]);
    return {
      label: label,
      time: YEAR + '/' + twoDigits(date.getUTCMonth() + 1) + '/' + twoDigits(date.getUTCDate()) + '/2100Z',
      when: label + ' at ' + (daylight ? '3:00' : '2:00') + ' PM El Paso time'
    };
  }

  function viewUrl(day, overlay) {
    // The last number is the radius of the globe in pixels. Every view uses the
    // same zoom, close in on the El Paso region.
    var zoom = Math.max(700, Math.min(1500, Math.round(frame.clientWidth * 1.9)));
    // More is cut off the bottom of the embedded page than off the top, so its
    // middle is below the middle of the globe area by half the difference. The
    // view is aimed that far south of El Paso, which puts El Paso in the middle
    // of the part that shows.
    var south = EMBED_GLOBE ? Math.asin((CROP_BOTTOM - CROP_TOP) / 2 / zoom) * 180 / Math.PI : 0;
    return NULLSCHOOL + '#' + dayInfo(day).time + '/particulates/surface/level/overlay=' +
      OVERLAYS[overlay].param + '/orthographic=' + EL_PASO.lon + ',' + (EL_PASO.lat - south).toFixed(2) + ',' + zoom;
  }

  // Our own "El Paso" label, drawn over the middle of the globe. Every view
  // starts with El Paso in the middle. This page cannot see what happens inside
  // the frame, so it cannot move the label when the visitor turns the globe.
  // The label must never stay on screen once the globe has moved, because it
  // would then point at the wrong place. So the label is swapped for a
  // "Back to El Paso" button, which loads the starting view again.
  //
  // With a mouse: the swap happens when the visitor clicks or drags the globe.
  // The page notices this because the frame takes the keyboard focus.
  //
  // With a finger: a touch inside the frame does not give the page any sign,
  // so the page cannot notice it. On touch screens a clear cover lies over the
  // globe and a "Move the globe" button takes the cover off and makes the
  // swap. Until then, a swipe on the globe scrolls the page.
  var TOUCH_SCREEN = window.matchMedia('(pointer: coarse)').matches;

  var marker = document.createElement('div');
  marker.className = 'ep-marker';
  marker.innerHTML = '<span class="ep-ring"></span><span class="ep-name">El Paso</span>';
  var cover = document.createElement('div');
  cover.className = 'globe-cover';
  var moveButton = document.createElement('button');
  moveButton.type = 'button';
  moveButton.className = 'globe-button';
  moveButton.textContent = 'Move the globe';
  var backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'globe-button';
  backButton.textContent = 'Back to El Paso';

  function freeGlobe() {
    marker.hidden = true;
    cover.hidden = true;
    moveButton.hidden = true;
    backButton.hidden = false;
  }
  moveButton.addEventListener('click', freeGlobe);
  backButton.addEventListener('click', function () { loadGlobe(); });
  setInterval(function () {
    var active = document.activeElement;
    if (active && active.tagName === 'IFRAME' && active.parentNode === frame) { freeGlobe(); }
  }, 250);

  function loadGlobe() {
    // A new iframe is made for each view. Changing only the part of the address
    // after "#" does not update nullschool when it is inside a frame.
    var iframe = document.createElement('iframe');
    iframe.title = 'Globe of wind and dust from earth.nullschool.net, centered on El Paso';
    iframe.src = viewUrl(currentDay, currentOverlay);
    iframe.style.marginTop = '-' + CROP_TOP + 'px';
    iframe.style.height = 'calc(100% + ' + (CROP_TOP + CROP_BOTTOM) + 'px)';
    marker.hidden = false;
    cover.hidden = !TOUCH_SCREEN;
    moveButton.hidden = !TOUCH_SCREEN;
    backButton.hidden = true;
    frame.textContent = '';
    frame.appendChild(iframe);
    frame.appendChild(cover);
    frame.appendChild(marker);
    frame.appendChild(moveButton);
    frame.appendChild(backButton);
  }

  // wait: true while the slider is moving, so the globe loads once the visitor
  // stops instead of once for every day passed.
  function showView(day, overlay, wait) {
    currentDay = day;
    currentOverlay = overlay;
    var info = dayInfo(day);

    // "Right now" is not a day on the 2025 timeline. The slider handle goes to
    // the start and is drawn hollow until the visitor picks a day.
    slider.value = day === null ? 0 : day;
    slider.classList.toggle('idle', day === null);
    slider.setAttribute('aria-valuetext', info.label);
    $('day-label').textContent = info.label;
    setPressed(overlayGroup, overlayGroup.querySelector('[data-overlay="' + overlay + '"]'));
    if (!EMBED_GLOBE) { $('open-view').href = viewUrl(day, overlay); }
    $('key-bar').className = 'key-bar ' + overlay;
    $('key-low').textContent = OVERLAYS[overlay].low;
    $('key-high').textContent = OVERLAYS[overlay].high;
    $('view-caption').textContent = 'Showing ' + info.when + '. ' + OVERLAYS[overlay].text +
      ' The moving lines show wind. Drag the globe to turn it.';

    clearTimeout(loadTimer);
    if (!EMBED_GLOBE) { return; }
    if (wait) { loadTimer = setTimeout(loadGlobe, 600); } else { loadGlobe(); }
  }

  slider.max = DAY_COUNT - 1;
  slider.addEventListener('input', function () { showView(Number(slider.value), currentOverlay, true); });

  overlayGroup.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (button) { showView(currentDay, button.getAttribute('data-overlay')); }
  });

  // Marks and month names along the slider. The slider thumb is 32px wide, so
  // its center moves from 16px to (width - 16px).
  function placeOnSlider(element, day) {
    element.style.left = 'calc(16px + (100% - 32px) * ' + (day / (DAY_COUNT - 1)).toFixed(4) + ')';
  }
  MARKS.forEach(function (mark) {
    var element = document.createElement('span');
    element.className = 'mark ' + mark.kind;
    element.textContent = mark.kind === 'storm' ? '\u25B2' : '\u25CF';
    placeOnSlider(element, dayIndex(mark.month, mark.day));
    $('day-marks').appendChild(element);
  });
  // Under the slider: a short line where each month starts, and the month name
  // in the middle of the month. Narrow screens show the first letter only.
  MONTHS_SHORT.forEach(function (name, month) {
    var start = dayIndex(month + 1, 1);
    var end = month === 11 ? DAY_COUNT - 1 : dayIndex(month + 2, 1);
    var tick = document.createElement('span');
    tick.className = 'tick';
    placeOnSlider(tick, start);
    var label = document.createElement('span');
    label.className = 'month-name';
    label.innerHTML = '<span class="long">' + name + '</span><span class="short">' + name.charAt(0) + '</span>';
    placeOnSlider(label, (start + end) / 2);
    $('month-ticks').appendChild(tick);
    $('month-ticks').appendChild(label);
  });


  // Used by the activity buttons. If the globe is not fully on the screen,
  // jump to it.
  function openDay(month, day) {
    showView(dayIndex(month, day), currentOverlay);
    if (!EMBED_GLOBE) {
      window.open(viewUrl(currentDay, currentOverlay), '_blank', 'noopener');
      return;
    }
    var box = frame.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      frame.scrollIntoView({ block: 'start' });
    }
  }

  // ---------------------------------------------------------------------
  // Live AQI for El Paso. If the request fails, the card stays hidden.
  // ---------------------------------------------------------------------
  function aqiLevel(aqi) {
    for (var i = 0; i < AQI_LEVELS.length; i++) {
      if (aqi <= AQI_LEVELS[i].max) { return AQI_LEVELS[i]; }
    }
    return AQI_LEVELS[AQI_LEVELS.length - 1];
  }

  function formatLocalTime(iso) {
    // Open-Meteo returns El Paso local time like "2026-12-02T15:00".
    var match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!match) { return ''; }
    var hour = Number(match[4]);
    var suffix = hour >= 12 ? 'PM' : 'AM';
    var hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return MONTHS[Number(match[2]) - 1] + ' ' + Number(match[3]) + ', ' + hour12 + ':' + match[5] + ' ' + suffix;
  }

  function showAqi(data) {
    var current = data && data.current;
    if (!current || typeof current.us_aqi !== 'number') { throw new Error('No AQI in response'); }
    var aqi = Math.round(current.us_aqi);
    var level = aqiLevel(aqi);

    $('aqi-value').textContent = aqi;
    $('aqi-badge').style.background = level.color;
    $('aqi-badge').style.color = level.ink;
    $('aqi-category').textContent = level.name;
    $('aqi-meaning').textContent = level.meaning;

    var details = [];
    if (typeof current.pm10 === 'number') { details.push('PM10 particles: ' + current.pm10 + ' µg/m³'); }
    if (typeof current.dust === 'number') { details.push('Dust: ' + current.dust + ' µg/m³'); }
    var time = formatLocalTime(current.time);
    if (time) { details.push('Time: ' + time + ', El Paso time'); }
    $('aqi-details').textContent = details.join('. ') + (details.length ? '.' : '');
    $('aqi-card').hidden = false;
  }

  fetch(AQI_URL)
    .then(function (response) {
      if (!response.ok) { throw new Error('AQI request failed: ' + response.status); }
      return response.json();
    })
    .then(showAqi)
    .catch(function () {
      $('aqi-card').hidden = true;
    });

  // ---------------------------------------------------------------------
  // Activity: Predict, Interpret, Decide. Answers are kept in memory only.
  // ---------------------------------------------------------------------
  var guessButtons = $('guess-buttons');
  var sourceButtons = $('source-buttons');
  var decideButtons = $('decide-buttons');

  // One step card shows at a time. The Next button of a step shows after its answer.
  function showStep(number) {
    [1, 2, 3].forEach(function (n) { $('step' + n).hidden = n !== number; });
  }

  function nextStep(number) {
    showStep(number);
    var step = $('step' + number);
    // The new card takes the place of the old one. If its top is off the screen,
    // or under the globe that stays at the top on a phone, bring it into view.
    var limit = getComputedStyle(frame).position === 'sticky' ? frame.getBoundingClientRect().bottom : 0;
    var top = step.getBoundingClientRect().top;
    if (top < limit + 8) { window.scrollBy(0, top - limit - 8); }
    var heading = step.querySelector('h3');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
  $('next1').addEventListener('click', function () { nextStep(2); });
  $('next2').addEventListener('click', function () { nextStep(3); });

  // Step 1: guess a month, then see the chart with the guess marked.
  MONTHS.forEach(function (name, month) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = MONTHS_SHORT[month];
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () { showChart(month, button); });
    guessButtons.appendChild(button);
  });

  function showChart(guess, guessButton) {
    setPressed(guessButtons, guessButton);
    Array.prototype.forEach.call(guessButtons.children, function (button) { button.disabled = true; });

    var max = Math.max.apply(null, DUSTY_DAYS);
    var chart = $('chart');
    chart.innerHTML = '';
    DUSTY_DAYS.forEach(function (days, month) {
      var tags = [];
      if (month === guess) { tags.push('Your guess'); }
      if (month === PEAK_MONTH) { tags.push('Most dusty days'); }
      var row = document.createElement('li');
      if (month === PEAK_MONTH) { row.className = 'peak'; }
      if (month === guess) { row.className += ' guess'; }
      row.innerHTML =
        '<span class="m">' + MONTHS_SHORT[month] + '</span>' +
        '<span class="track" aria-hidden="true"><span class="bar" style="width:' + (days / max * 100).toFixed(1) + '%"></span></span>' +
        '<span class="v">' + days + '<span class="visually-hidden"> dusty days</span></span>' +
        (tags.length ? '<span class="tags">&#9650; ' + tags.join(' and ') + '</span>' : '');
      chart.appendChild(row);
    });

    var result;
    if (guess === PEAK_MONTH) {
      result = 'You guessed March. That is correct. March had the most dusty days: ' + DUSTY_DAYS[PEAK_MONTH] + '.';
    } else {
      result = 'You guessed ' + MONTHS[guess] + '. ' + MONTHS[guess] + ' had ' + DUSTY_DAYS[guess] +
        ' dusty days. March had the most: ' + DUSTY_DAYS[PEAK_MONTH] + '.';
    }
    $('chart-result').textContent = result + ' Most dusty days come from February to July.';
    $('chart-area').hidden = false;
    $('next1').hidden = false;
    $('restart').hidden = false;
  }

  // Step 2: read the storm on the globe.
  var SOURCE_FEEDBACK = {
    gulf: 'Not this time. The Gulf of Mexico is east of El Paso and it is water. On the globe, the wind lines ' +
      'reach El Paso from the west.',
    land: 'Correct. The wind blows from the west and southwest. It picks up dust from dry land in Chihuahua and ' +
      'southern New Mexico and carries it east, over El Paso and into Texas.',
    pacific: 'Not this time. The wind does come from the west, but the Pacific Ocean is water. The dust comes ' +
      'from dry land much closer to El Paso.'
  };
  $('open-storm').addEventListener('click', function () { openDay(3, 18); });
  $('open-clear').addEventListener('click', function () { openDay(12, 2); });
  sourceButtons.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) { return; }
    setPressed(sourceButtons, button);
    $('source-feedback').textContent = SOURCE_FEEDBACK[button.getAttribute('data-choice')];
    $('compare').hidden = false;
    $('next2').hidden = false;
  });

  // Step 3: decide what to do.
  var DECIDE_FEEDBACK = {
    run: 'Wrong call at AQI 160. This level is Unhealthy (151 to 200). Running makes you breathe faster and ' +
      'deeper, so you breathe in more dust.',
    mask: 'Second best. A mask helps, and a short trip means less dust breathed in. At AQI 160 with asthma, ' +
      'staying inside is better.',
    inside: 'Best answer. Staying inside with the windows shut keeps most of the dust out of the air you breathe.'
  };
  decideButtons.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) { return; }
    setPressed(decideButtons, button);
    $('decide-feedback').textContent = DECIDE_FEEDBACK[button.getAttribute('data-choice')];
    $('takeaway').hidden = false;
  });

  $('restart').addEventListener('click', function () {
    Array.prototype.forEach.call(guessButtons.children, function (button) { button.disabled = false; });
    setPressed(guessButtons, null);
    setPressed(sourceButtons, null);
    setPressed(decideButtons, null);
    $('chart-area').hidden = true;
    $('source-feedback').textContent = '';
    $('compare').hidden = true;
    $('decide-feedback').textContent = '';
    $('takeaway').hidden = true;
    showStep(1);
    $('next1').hidden = true;
    $('next2').hidden = true;
    $('restart').hidden = true;
    showView(null, 'dust');
    window.scrollTo(0, 0);
  });

  // ---------------------------------------------------------------------
  // "The data" section: charts drawn as plain SVG. No chart library.
  // ---------------------------------------------------------------------

  // Hourly PM10 at El Paso (31.76 N, 106.49 W) in micrograms per cubic meter,
  // from the Open-Meteo Air Quality API (CAMS model). Fetched on 2026-12-03 and
  // saved here, so the chart does not depend on a live request.
  // Each list is hours 0 to 23 in El Paso clock time. March 18, 2025 was on
  // daylight time (UTC-6) and December 2, 2025 on standard time (UTC-7).
  // The API's "timezone=auto" used UTC-7 for both days, so the March hours
  // were taken from the UTC values and moved by 6 hours.
  var PM10_STORM = [100.8, 90.3, 84.1, 81.5, 75.9, 70.1, 71, 65, 68, 73.3, 69.8, 93.6,
    101.5, 130.9, 185.3, 237, 255.2, 271, 256.1, 243.1, 223.5, 190, 166.7, 161.6];
  var PM10_CLEAR = [19.4, 18.4, 18.2, 17.7, 16.7, 20.7, 21.2, 25.5, 31.5, 27, 20.5, 14.5,
    10.7, 9.4, 8.8, 8.7, 9, 7.8, 10.4, 15.1, 18.1, 19, 19.8, 19.3];
  var PM10_STANDARD = 150; // EPA 24-hour PM10 standard

  var SEASON_FIRST = 1; // February
  var SEASON_LAST = 6;  // July

  function hourLabel(hour) {
    return (hour % 12 === 0 ? 12 : hour % 12) + (hour < 12 ? ' AM' : ' PM');
  }

  // Chart 1: dusty days by month, with February to July marked as dust season.
  function drawMonthChart() {
    var W = 320, H = 232, left = 26, right = 4, top = 36, bottom = 22;
    var plotW = W - left - right, plotH = H - top - bottom, yMax = 35;
    var slot = plotW / 12, barW = 17, base = top + plotH;
    function y(value) { return base - value / yMax * plotH; }
    function n(number) { return number.toFixed(1); }

    var svg = '<rect class="season-band" x="' + n(left + slot * SEASON_FIRST) + '" y="' + (top - 18) +
      '" width="' + n(slot * (SEASON_LAST - SEASON_FIRST + 1)) + '" height="' + (plotH + 18) + '" rx="4"/>' +
      '<text class="band-label" x="' + n(left + slot * (SEASON_FIRST + SEASON_LAST + 1) / 2) + '" y="' + (top - 6) +
      '" text-anchor="middle">Dust season: Feb to Jul</text>' +
      '<text class="axis-title" x="0" y="10">Number of days</text>';
    [0, 10, 20, 30].forEach(function (tick) {
      svg += '<line class="' + (tick ? 'grid' : 'baseline') + '" x1="' + left + '" x2="' + (W - right) +
        '" y1="' + n(y(tick)) + '" y2="' + n(y(tick)) + '"/>' +
        '<text class="tick" x="' + (left - 5) + '" y="' + n(y(tick) + 3.5) + '" text-anchor="end">' + tick + '</text>';
    });
    DUSTY_DAYS.forEach(function (days, month) {
      var x = left + slot * month + (slot - barW) / 2, yTop = y(days), r = 3;
      var inSeason = month >= SEASON_FIRST && month <= SEASON_LAST;
      svg += '<path class="bar ' + (inSeason ? 'season' : 'other') + '" d="M' + n(x) + ',' + n(base) +
        'V' + n(yTop + r) + 'Q' + n(x) + ',' + n(yTop) + ' ' + n(x + r) + ',' + n(yTop) +
        'H' + n(x + barW - r) + 'Q' + n(x + barW) + ',' + n(yTop) + ' ' + n(x + barW) + ',' + n(yTop + r) +
        'V' + n(base) + 'Z"><title>' + MONTHS[month] + ': ' + days + ' dusty days</title></path>' +
        '<text class="value" x="' + n(x + barW / 2) + '" y="' + n(yTop - 4) + '" text-anchor="middle">' + days + '</text>' +
        '<text class="tick" x="' + n(x + barW / 2) + '" y="' + (base + 14) + '" text-anchor="middle">' + MONTHS_SHORT[month] + '</text>';
    });
    $('chart-months').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Bar chart of dusty days ' +
      'by month. February to July, the dust season, has 177 of the 226 dusty days. March has the most, 32.">' + svg + '</svg>';

    $('table-months').innerHTML = '<thead><tr><th scope="col">Month</th><th scope="col">Dusty days</th></tr></thead><tbody>' +
      DUSTY_DAYS.map(function (days, month) {
        return '<tr><th scope="row">' + MONTHS[month] + '</th><td>' + days + '</td></tr>';
      }).join('') + '</tbody>';
  }

  // Chart 3: PM10 hour by hour on the storm day and on the clear day.
  function drawStormChart() {
    var W = 320, H = 250, left = 30, right = 12, top = 24, bottom = 34;
    var plotW = W - left - right, plotH = H - top - bottom, yMax = 300, base = top + plotH;
    function x(hour) { return left + hour / 23 * plotW; }
    function y(value) { return base - value / yMax * plotH; }
    function n(number) { return number.toFixed(1); }
    function path(values) {
      return values.map(function (value, hour) { return (hour ? 'L' : 'M') + n(x(hour)) + ',' + n(y(value)); }).join('');
    }
    var peak = Math.max.apply(null, PM10_STORM);
    var peakHour = PM10_STORM.indexOf(peak);

    var svg = '<text class="axis-title" x="0" y="10">&micro;g/m&sup3;</text>';
    [0, 100, 200, 300].forEach(function (tick) {
      svg += '<line class="' + (tick ? 'grid' : 'baseline') + '" x1="' + left + '" x2="' + (W - right) +
        '" y1="' + n(y(tick)) + '" y2="' + n(y(tick)) + '"/>' +
        '<text class="tick" x="' + (left - 5) + '" y="' + n(y(tick) + 3.5) + '" text-anchor="end">' + tick + '</text>';
    });
    [0, 6, 12, 18, 23].forEach(function (hour) {
      svg += '<line class="baseline" x1="' + n(x(hour)) + '" x2="' + n(x(hour)) + '" y1="' + base + '" y2="' + (base + 4) + '"/>' +
        '<text class="tick" x="' + n(x(hour)) + '" y="' + (base + 15) + '" text-anchor="' +
        (hour === 0 ? 'start' : hour === 23 ? 'end' : 'middle') + '">' + hourLabel(hour) + '</text>';
    });
    svg += '<text class="axis-title" x="' + n(left + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle">Hour of the day, El Paso time</text>' +
      '<line class="standard" x1="' + left + '" x2="' + (W - right) + '" y1="' + n(y(PM10_STANDARD)) + '" y2="' + n(y(PM10_STANDARD)) + '"/>' +
      '<text class="note" x="' + (left + 4) + '" y="' + n(y(PM10_STANDARD) - 5) + '">EPA 24-hour PM10 standard</text>' +
      '<path class="line clear" d="' + path(PM10_CLEAR) + '"/>' +
      '<path class="line storm" d="' + path(PM10_STORM) + '"/>' +
      '<text class="note" x="' + (left + 4) + '" y="' + n(y(116)) + '">March 18: dust storm</text>' +
      '<text class="note" x="' + n(x(11)) + '" y="' + n(y(40)) + '">December 2: clear day</text>' +
      '<circle class="dot storm" cx="' + n(x(peakHour)) + '" cy="' + n(y(peak)) + '" r="4"/>' +
      '<text class="value" x="' + n(x(peakHour)) + '" y="' + n(y(peak) - 9) + '" text-anchor="middle">Peak: ' + peak +
      ' &micro;g/m&sup3; at ' + hourLabel(peakHour) + '</text>' +
      '<g class="cursor" visibility="hidden"><line class="cursor-line" y1="' + top + '" y2="' + base + '"/>' +
      '<circle class="dot storm" r="4"/><circle class="dot clear" r="4"/></g>';

    var holder = $('chart-storm');
    holder.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Line chart of PM10 by hour. ' +
      'On March 18, 2025 it rose from about 65 in the morning to a peak of ' + peak + ' micrograms per cubic meter at ' +
      hourLabel(peakHour) + '. On December 2, 2025 it stayed between 8 and 32. A dashed line marks the EPA 24-hour ' +
      'standard of 150.">' + svg + '</svg>';

    // Pointing at the chart, or touching it, reads out one hour.
    var chart = holder.querySelector('svg');
    var cursor = chart.querySelector('.cursor');
    function readHour(event) {
      var box = chart.getBoundingClientRect();
      var hour = Math.round(((event.clientX - box.left) / box.width * W - left) / plotW * 23);
      hour = Math.max(0, Math.min(23, hour));
      cursor.setAttribute('visibility', 'visible');
      cursor.querySelector('line').setAttribute('x1', n(x(hour)));
      cursor.querySelector('line').setAttribute('x2', n(x(hour)));
      cursor.querySelector('.storm').setAttribute('cx', n(x(hour)));
      cursor.querySelector('.storm').setAttribute('cy', n(y(PM10_STORM[hour])));
      cursor.querySelector('.clear').setAttribute('cx', n(x(hour)));
      cursor.querySelector('.clear').setAttribute('cy', n(y(PM10_CLEAR[hour])));
      $('storm-readout').innerHTML = '<strong>' + hourLabel(hour) + ':</strong> ' + PM10_STORM[hour] +
        ' &micro;g/m&sup3; on March 18, ' + PM10_CLEAR[hour] + ' &micro;g/m&sup3; on December 2.';
    }
    chart.addEventListener('pointermove', readHour);
    chart.addEventListener('pointerdown', readHour);

    $('table-storm').innerHTML = '<thead><tr><th scope="col">Hour</th><th scope="col">March 18, 2025</th>' +
      '<th scope="col">December 2, 2025</th></tr></thead><tbody>' +
      PM10_STORM.map(function (value, hour) {
        return '<tr><th scope="row">' + hourLabel(hour) + '</th><td>' + value + '</td><td>' + PM10_CLEAR[hour] + '</td></tr>';
      }).join('') + '</tbody>';
  }

  drawMonthChart();
  drawStormChart();

  showView(null, 'dust');
})();
