/*
 * El Paso Dust Map
 * SCI 1301 Border Science capstone, UTEP.
 *
 * The way the NASA GIBS layer is wired into Leaflet (tile URL template, layer
 * options and the 1px tile-gap workaround at the bottom of this file) and into
 * Cesium (imagery provider and viewer options) follows the Leaflet and Cesium
 * examples in NASA's GIBS Web Examples:
 * https://github.com/nasa-gibs/gibs-web-examples
 * Copyright 2013 - 2026 United States Government as represented by the
 * Administrator of the National Aeronautics and Space Administration.
 * Licensed under the Apache License, Version 2.0.
 * http://www.apache.org/licenses/LICENSE-2.0
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // Settings. The dust layer values were read from
  // https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml
  // on 2026-12-02: TileMatrixSet GoogleMapsCompatible_Level6, format image/png,
  // monthly dates from 1980-01-01 to 2026-10-01.
  // To show newer months later, change LAST_YEAR and LAST_MONTH.
  // ---------------------------------------------------------------------
  var GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
  var DUST_LAYER = 'MERRA2_Dust_Surface_Mass_Concentration_Monthly';
  var DUST_MATRIX = 'GoogleMapsCompatible_Level6';
  var DUST_MAX_ZOOM = 6;

  var FIRST_YEAR = 2015;
  var LAST_YEAR = 2026;
  var LAST_MONTH = 10; // October
  var MONTH_COUNT = (LAST_YEAR - FIRST_YEAR) * 12 + LAST_MONTH;
  var START_INDEX = (2025 - FIRST_YEAR) * 12; // January 2025

  var EL_PASO = [31.76, -106.49];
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
  var MONTHS_TO_VIEW = 6;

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

  // Labels. minZoom keeps labels from overlapping when the map is zoomed out.
  var CITIES = [
    { name: 'Phoenix', at: [33.45, -112.07], minZoom: 3 },
    { name: 'Dallas', at: [32.78, -96.80], minZoom: 3 },
    { name: 'San Antonio', at: [29.42, -98.49], minZoom: 3 },
    { name: 'Denver', at: [39.74, -104.99], minZoom: 3 },
    { name: 'Monterrey', at: [25.69, -100.32], minZoom: 3 },
    { name: 'Albuquerque', at: [35.08, -106.65], minZoom: 5 },
    { name: 'Chihuahua City', at: [28.63, -106.07], minZoom: 5 },
    { name: 'Lubbock', at: [33.58, -101.86], minZoom: 5 },
    { name: 'Hermosillo', at: [29.07, -110.96], minZoom: 5 },
    { name: 'Tucson', at: [32.22, -110.97], minZoom: 5 },
    { name: 'Midland', at: [32.00, -102.08], minZoom: 5 },
    { name: 'Amarillo', at: [35.22, -101.83], minZoom: 5 },
    { name: 'Houston', at: [29.76, -95.37], minZoom: 5 },
    { name: 'Las Cruces', at: [32.32, -106.76], minZoom: 7 }
  ];
  var STATES = [
    { name: 'Texas', at: [31.0, -98.9], minZoom: 3 },
    { name: 'New Mexico', at: [34.0, -105.9], minZoom: 3 },
    { name: 'Arizona', at: [35.5, -111.7], minZoom: 3 },
    { name: 'Chihuahua', at: [27.3, -106.9], minZoom: 3 },
    { name: 'Sonora', at: [29.9, -111.2], minZoom: 5 },
    { name: 'Coahuila', at: [28.0, -101.9], minZoom: 5 }
  ];

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }

  function monthName(index) {
    return MONTHS[index % 12] + ' ' + (FIRST_YEAR + Math.floor(index / 12));
  }

  // GIBS needs the date as YYYY-MM-DD. Monthly layers use the first of the month.
  function monthDate(index) {
    var month = (index % 12) + 1;
    return (FIRST_YEAR + Math.floor(index / 12)) + '-' + (month < 10 ? '0' : '') + month + '-01';
  }

  // ---------------------------------------------------------------------
  // Map
  // ---------------------------------------------------------------------
  var mapEl = $('map');
  var wide = mapEl.clientWidth >= 640;

  var map = L.map('map', {
    center: EL_PASO,
    zoom: wide ? 5 : 4,
    minZoom: 3,
    maxZoom: 7,
    maxBounds: [[-5, -170], [65, -40]],
    // Do not take over page scrolling: no wheel zoom, and on phones the map
    // moves with two fingers while one finger scrolls the page.
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    fadeAnimation: !reducedMotion,
    zoomAnimation: !reducedMotion,
    markerZoomAnimation: !reducedMotion
  });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');

  var dustTemplate = GIBS + '{layer}/default/{time}/{tileMatrixSet}/{z}/{y}/{x}.png';
  var worldBounds = [[-85.0511287776, -179.999999975], [85.0511287776, 179.999999975]];

  function createDustLayer(index) {
    return L.tileLayer(dustTemplate, {
      layer: DUST_LAYER,
      tileMatrixSet: DUST_MATRIX,
      time: monthDate(index),
      tileSize: 256,
      maxNativeZoom: DUST_MAX_ZOOM,
      maxZoom: 7,
      noWrap: true,
      // Prevent Leaflet from retrieving non-existent tiles on the borders.
      bounds: worldBounds,
      attribution: 'Dust: <a href="https://earthdata.nasa.gov/gibs">NASA ESDIS GIBS</a>, MERRA-2'
    });
  }

  // State lines, country borders and coastlines (data/borders.js, from Natural Earth).
  var borders = window.BORDER_DATA;
  var lineOptions = { interactive: false, lineJoin: 'round', lineCap: 'round' };
  L.polyline(borders.coast, L.extend({ color: '#3a322a', weight: 1, opacity: 0.8 }, lineOptions)).addTo(map);
  L.polyline(borders.states, L.extend({ color: '#3a322a', weight: 1.2, opacity: 0.75 }, lineOptions)).addTo(map);
  // Country borders, including the US-Mexico border: white edge under a thick dark line.
  L.polyline(borders.countries, L.extend({ color: '#ffffff', weight: 5, opacity: 0.9 }, lineOptions)).addTo(map);
  L.polyline(borders.countries, L.extend({ color: '#1f1b16', weight: 2.5, opacity: 1 }, lineOptions)).addTo(map);
  map.attributionControl.addAttribution('Borders: <a href="https://www.naturalearthdata.com/">Natural Earth</a>');

  // Place labels
  var labels = STATES.map(function (s) {
    return {
      minZoom: s.minZoom,
      marker: L.marker(s.at, {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: '', iconSize: [0, 0], html: '<span class="state-label">' + s.name + '</span>' })
      })
    };
  }).concat(CITIES.map(function (c) {
    return {
      minZoom: c.minZoom,
      marker: L.marker(c.at, {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: '', iconSize: [0, 0], iconAnchor: [4, 9], html: '<span class="city-label">' + c.name + '</span>' })
      })
    };
  }));
  function showLabelsForZoom() {
    var zoom = map.getZoom();
    labels.forEach(function (label) {
      if (zoom >= label.minZoom) { label.marker.addTo(map); } else { label.marker.remove(); }
    });
    mapEl.classList.toggle('zoomed-out', zoom < 5);
  }
  map.on('zoomend', showLabelsForZoom);
  showLabelsForZoom();

  // El Paso marker: a small ring on the city, so the dust color under it stays
  // visible, and a badge beside it. The badge is empty until the live AQI arrives.
  function elPasoIcon(badgeHtml) {
    return L.divIcon({
      className: 'ep-icon',
      iconSize: [64, 64],
      iconAnchor: [54, 10],
      html: '<span class="ep-stem"></span><span class="ep-ring"></span>' + badgeHtml +
        '<span class="ep-name">El Paso</span>'
    });
  }
  var elPasoMarker = L.marker(EL_PASO, {
    icon: elPasoIcon(''),
    title: 'El Paso',
    zIndexOffset: 1000
  }).addTo(map);

  // ---------------------------------------------------------------------
  // Month timeline
  // ---------------------------------------------------------------------
  var slider = $('month-slider');
  var monthLabel = $('month-label');
  var mapStatus = $('map-status');
  var playButton = $('play');
  var prevButton = $('prev-month');
  var nextButton = $('next-month');

  slider.max = MONTH_COUNT - 1;
  $('slider-start').textContent = 'Jan ' + FIRST_YEAR;
  $('slider-end').textContent = MONTHS_SHORT[LAST_MONTH - 1] + ' ' + LAST_YEAR;

  var currentIndex = -1;
  var dustLayers = []; // oldest first; older ones are removed when a newer one has loaded
  var monthListeners = [];

  function setMonth(index, fromUser) {
    index = Math.max(0, Math.min(MONTH_COUNT - 1, index));
    if (index === currentIndex) { return; }
    currentIndex = index;

    slider.value = index;
    slider.setAttribute('aria-valuetext', monthName(index));
    monthLabel.textContent = monthName(index);
    prevButton.disabled = index === 0;
    nextButton.disabled = index === MONTH_COUNT - 1;
    mapStatus.textContent = '';

    var layer = createDustLayer(index);
    layer.on('load', function () {
      var position = dustLayers.indexOf(layer);
      if (position < 0) { return; }
      dustLayers.splice(0, position).forEach(function (old) { map.removeLayer(old); });
    });
    layer.on('tileerror', function () {
      if (dustLayers[dustLayers.length - 1] === layer) {
        mapStatus.textContent = 'The dust picture for ' + monthName(index) + ' did not load. Check the internet connection.';
      }
    });
    dustLayers.push(layer);
    layer.addTo(map);

    monthListeners.forEach(function (listener) { listener(index, !!fromUser); });
  }

  slider.addEventListener('input', function () {
    stopPlay();
    setMonth(Number(slider.value), true);
  });
  prevButton.addEventListener('click', function () {
    stopPlay();
    setMonth(currentIndex - 1, true);
  });
  nextButton.addEventListener('click', function () {
    stopPlay();
    setMonth(currentIndex + 1, true);
  });

  // Play: show January to December of the selected year, one month at a time.
  var playTimer = null;
  function stopPlay() {
    if (playTimer === null) { return; }
    clearInterval(playTimer);
    playTimer = null;
    playButton.textContent = 'Play this year';
    playButton.setAttribute('aria-pressed', 'false');
  }
  function startPlay() {
    var first = Math.floor(currentIndex / 12) * 12;
    var last = Math.min(first + 11, MONTH_COUNT - 1);
    playButton.textContent = 'Stop';
    playButton.setAttribute('aria-pressed', 'true');
    setMonth(first, true);
    playTimer = setInterval(function () {
      if (currentIndex >= last) { stopPlay(); return; }
      setMonth(currentIndex + 1, true);
      if (currentIndex >= last) { stopPlay(); }
    }, reducedMotion ? 2500 : 1500);
  }
  playButton.setAttribute('aria-pressed', 'false');
  playButton.addEventListener('click', function () {
    if (playTimer === null) { startPlay(); } else { stopPlay(); }
  });

  // ---------------------------------------------------------------------
  // Live AQI for El Paso. If the request fails, the card stays hidden.
  // ---------------------------------------------------------------------
  var liveAqi = null;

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

    liveAqi = { value: aqi, color: level.color };
    updateGlobeMarker();

    var summary = 'El Paso. Current US AQI ' + aqi + ', ' + level.name;
    elPasoMarker.setIcon(elPasoIcon(
      '<span class="ep-badge" style="background:' + level.color + ';color:' + level.ink + '">' + aqi + '</span>'));
    var element = elPasoMarker.getElement();
    if (element) {
      element.setAttribute('title', summary);
      element.setAttribute('aria-label', summary);
    }
    elPasoMarker.bindPopup('<strong>El Paso</strong><br>Current US AQI: ' + aqi + '<br>' + level.name);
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
  var guess = null;
  var viewed = {};
  var viewedCount = 0;
  var chartShown = false;

  var guessButtons = $('guess-buttons');
  var mapHint = $('map-hint');

  MONTHS.forEach(function (name, month) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = MONTHS_SHORT[month];
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () { setGuess(month); });
    guessButtons.appendChild(button);
  });

  function setGuess(month) {
    if (chartShown) { return; }
    var first = guess === null;
    guess = month;
    Array.prototype.forEach.call(guessButtons.children, function (button, i) {
      button.setAttribute('aria-pressed', i === month ? 'true' : 'false');
    });
    $('guess-result').textContent = 'Your guess: ' + MONTHS[month] + '. Now go to Step 2.';
    $('step2-locked').hidden = true;
    $('step2-body').hidden = false;
    if (first) { updateViewed(); }
  }

  function updateViewed() {
    var shown = Math.min(viewedCount, MONTHS_TO_VIEW);
    $('viewed-count').textContent = 'Months viewed: ' + shown + ' of ' + MONTHS_TO_VIEW;
    if (chartShown) {
      mapHint.innerHTML = 'The chart is ready. <a href="#step2">Go to Step 2</a>';
    } else {
      mapHint.textContent = 'Step 2: watch the color over El Paso. Months viewed: ' + shown + ' of ' + MONTHS_TO_VIEW + '.';
    }
  }

  monthListeners.push(function (index, fromUser) {
    if (guess === null || chartShown || !fromUser) { return; }
    if (!viewed[index]) {
      viewed[index] = true;
      viewedCount++;
    }
    if (viewedCount >= MONTHS_TO_VIEW) { showChart(); }
    updateViewed();
  });

  function showChart() {
    chartShown = true;
    var max = Math.max.apply(null, DUSTY_DAYS);
    var total = DUSTY_DAYS.reduce(function (a, b) { return a + b; }, 0);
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
    } else if (guess >= 1 && guess <= 6) {
      result = 'You guessed ' + MONTHS[guess] + '. ' + MONTHS[guess] + ' is in dust season and had ' + DUSTY_DAYS[guess] +
        ' dusty days. March had the most: ' + DUSTY_DAYS[PEAK_MONTH] + '.';
    } else {
      result = 'You guessed ' + MONTHS[guess] + '. ' + MONTHS[guess] + ' had ' + DUSTY_DAYS[guess] +
        ' dusty days. March had the most: ' + DUSTY_DAYS[PEAK_MONTH] + '.';
    }
    $('chart-result').textContent = result;
    $('chart-compare').textContent = 'The airport recorded about ' + total + ' dusty days in these 11 years, most of them ' +
      'from February to July. Two separate sources, a NASA computer model (the map) and airport weather reports ' +
      '(this chart), show the same spring peak. At the airport the top month is March. In the NASA model it is ' +
      'usually April.';
    $('chart-area').hidden = false;
    $('viewed-count').hidden = true;

    Array.prototype.forEach.call(guessButtons.children, function (button) { button.disabled = true; });
    $('guess-result').textContent = 'Your guess: ' + MONTHS[guess] + '.';
    $('step3-locked').hidden = true;
    $('step3-body').hidden = false;
  }

  var FEEDBACK = {
    run: 'Wrong call. An AQI of 160 is in the Unhealthy range (151 to 200). Running makes you breathe faster and deeper, ' +
      'so more dust gets into your lungs. With asthma, this can start an attack. Stay inside instead.',
    mask: 'Second best. A well-fitted N95 mask blocks most dust particles, and a short trip means less dust breathed in. ' +
      'But at AQI 160 with asthma, staying inside is safer. Use the mask if you must go out.',
    inside: 'Best answer. Staying inside with the windows shut keeps most of the dust away from your lungs. ' +
      'Keep your inhaler close and wait until the AQI drops.'
  };
  var decideButtons = $('decide-buttons');
  decideButtons.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) { return; }
    Array.prototype.forEach.call(decideButtons.children, function (other) {
      other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
    });
    $('decide-feedback').textContent = FEEDBACK[button.getAttribute('data-choice')];
    $('takeaway').hidden = false;
  });

  $('restart').addEventListener('click', function () {
    stopPlay();
    guess = null;
    viewed = {};
    viewedCount = 0;
    chartShown = false;
    Array.prototype.forEach.call(guessButtons.children, function (button) {
      button.disabled = false;
      button.setAttribute('aria-pressed', 'false');
    });
    Array.prototype.forEach.call(decideButtons.children, function (button) {
      button.setAttribute('aria-pressed', 'false');
    });
    $('guess-result').textContent = '';
    $('viewed-count').hidden = false;
    $('chart-area').hidden = true;
    $('decide-feedback').textContent = '';
    $('takeaway').hidden = true;
    $('step2-body').hidden = true;
    $('step2-locked').hidden = false;
    $('step3-body').hidden = true;
    $('step3-locked').hidden = false;
    mapHint.textContent = '';
    setMonth(START_INDEX, false);
    $('activity-heading').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // ---------------------------------------------------------------------
  // Globe view (CesiumJS). The library is loaded only when "Globe" is pressed.
  // No Cesium ion token or account is used: the only imagery is the NASA GIBS
  // dust layer, wired in the way NASA's GIBS Web Examples do it for Cesium.
  // ---------------------------------------------------------------------
  var CESIUM_BASE = 'https://cesium.com/downloads/cesiumjs/releases/1.136/Build/Cesium/';
  var globeEl = $('globe');
  var viewMapButton = $('view-map');
  var viewGlobeButton = $('view-globe');
  var cesiumLoading = null;
  var viewer = null;
  var globeLayers = [];
  var globeMarker = null;
  var globeIndex = -1;
  var currentView = 'map';

  function loadCesium() {
    if (cesiumLoading) { return cesiumLoading; }
    cesiumLoading = new Promise(function (resolve, reject) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = CESIUM_BASE + 'Widgets/widgets.css';
      document.head.appendChild(css);
      var script = document.createElement('script');
      script.src = CESIUM_BASE + 'Cesium.js';
      script.onload = function () {
        if (window.Cesium) { resolve(); } else { reject(new Error('Cesium did not start')); }
      };
      script.onerror = function () {
        cesiumLoading = null;
        reject(new Error('Cesium did not load'));
      };
      document.head.appendChild(script);
    });
    return cesiumLoading;
  }

  function createGlobe() {
    var Cesium = window.Cesium;
    viewer = new Cesium.Viewer('globe', {
      baseLayer: false, // The dust layer is the only imagery
      baseLayerPicker: false,
      geocoder: false, // Cesium ion account needed for geocoder
      animation: false,
      timeline: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      skyBox: false,
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity
    });
    var scene = viewer.scene;
    scene.globe.baseColor = Cesium.Color.fromCssColorString('#fff7bc');
    scene.backgroundColor = Cesium.Color.fromCssColorString('#1f1b16');
    scene.screenSpaceCameraController.minimumZoomDistance = 800000;
    scene.screenSpaceCameraController.maximumZoomDistance = 25000000;
    if (reducedMotion) {
      scene.screenSpaceCameraController.inertiaSpin = 0;
      scene.screenSpaceCameraController.inertiaTranslate = 0;
      scene.screenSpaceCameraController.inertiaZoom = 0;
    }
    // Start height depends on the width of the globe, so Texas, New Mexico, Arizona
    // and Chihuahua fit on a phone and on a laptop.
    var startHeight = Math.max(2500000, Math.min(6500000, globeEl.clientWidth * 8100));
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(EL_PASO[1], EL_PASO[0], startHeight) });

    // When the newest month has finished loading, remove the older ones under it.
    scene.globe.tileLoadProgressEvent.addEventListener(function (queueLength) {
      if (queueLength === 0) {
        while (globeLayers.length > 1) { viewer.imageryLayers.remove(globeLayers.shift(), true); }
      }
    });

    // State lines, country borders and coastlines
    function addLines(lines, cssColor, width) {
      var color = Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.fromCssColorString(cssColor));
      var instances = lines.map(function (line) {
        var degrees = [];
        line.forEach(function (point) { degrees.push(point[1], point[0]); });
        return new Cesium.GeometryInstance({
          geometry: new Cesium.PolylineGeometry({
            positions: Cesium.Cartesian3.fromDegreesArray(degrees),
            width: width,
            arcType: Cesium.ArcType.RHUMB,
            vertexFormat: Cesium.PolylineColorAppearance.VERTEX_FORMAT
          }),
          attributes: { color: color }
        });
      });
      scene.primitives.add(new Cesium.Primitive({
        geometryInstances: instances,
        appearance: new Cesium.PolylineColorAppearance({ translucent: false })
      }));
    }
    addLines(borders.coast, '#3a322a', 1);
    addLines(borders.states, '#3a322a', 1);
    addLines(borders.countries, '#1f1b16', 3);

    // Labels. State names show at the start. City names show after zooming in,
    // so they do not overlap.
    var stateRange = new Cesium.DistanceDisplayCondition(0, startHeight * 2.2);
    var cityRange = new Cesium.DistanceDisplayCondition(0, startHeight * 0.7);
    function addLabel(name, at, font, point, range) {
      if (point) { point.distanceDisplayCondition = range; }
      return viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(at[1], at[0]),
        point: point,
        label: {
          text: name,
          font: font,
          fillColor: Cesium.Color.fromCssColorString('#1f1b16'),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 4,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          horizontalOrigin: point ? Cesium.HorizontalOrigin.LEFT : Cesium.HorizontalOrigin.CENTER,
          pixelOffset: new Cesium.Cartesian2(point ? 10 : 0, 0),
          distanceDisplayCondition: range
        }
      });
    }
    STATES.forEach(function (s) {
      addLabel(s.name.toUpperCase(), s.at, '700 12px sans-serif', null, s.minZoom <= 3 ? stateRange : cityRange);
    });
    CITIES.forEach(function (c) {
      if (c.minZoom > 5) { return; }
      addLabel(c.name, c.at, '600 13px sans-serif', {
        pixelSize: 6, color: Cesium.Color.fromCssColorString('#1f1b16'), outlineColor: Cesium.Color.WHITE, outlineWidth: 1
      }, cityRange);
    });
    // El Paso: a ring on the city and a label under it.
    globeMarker = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(EL_PASO[1], EL_PASO[0]),
      point: { pixelSize: 16, color: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString('#1f1b16'), outlineWidth: 3 },
      label: {
        text: 'El Paso',
        font: '800 15px sans-serif',
        fillColor: Cesium.Color.fromCssColorString('#1f1b16'),
        showBackground: true,
        backgroundColor: Cesium.Color.WHITE.withAlpha(0.9),
        backgroundPadding: new Cesium.Cartesian2(6, 4),
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 13)
      }
    });
    updateGlobeMarker();
  }

  function updateGlobeMarker() {
    if (!globeMarker || !liveAqi) { return; }
    globeMarker.label.text = 'El Paso: AQI ' + liveAqi.value;
    globeMarker.point.color = window.Cesium.Color.fromCssColorString(liveAqi.color);
    viewer.scene.requestRender();
  }

  function setGlobeMonth(index) {
    if (!viewer || index === globeIndex) { return; }
    globeIndex = index;
    var Cesium = window.Cesium;
    // Month of the imagery to display is appended to the imagery provider URL
    var provider = new Cesium.WebMapTileServiceImageryProvider({
      url: GIBS + 'wmts.cgi?TIME=' + monthDate(index),
      layer: DUST_LAYER,
      style: '',
      format: 'image/png',
      tileMatrixSetID: DUST_MATRIX,
      maximumLevel: DUST_MAX_ZOOM,
      tileWidth: 256,
      tileHeight: 256,
      tilingScheme: new Cesium.WebMercatorTilingScheme(),
      credit: 'Dust: NASA ESDIS GIBS, MERRA-2. Borders: Natural Earth.'
    });
    globeLayers.push(viewer.imageryLayers.addImageryProvider(provider));
    viewer.scene.requestRender();
  }

  function showView(next) {
    if (next === currentView) { return; }
    currentView = next;
    viewMapButton.setAttribute('aria-pressed', next === 'map' ? 'true' : 'false');
    viewGlobeButton.setAttribute('aria-pressed', next === 'globe' ? 'true' : 'false');
    mapEl.hidden = next !== 'map';
    globeEl.hidden = next !== 'globe';
    if (next === 'map') {
      map.invalidateSize();
      return;
    }
    mapStatus.textContent = viewer ? '' : 'Loading the globe.';
    loadCesium().then(function () {
      if (!viewer) { createGlobe(); }
      if (currentView === 'globe') { mapStatus.textContent = ''; }
      setGlobeMonth(currentIndex);
      viewer.resize();
      viewer.scene.requestRender();
    }).catch(function () {
      showView('map');
      mapStatus.textContent = 'The globe did not load. The flat map is shown.';
    });
  }

  viewMapButton.addEventListener('click', function () { showView('map'); });
  viewGlobeButton.addEventListener('click', function () { showView('globe'); });
  monthListeners.push(function (index) {
    if (currentView === 'globe') { setGlobeMonth(index); }
  });
  $('view-toggle').hidden = false;

  setMonth(START_INDEX, false);
})();

/*
 * Workaround for 1px lines appearing in some browsers due to fractional
 * transforms and resulting anti-aliasing. From NASA GIBS Web Examples
 * (Apache License 2.0), see the notice at the top of this file.
 * https://github.com/Leaflet/Leaflet/issues/3575
 */
(function () {
  var originalInitTile = L.GridLayer.prototype._initTile;
  L.GridLayer.include({
    _initTile: function (tile) {
      originalInitTile.call(this, tile);

      var tileSize = this.getTileSize();

      tile.style.width = tileSize.x + 1 + 'px';
      tile.style.height = tileSize.y + 1 + 'px';
    }
  });
})();
