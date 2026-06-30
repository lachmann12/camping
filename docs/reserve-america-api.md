# Reserve America Data Sources

How to fetch camping availability from NY State Parks (Reserve America / Aspira).

**Target campground (initial):** [Beaver Pond State Park](https://newyorkstateparks.reserveamerica.com/camping/beaver-pond-state-park/r/campgroundDetails.do?contractCode=NY&parkId=392)

| Field | Value |
|-------|-------|
| `contractCode` | `NY` |
| `parkId` | `392` |
| Base host | `https://newyorkstateparks.reserveamerica.com` |
| Slug path | `/camping/beaver-pond-state-park/r` |

---

## Summary

Reserve America does **not** expose a public JSON REST API for live availability. The site uses **server-rendered HTML** and **HTML fragment endpoints** called by its own JavaScript (`executePaging` / `makeHttpRequest`).

This project uses a small **Node proxy** (`server/`) because:

1. Browsers cannot call Reserve America directly (CORS).
2. A `JSESSIONID` cookie is required (established by visiting the campground page first).
3. Responses are HTML that must be parsed.

The official Active Network API (`api.amp.active.com`) is documented but currently returns **"Developer Inactive"** for public keys and has unreliable availability fields.

---

## Endpoints

### 1. Session bootstrap (required first)

```
GET /camping/{slug}/r/campgroundDetails.do?contractCode=NY&parkId=392
```

Sets `JSESSIONID` cookie. All subsequent requests must send this cookie.

### 2. Calendar matrix (2-week availability grid)

Used by the **Date Range Availability** tab. Returns an HTML fragment (`#csiterst`) swapped into the page via AJAX.

```
GET /camping/{slug}/r/campsiteCalendar.do
    ?page=matrix
    &calarvdate=MM/DD/YYYY
    &contractCode=NY
    &parkId=392
```

| Param | Description |
|-------|-------------|
| `page` | `matrix` for 2-week grid; `calendar` for paginated calendar list |
| `calarvdate` | Start date for the 2-week window (`MM/DD/YYYY`) |
| `startIdx` | Pagination offset (0, 25, 50, …) — 25 sites per page |

**Response parsing:**

- Summary: `N site(s) available out of M site(s)`
- Each available day cell:
  ```html
  <a class='avail' id='avail_{siteId}_{offset}'
     aria-label='A for {siteName} on {dateLabel}'
     href='...arvdate=M/D/YYYY&lengthOfStay=1'>A</a>
  ```
- Unavailable cells: `<div class='td status r'>R</div>` (reserved)
- Status letters: `A` = available, `R` = reserved/unavailable

**Navigate weeks:**

```
/campsiteCalendar.do?page=matrix&calarvdate=07/03/2026&contractCode=NY&parkId=392
```

### 3. Date search (specific arrival + length of stay)

Same form the UI "Search Available" button submits.

```
POST /camping/{slug}/r/campgroundDetails.do?contractCode=NY&parkId=392
Content-Type: application/x-www-form-urlencoded

contractCode=NY
parkId=392
siteTypeFilter=ALL
submitSiteForm=true
search=site
campingDate=MM/DD/YYYY
lengthOfStay={nights}
campingDateFlex=
```

**Response parsing:**

- Summary: `N site(s) available out of M site(s)`
- Available site row:
  ```html
  <div class='td sitescompareselectorbtn{siteId}'>
    available<br>
    <a class='book now' href='...campsiteDetails.do?siteId=...'>See Details</a>
  </div>
  ```
- Unavailable: `not available` or `Not Available`

### 4. Pagination (site list)

```
GET /campsitePaging.do?contractCode=NY&parkId=392&startIdx=25
GET /campsiteCalendar.do?page=calendar&contractCode=NY&parkId=392&calarvdate=null&sitepage=true&startIdx=25
```

---

## curl examples

```bash
BASE="https://newyorkstateparks.reserveamerica.com"
CG="$BASE/camping/beaver-pond-state-park/r/campgroundDetails.do?contractCode=NY&parkId=392"

# 1. Session
curl -sL -c cookies.txt -b cookies.txt "$CG" -o /dev/null

# 2. 2-week matrix starting Jun 20
curl -sL -b cookies.txt \
  "$BASE/camping/beaver-pond-state-park/r/campsiteCalendar.do?page=matrix&calarvdate=06/20/2026&contractCode=NY&parkId=392"

# 3. Search Jun 28 for 2 nights
curl -sL -b cookies.txt -X POST "$CG" \
  -d "contractCode=NY&parkId=392&siteTypeFilter=ALL&submitSiteForm=true&search=site&campingDate=06/28/2026&lengthOfStay=2&campingDateFlex="
```

---

## Official Active Network API (not used)

Documented at [developer.active.com](https://developer.active.com/docs/read/Campsite_Search_API):

```
GET http://api.amp.active.com/camping/campsites
    ?contractCode=NY
    &parkId=392
    &arvdate=MM/DD/YYYY
    &lengthOfStay=2
    &api_key={key}
```

Returns XML. Requires registration. Availability field (`availabilityStatus`) has been reported removed/unreliable. Sample public key returns **"Developer Inactive"**.

---

## Booking links

Direct link to book a specific site on a specific date:

```
/camping/beaver-pond-state-park/r/campsiteDetails.do
    ?contractCode=NY
    &siteId={siteId}
    &parkId=392
    &arvdate=MM/DD/YYYY
    &lengthOfStay={nights}
```

---

## Rate limiting & etiquette

- Cache responses briefly (this app caches sessions ~10 min).
- Do not hammer the server — Reserve America is a shared public booking system.
- HTML structure can change without notice; parsers may need updates.

---

## References

- [camply](https://github.com/juftin/camply) — Python campsite finder (Reserve America support in progress)
- [reserve-america-scraper](https://github.com/streeter/reserve-america-scraper) — Archived Python scraper using mechanize + form POST