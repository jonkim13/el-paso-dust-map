# El Paso Dust Map

An interactive web page about dust storms and breathing health in El Paso, Texas.
It was made for the SCI 1301 Border Science capstone showcase at The University of Texas at El Paso
by Angela Villarreal, Jester Moya, Jonathan Kim and Valentina Medina.

A visitor uses it for about 2 minutes on a laptop or phone:

1. **Globe.** A dark 3D globe with moving wind lines and a dust overlay. The globe is
   [earth.nullschool.net](https://earth.nullschool.net/), shown inside the page. A timeline slider picks any day of 2025
   (at 2100 UTC, mid-afternoon in El Paso). Three dust storm days and one clear day are marked on the slider.
   The page opens on the newest data. "Start over" goes back to that view.
   Every view uses the same zoom, close in on the El Paso region.
   A switch above the timeline changes the color overlay between Dust and PM10. The globe can be dragged and zoomed.
   A color key next to the switch shows which colors mean less and more. Its colors are our own close match to
   the globe's colors, written as a CSS gradient.
2. **Three steps.** Predict the dustiest month, interpret a storm on the globe, and decide what to do on a dusty day.
   One step shows at a time. After an answer, the page shows the result and a "Next" button that opens the next step.
3. **Live AQI.** The current US AQI for El Paso, colored by AQI category. If the request fails, the AQI card is hidden.

Central message: dust season in El Paso runs from about February to July, and dusty days are linked to more
breathing problems, so check the AQI and protect your lungs.

The site is plain HTML, CSS and JavaScript. It has no backend, no build step and no libraries.

## Globe credit

Globe: [earth.nullschool.net](https://earth.nullschool.net/) by Cameron Beccario, Nullschool Technologies Inc.
Data sources are listed on that site's [About page](https://earth.nullschool.net/about).
For the views used here, nullschool's own menu names these sources: wind from GFS (US National Weather Service),
dust from GEOS-5 (NASA GMAO) and PM10 from CAMS (Copernicus).

No nullschool code or imagery is copied into this project. The page only loads the live site in an iframe.

## What changed in this version

- Removed the Leaflet flat map, the Cesium globe, the Map/Globe switch, the NASA GIBS month slider and the border data file.
  Their libraries, license files and README sections are gone too.
- Added the nullschool globe with a 2025 timeline slider and a Dust / PM10 switch.
- Dark page design. On a laptop the activity is beside the globe. On a phone the globe stays at the top of the
  screen and the activity scrolls under it.
- Step 1 now shows the bar chart right after the guess. Step 2 is a question about the March 18, 2025 storm.
- Step 3 feedback no longer has inhaler or medication advice.
- Kept: the bar chart data, the live AQI card and the sources footer.
- Removed from the page: the Limitations and About sections of the footer and the note under the AQI number.
  The limitations and the privacy notes are still in this README.

## Embedding check (2026-12-02)

**Terms.** The nullschool [About page](https://earth.nullschool.net/about) and the company site
[nullschool.net](https://nullschool.net/) have no terms of use and no rule about embedding or framing.
The only related text is "contact inquiries@nullschool.net for licensing or other questions" and
"Copyright (c) 2026 Nullschool Technologies Inc." So embedding is not forbidden, and it is also not given in writing.
If the team wants written permission, email that address.

**Technical test.** The site sends no `X-Frame-Options` header and no `Content-Security-Policy: frame-ancestors` header.
In the browser the globe loads inside the iframe, the wind animation runs, the globe can be dragged, and the console
shows no errors. When it is inside a frame, nullschool adds its own "powered by Nullschool Technologies" label.
This page cuts that label off (see "Views"). Nullschool is credited in the line under the globe and in the Sources list.

**One limit found.** Changing only the part of the address after `#` does not update the embedded globe.
The page makes a new iframe each time the day or the overlay changes. Each view takes a few seconds to load.
While the slider is moving, the page waits until it has been still for 0.6 seconds before it loads the globe.

**Switch to turn embedding off.** At the top of `app.js`, set `EMBED_GLOBE` to `false`.
The globe area then shows a short note with a link. The visitor picks a day, opens the globe in a new tab with
that link, and is told to come back to this tab for the questions.

## Views

Address format, checked in the browser:

```
https://earth.nullschool.net/#YYYY/MM/DD/HHMMZ/particulates/surface/level/overlay=NAME/orthographic=-106.49,31.76,ZOOM
```

- `NAME` is `duexttau` for Dust (dust extinction, aerosol optical thickness) or `pm10` for PM10.
  Both names are the ones nullschool's menu puts in the address.
- The word `current` in place of the date shows the newest data.
- `ZOOM` is the radius of the globe in pixels. The page works it out from the width of the globe area.
  Every view uses the same rule, so the zoom does not change between "Right now" and a day on the timeline.
- Every view starts with El Paso in the middle. The page draws its own "El Paso" label there.
  The page cannot see inside the frame, so it cannot move the label when the visitor turns the globe.
  With a mouse, when the visitor clicks or drags the globe, the label is swapped for a "Back to El Paso" button.
  That button loads the starting view again, and the label comes back.
  On a touch screen the page gets no sign when a finger moves the globe, so a clear cover lies over the globe
  and a "Move the globe" button takes the cover off and makes the same swap. Until that button is pressed,
  a swipe on the globe scrolls the page.
- The bottom 176 pixels of the embedded page are cut off (`CROP_BOTTOM` in `app.js`). That strip holds nullschool's
  "earth" menu button and the box with coordinates that nullschool shows when the globe is clicked.
  The top 24 pixels are cut off too (`CROP_TOP`). That strip holds nullschool's "powered by Nullschool Technologies"
  label. Nullschool has not given permission to hide it. To show it again, set `CROP_TOP` to `0`.
  Because more is cut from the bottom than from the top, the latitude in the address is a few degrees south of
  El Paso. This puts El Paso in the middle of the part that shows.
- Adding `/loc=-106.49,31.76` to the address makes nullschool show its own ring and a box with coordinates,
  wind and the overlay value at El Paso. The page does not use it. A click on the globe moves that ring,
  so it cannot be used as a fixed El Paso marker.

Values nullschool showed at El Paso (31.76 N, 106.49 W) for the days marked on the timeline:

| Marked day | Time (UTC) | Dust (DUex) | PM10 | Wind |
| --- | --- | --- | --- | --- |
| Dust storm, March 18, 2025 | 2100Z | 0.0365 | 170 µg/m³ | from 270° at 68 km/h |
| Dust storm, April 27, 2025 | 2100Z | 0.0310 | 80 µg/m³ | from 240° at 56 km/h |
| Dust storm, March 4, 2025 | 2100Z | 0.0378 | 67 µg/m³ | from 280° at 40 km/h |
| Clear day, December 2, 2025 | 2100Z | 0.0041 | 8 µg/m³ | from 250° at 25 km/h |

All three storm days show dust over the El Paso region, so none was dropped. The other days of 2025 were not checked one by one.
2100Z is 3:00 PM in El Paso during daylight time and 2:00 PM in winter.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | Styles |
| `app.js` | Globe timeline, live AQI and the three-step activity |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Run it on your computer

You need Python 3 (already on macOS) or any other static file server.

```bash
cd el-paso-dust-map
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The computer needs an internet connection, because the globe comes from
earth.nullschool.net and the AQI number comes from Open-Meteo.

## Deploy with GitHub Pages

1. Create a new **public** repository on GitHub named `el-paso-dust-map`. Do not add a README or license there.
2. Push this folder to it:

   ```bash
   cd el-paso-dust-map
   git remote add origin https://github.com/YOUR-USERNAME/el-paso-dust-map.git
   git push -u origin main
   ```

3. On GitHub, open the repository, then **Settings**, then **Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to `main` and folder to `/ (root)`. Press **Save**.
5. Wait 1 to 2 minutes. The site is then at `https://YOUR-USERNAME.github.io/el-paso-dust-map/`.

To update the site later, commit and push again. GitHub Pages republishes by itself.

`index.html` loads `style.css?v=7` and `app.js?v=7`. When either file changes, raise that number in `index.html`.
Phones keep old copies of these files, and the new number makes them fetch the new ones.

## Data on the page

- **Bar chart.** Dusty days per month at El Paso International Airport, 2015 to 2025 combined, January to December:
  `9, 28, 32, 29, 31, 28, 29, 21, 7, 3, 5, 4` (total 226). Our team counted these from Iowa Environmental Mesonet ASOS reports.
  The numbers are in `app.js` as `DUSTY_DAYS`.
- **AQI categories.** Names, ranges and one-line meanings are from AirNow "AQI Basics".
- **Live AQI.** Open-Meteo returns a model estimate for the grid cell around El Paso. It is not a monitor reading.

### "The data" section

Three charts above the Sources list. They are drawn in `app.js` and `index.html` as plain SVG and HTML bars, with no chart library.

1. **Dusty days by month.** The same `DUSTY_DAYS` numbers as the Step 1 chart. February to July has 177 of the 226
   dusty days, which is 78%.
2. **Dust storms: a typical year and 2025.** 1.8 storms in an average year and 10 in 2025 through April 27.
   Both numbers are from Thomas Gill, The University of Texas at El Paso, quoted in the NASA Earth Observatory
   article "Dusty Days Are Here Again for El Paso" (April 30, 2025). A dust storm there means dust cut visibility
   below half a mile.
3. **PM10 hour by hour on March 18, 2025 and December 2, 2025.** Hourly PM10 from the Open-Meteo Air Quality API
   (CAMS model) for latitude 31.76, longitude -106.49. The values were fetched on 2026-12-03 and saved in `app.js`
   as `PM10_STORM` and `PM10_CLEAR`, so the chart makes no live request. They are model estimates, not monitor readings.
   The March 18 peak is 271 µg/m³ at 5 PM. The average of the 24 March 18 values is 140 µg/m³.
   The dashed line is the EPA 24-hour PM10 standard, 150 µg/m³, which applies to a 24-hour average.
   Hours are El Paso clock time. With `timezone=auto` the API used UTC-7 for both days, but El Paso was on
   daylight time (UTC-6) on March 18, 2025. The March values were taken from a `timezone=GMT` request and moved by 6 hours.
   These numbers differ from the PM10 values nullschool showed for the same times (see "Views"); the two sites
   process the CAMS data differently.

## Privacy

This page collects no personal data and has no analytics, cookies or login of its own.
Answers are kept in the page's memory and are erased on reload.

The embedded globe is a separate website. Nullschool's [privacy policy](https://nullschool.net/privacy) says its
site uses Google Analytics and Cloudflare cookies. Those run inside the globe frame, under nullschool's policy.
Setting `EMBED_GLOBE` to `false` stops this, because the globe then opens only when a visitor chooses to go there.
The page itself no longer shows this privacy note.

## Sources

- earth.nullschool.net by Cameron Beccario, globe, wind and dust pictures: <https://earth.nullschool.net/>
- Open-Meteo Air Quality API, data from the Copernicus Atmosphere Monitoring Service (CAMS), live AQI:
  <https://open-meteo.com/en/docs/air-quality-api>
- Iowa Environmental Mesonet ASOS data for El Paso International Airport, 2015 to 2025, bar chart:
  <https://mesonet.agron.iastate.edu/request/download.phtml>
- NASA Earth Observatory, "Dusty Days Are Here Again for El Paso," April 30, 2025, dust storm counts:
  <https://earthobservatory.nasa.gov/images/154230/dusty-days-are-here-again-for-el-paso>
- AirNow, AQI Basics: <https://www.airnow.gov/aqi/aqi-basics/>
- American Lung Association, Dust Storms: <https://www.lung.org/clean-air/emergencies-and-natural-disasters/dust-storms>
- Grineski et al. 2011, Environmental Research: <https://doi.org/10.1016/j.envres.2011.06.007>
- Herrera-Molina et al. 2021, Atmosphere: <https://doi.org/10.3390/atmos12111413>

## Limitations

- The globe shows estimates from computer weather and air models, not direct measurements.
- The bar chart comes from one airport station.
- Studies show a link between dust and breathing problems, not proof of cause.

## Licenses

| What | How it is used | License or terms |
| --- | --- | --- |
| earth.nullschool.net | Shown live in an iframe. Nothing is copied. | Copyright Nullschool Technologies Inc. No published embedding terms. See "Embedding check" above. |
| Open-Meteo air quality data | Loaded from Open-Meteo when the page is open | CC BY 4.0. Free for non-commercial use, no key needed. |
| AirNow AQI category text | `app.js` | US government work, public domain |

No code or assets were copied from iqair.com, windy.com or any other closed site.
The IQAir Earth page was used only as a reference for how the page should look.
