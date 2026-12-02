# El Paso Dust Map

An interactive web page about dust storms and breathing health in El Paso, Texas.
It was made for the SCI 1301 Border Science capstone showcase at The University of Texas at El Paso
by Angela Villarreal, Jester Moya, Jonathan Kim and Valentina Medina.

A visitor uses it for about 2 minutes on a laptop or phone:

1. **Map.** NASA's monthly dust layer (MERRA-2) with a month slider, Previous and Next buttons and a Play button.
   State lines, the US-Mexico border, city labels and a color legend are drawn on top.
   A **Map / Globe** switch shows the same layer and month on a 3D globe.
2. **Live AQI.** The current US AQI for El Paso, colored by AQI category. If the request fails, the AQI card is hidden.
3. **Three steps.** Predict the dustiest month, interpret the map and our airport data, and decide what to do on a dusty day.

Central message: dust season in El Paso runs from about February to July, and dusty days are linked to more
breathing problems, so check the AQI and protect your lungs.

The site is plain HTML, CSS and JavaScript. It has no backend and no build step.
It collects no personal data and uses no cookies, analytics or login.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | Styles |
| `app.js` | Map, globe, month timeline, live AQI and the three-step activity |
| `data/borders.js` | State lines, country borders and coastlines, made from Natural Earth |
| `vendor/leaflet/` | Leaflet 1.9.4 and its license |
| `licenses/` | License text for code this project reuses |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Run it on your computer

You need Python 3 (already on macOS) or any other static file server.

```bash
cd el-paso-dust-map
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The computer needs an internet connection, because the dust pictures
come from NASA and the AQI number comes from Open-Meteo.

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

## Dust layer settings

These values were read from NASA's
[WMTS capabilities file](https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml)
on 2026-12-02. They are not guessed.

| Setting | Value |
| --- | --- |
| Layer | `MERRA2_Dust_Surface_Mass_Concentration_Monthly` |
| TileMatrixSet | `GoogleMapsCompatible_Level6` (zoom 0 to 6) |
| Format | `image/png` |
| Dates | Monthly, `1980-01-01` to `2026-10-01` |
| Legend | 0 to 9.0e-08 kg/m³, shown on the page as 0 to 90 µg/m³ |

Tile URL pattern:

```
https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{layer}/default/{YYYY-MM-DD}/{TileMatrixSet}/{z}/{y}/{x}.png
```

The slider runs from January 2015 to October 2026. When NASA adds newer months, change `LAST_YEAR` and
`LAST_MONTH` near the top of `app.js`.

## Globe view

The globe uses [CesiumJS](https://cesium.com/platform/cesiumjs/) 1.136. The library is not stored in this project.
The page loads it from `cesium.com` only when a visitor presses **Globe**, so the flat map stays fast.
No Cesium ion token, key or account is used. The globe shows only the NASA GIBS dust layer and the border lines.
If the library does not load, the page goes back to the flat map and says so.

## Data on the page

- **Bar chart.** Dusty days per month at El Paso International Airport, 2015 to 2025 combined, January to December:
  `9, 28, 32, 29, 31, 28, 29, 21, 7, 3, 5, 4` (total 226). Our team counted these from Iowa Environmental Mesonet ASOS reports.
  The numbers are in `app.js` as `DUSTY_DAYS`.
- **AQI categories.** Names, ranges and one-line meanings are from AirNow "AQI Basics".
- **Live AQI.** Open-Meteo returns a model estimate for the grid cell around El Paso. It is not a monitor reading.

## Sources

- NASA GIBS / MERRA-2, dust layer: <https://nasa-gibs.github.io/gibs-api-docs/>.
  We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS),
  part of NASA's Earth Science Data and Information System (ESDIS).
- Open-Meteo Air Quality API, data from the Copernicus Atmosphere Monitoring Service (CAMS), live AQI:
  <https://open-meteo.com/en/docs/air-quality-api>
- Iowa Environmental Mesonet ASOS data for El Paso International Airport, 2015 to 2025, bar chart:
  <https://mesonet.agron.iastate.edu/request/download.phtml>
- AirNow, AQI Basics: <https://www.airnow.gov/aqi/aqi-basics/>
- American Lung Association, Dust Storms: <https://www.lung.org/clean-air/emergencies-and-natural-disasters/dust-storms>
- Grineski et al. 2011, Environmental Research: <https://doi.org/10.1016/j.envres.2011.06.007>
- Herrera-Molina et al. 2021, Atmosphere: <https://doi.org/10.3390/atmos12111413>
- Natural Earth, state lines, country borders and coastlines: <https://www.naturalearthdata.com/>

## Limitations

- The dust layer is a computer model's monthly estimate, not a direct measurement.
- The bar chart comes from one airport station.
- Studies show a link between dust and breathing problems, not proof of cause.

## Licenses of reused code and data

| What | Where in this project | License |
| --- | --- | --- |
| [Leaflet](https://leafletjs.com/) 1.9.4 | `vendor/leaflet/` | BSD 2-Clause. See `vendor/leaflet/LICENSE`. |
| [NASA GIBS Web Examples](https://github.com/nasa-gibs/gibs-web-examples) | The GIBS layer setup for Leaflet and for Cesium and the 1px tile-gap workaround in `app.js` follow the Leaflet and Cesium examples. Changed for this project: different layer, monthly dates, zoom limits. | Apache License 2.0. Copyright 2013 - 2026 United States Government as represented by the Administrator of the National Aeronautics and Space Administration. See `licenses/gibs-web-examples-LICENSE.txt`. |
| [CesiumJS](https://github.com/CesiumGS/cesium) 1.136 | Loaded from `cesium.com` when the Globe view is opened. Not copied into this project. | Apache License 2.0 |
| [Natural Earth](https://www.naturalearthdata.com/) vector data | `data/borders.js` (cut to North America and simplified) | Public domain |
| NASA GIBS imagery | Loaded from NASA when the page is open | Free to use. NASA asks for the acknowledgement written under Sources. |
| Open-Meteo air quality data | Loaded from Open-Meteo when the page is open | CC BY 4.0. Free for non-commercial use, no key needed. |
| AirNow AQI category text | `app.js` | US government work, public domain |

No code or assets were copied from iqair.com, windy.com or any other closed site.
