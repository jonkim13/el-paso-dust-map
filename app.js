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
  // false: do not embed it. The day buttons open nullschool in a new tab.
  var EMBED_GLOBE = true;

  var NULLSCHOOL = 'https://earth.nullschool.net/';
  var EL_PASO = '-106.49,31.76'; // longitude,latitude

  // Address format, checked in the browser on 2026-12-02:
  // #<date>/particulates/surface/level/overlay=<name>/orthographic=<lon>,<lat>,<zoom>/loc=<lon>,<lat>
  // <date> is YYYY/MM/DD/HHMMZ (UTC) or the word "current".
  // 2100Z is 3:00 PM in El Paso during daylight time and 2:00 PM in winter.
  var PRESETS = [
    { id: 'now', kind: 'Right now', date: '', time: 'current', wholeGlobe: true,
      when: 'the newest data' },
    { id: 'mar18', kind: 'Dust storm', date: 'March 18, 2025', time: '2025/03/18/2100Z',
      when: 'March 18, 2025 at 3:00 PM El Paso time' },
    { id: 'apr27', kind: 'Dust storm', date: 'April 27, 2025', time: '2025/04/27/2100Z',
      when: 'April 27, 2025 at 3:00 PM El Paso time' },
    { id: 'mar4', kind: 'Dust storm', date: 'March 4, 2025', time: '2025/03/04/2100Z',
      when: 'March 4, 2025 at 2:00 PM El Paso time' },
    { id: 'clear', kind: 'Clear day', date: 'December 2, 2025', time: '2025/12/02/2100Z',
      when: 'December 2, 2025 at 2:00 PM El Paso time' }
  ];

  // Overlay names are the ones nullschool uses in its own menu and address.
  var OVERLAYS = {
    dust: { param: 'duexttau',
      text: 'Color shows dust in the air: dark blue and purple mean little dust, green and yellow mean more.' },
    pm10: { param: 'pm10',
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
  // Globe: earth.nullschool.net in an iframe
  // ---------------------------------------------------------------------
  var frame = $('globe-frame');
  var presetGroup = $('presets');
  var overlayGroup = $('overlays');
  var currentPreset = PRESETS[0];
  var currentOverlay = 'dust';

  function viewUrl(preset, overlay) {
    // The last number is the radius of the globe in pixels.
    var zoom = preset.wholeGlobe
      ? Math.max(120, Math.round(Math.min(frame.clientWidth, frame.clientHeight) * 0.46))
      : Math.max(700, Math.min(1500, Math.round(frame.clientWidth * 1.9)));
    return NULLSCHOOL + '#' + preset.time + '/particulates/surface/level/overlay=' +
      OVERLAYS[overlay].param + '/orthographic=' + EL_PASO + ',' + zoom + '/loc=' + EL_PASO;
  }

  function showView(preset, overlay) {
    currentPreset = preset;
    currentOverlay = overlay;
    var url = viewUrl(preset, overlay);

    setPressed(presetGroup, presetGroup.querySelector('[data-preset="' + preset.id + '"]'));
    setPressed(overlayGroup, overlayGroup.querySelector('[data-overlay="' + overlay + '"]'));
    $('open-view').href = url;
    $('view-caption').innerHTML = '<strong>Showing ' + preset.when + '.</strong> ' + OVERLAYS[overlay].text +
      ' The moving lines show wind. The green ring marks El Paso. Drag the globe to turn it.';

    if (!EMBED_GLOBE) { return; }
    // A new iframe is made for each view. Changing only the part of the address
    // after "#" does not update nullschool when it is inside a frame.
    var iframe = document.createElement('iframe');
    iframe.title = 'Globe of wind and dust from earth.nullschool.net';
    iframe.src = url;
    frame.textContent = '';
    frame.appendChild(iframe);
  }

  PRESETS.forEach(function (preset) {
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-preset', preset.id);
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = '<span class="kind">' + preset.kind + '</span>' +
      (preset.date ? '<span class="date">' + preset.date + '</span>' : '');
    button.addEventListener('click', function () {
      showView(preset, currentOverlay);
      if (!EMBED_GLOBE) { window.open(viewUrl(preset, currentOverlay), '_blank', 'noopener'); }
    });
    presetGroup.appendChild(button);
  });

  overlayGroup.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (button) { showView(currentPreset, button.getAttribute('data-overlay')); }
  });

  if (!EMBED_GLOBE) {
    frame.innerHTML = '<p class="no-embed">Press a day below. The globe opens at earth.nullschool.net in a new tab. ' +
      'Come back to this tab for the questions.</p>';
  }

  function presetById(id) {
    return PRESETS.filter(function (preset) { return preset.id === id; })[0];
  }

  // Used by the activity buttons. If the globe is not fully on the screen,
  // jump to it.
  function openPreset(id) {
    showView(presetById(id), currentOverlay);
    if (!EMBED_GLOBE) {
      window.open(viewUrl(currentPreset, currentOverlay), '_blank', 'noopener');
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
    $('step2-locked').hidden = true;
    $('step2-body').hidden = false;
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
  $('open-storm').addEventListener('click', function () { openPreset('mar18'); });
  $('open-clear').addEventListener('click', function () { openPreset('clear'); });
  sourceButtons.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) { return; }
    setPressed(sourceButtons, button);
    $('source-feedback').textContent = SOURCE_FEEDBACK[button.getAttribute('data-choice')];
    $('compare').hidden = false;
    $('step3-locked').hidden = true;
    $('step3-body').hidden = false;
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
    $('step2-body').hidden = true;
    $('step2-locked').hidden = false;
    $('step3-body').hidden = true;
    $('step3-locked').hidden = false;
    showView(PRESETS[0], 'dust');
    window.scrollTo(0, 0);
  });

  showView(PRESETS[0], 'dust');
})();
