# CAMS Research Dashboard · منصة النشر العلمي

Interactive bilingual (English / العربية) dashboard of research publications by the **College of Applied Medical Sciences, King Khalid University (main campus, Abha)**. It is a static site for GitHub Pages: no server and no database.

## What it shows
- College totals: publications, citations, open-access share, yearly trend by department
- Highlights: top publishing department, top publishing faculty member, most cited paper, most productive year
- Each department: trend, faculty ranking, leading journals, full publication list
- Each faculty member: publications, citations, h-index (within this dataset), co-authors in the college
- Searchable publication list with filters and CSV export
- A year-range selector that applies to every view

## How a publication is counted
A paper counts when at least one author's printed affiliation names the College of Applied Medical Sciences (or one of its departments) at King Khalid University. Branch campuses (Khamis Mushait, Muhayil and others) are excluded. Former faculty, staff and students still count for the college; current faculty are matched by name against the official staff lists in `data/faculty.json`.

## Files
| File | Purpose |
|---|---|
| `index.html`, `assets/` | The site |
| `assets/logos/kku.svg`, `assets/logos/cams.svg` (or `.png`) | Official logos. The KKU logo is in place; add the college logo as `cams.svg` or `cams.png`. |
| `data/faculty.json` | Departments and current faculty (edit when staff change; add `aliases` for other spellings) |
| `data/publications.json`, `data/publications.js` | Generated data (do not edit by hand) |
| `data/imports/` | Optional Scopus CSV / Web of Science exports |
| `data/manual_publications.json` | Papers to add by hand |
| `scripts/update_data.py` | Refresh script (Python 3, standard library only) |
| `.github/workflows/update-data.yml` | Monthly automatic refresh |

## Updating the data
**Automatically:** the GitHub Action runs on the 1st of each month. Run it any time from *Actions → Update publication data → Run workflow*.

**On your computer:**
```bash
python3 scripts/update_data.py
git add data && git commit -m "Update data" && git push
```
Optional: a free OpenAlex API key (https://openalex.org/settings/api-key) raises rate limits. Save it as the repository secret `OPENALEX_API_KEY`.

## Publishing on GitHub Pages
Settings → Pages → *Deploy from a branch* → `main` / root. The site appears at `https://<user>.github.io/<repo>/`.

## Sources and coverage
OpenAlex (main source), PubMed, Europe PMC and Crossref are queried by affiliation. Scopus, Web of Science and Google Scholar have no open data access; exports from the university subscription can be dropped into `data/imports/`. Citation counts come from OpenAlex/Crossref/Europe PMC and differ from Scopus or Google Scholar.

---

## بالعربية
منصة تفاعلية ثنائية اللغة لحصر الأبحاث المنشورة لكلية العلوم الطبية التطبيقية بجامعة الملك خالد (المقر الرئيسي، أبها)، مقسمة حسب الأقسام العلمية ثم أعضاء هيئة التدريس.

- **التحديث التلقائي:** شهرياً عبر GitHub Actions، أو يدوياً من تبويب Actions.
- **التحديث اليدوي:** شغّل `python3 scripts/update_data.py` ثم ارفع التغييرات.
- **الشعارات:** شعار الجامعة موجود في `assets/logos/kku.svg`، وأضف شعار الكلية باسم `assets/logos/cams.svg` أو `cams.png`.
- **أعضاء هيئة التدريس:** عدّل `data/faculty.json` عند تغيّر الأعضاء.
- **سكوبس وويب أوف ساينس:** ضع ملفات التصدير في `data/imports/` لتُدمج في التحديث التالي.
