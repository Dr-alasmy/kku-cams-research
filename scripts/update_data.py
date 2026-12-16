#!/usr/bin/env python3
"""
Refresh data/publications.json for the KKU College of Applied Medical Sciences
(main campus, Abha) research dashboard.

Sources (all open, no keys needed):
  * OpenAlex   (api.openalex.org)        - main source, covers most of Scopus/WoS content
  * PubMed     (eutils.ncbi.nlm.nih.gov) - biomedical literature, author affiliations
  * Europe PMC (www.ebi.ac.uk)           - PubMed + PMC + preprints, affiliations
  * Crossref   (api.crossref.org)        - affiliation search + DOI enrichment

Optional imports (for paywalled databases the university subscribes to):
  * Scopus CSV exports         -> put them in data/imports/*.csv
  * Web of Science tab-delimited exports (savedrecs.txt) -> data/imports/*.txt
  * Manual additions           -> data/manual_publications.json

Usage:  python3 scripts/update_data.py            (standard library only)
        python3 scripts/update_data.py --skip crossref,europepmc
"""
import argparse, csv, glob, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict, Counter
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
KKU_OPENALEX = "I82952536"
UA = "kku-cams-research-dashboard/1.0 (+https://github.com)"

# ----------------------------------------------------------------- affiliation rules
BRANCH = re.compile(r"khamis|mushait|mushayt|mahayil|muhayil|mohayil|mahail|bisha|najran|tanomah|tanumah|tanuma|"
                    r"rijal|sarat|dhahran al|zahran al|ahad rafidah|ahad rufaidah|al.?namas", re.I)
KKU = re.compile(r"king\s*khalid\s*univ|king\s*khaled\s*univ|\bkku\b|kku\.edu\.sa", re.I)
CAMS = re.compile(r"applied\s+medical", re.I)
OTHER_COLLEGE = re.compile(r"college of (medicine|dentistry|pharmacy|nursing|science|sciences and arts|engineering|"
                           r"computer|education|business|home economics)|faculty of (medicine|dentistry|pharmacy|nursing)|"
                           r"school of medicine|university hospital|hospital", re.I)
DEPT_RULES = [
    ("CLS", re.compile(r"clinical\s+lab|medical\s+lab|laboratory\s+sci|laboratory\s+med", re.I)),
    ("RAD", re.compile(r"radiolog|radiograph|medical\s+imaging|radiation", re.I)),
    ("MRS", re.compile(r"rehabilitat|physical\s+therap|physiotherap|audiolog|speech", re.I)),
    ("BMET", re.compile(r"biomedical\s+(equipment|technolog|engineer)|medical\s+equipment", re.I)),
    ("BMS", re.compile(r"basic\s+medical", re.I)),
]
NOT_MAIN = re.compile(r"public\s+health|nursing|dental|anesthe|anaesthe|emergency\s+medical|health\s+informatics|"
                      r"optometry|respiratory|health\s+administration|community\s+health", re.I)
DEPT_ONLY = re.compile(r"clinical\s+lab|laboratory\s+sci|radiolog|medical\s+rehabilitat|biomedical\s+equipment", re.I)


def classify_affiliation(text):
    """Return (is_cams_main_campus, dept_or_None) for one author's affiliation text."""
    if not text or not KKU.search(text) or BRANCH.search(text):
        return False, None
    cams = bool(CAMS.search(text))
    if not cams:
        # department named without the college (e.g. "Dept. of Radiological Sciences, KKU")
        if DEPT_ONLY.search(text) and not OTHER_COLLEGE.search(text):
            cams = True
    if not cams:
        return False, None
    for d, rx in DEPT_RULES:
        if rx.search(text):
            return True, d
    if NOT_MAIN.search(text):
        return False, None   # department that belongs to a branch campus
    return True, None


# ----------------------------------------------------------------- names
VARIANTS = {"mohammad": "mohammed", "mohamed": "mohammed", "muhammad": "mohammed", "mohamad": "mohammed",
            "muhammed": "mohammed", "mohammd": "mohammed", "ahmad": "ahmed", "abdallah": "abdullah",
            "abdalla": "abdullah", "abdulla": "abdullah", "yahia": "yahya", "yehia": "yahya", "omar": "omer",
            "hussein": "hussain", "husain": "hussain", "abdelrahman": "abdulrahman", "abdurrahman": "abdulrahman",
            "abdulrahim": "abdulrahim", "abdelrahim": "abdulrahim", "suleiman": "suliman", "sulaiman": "suliman",
            "gahtani": "qahtani", "alqahtani": "alqahtani", "algahtani": "alqahtani"}
TITLES = {"dr", "prof", "mr", "ms", "mrs", "professor"}


def norm_tokens(name):
    s = unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[\.\,\-\'`’]", " ", s)
    toks = [t for t in s.split() if t and t not in TITLES]
    out, i = [], 0
    while i < len(toks):
        t = toks[i]
        if t in ("al", "el", "aal", "abo", "abu", "bin", "ben", "ibn") and i + 1 < len(toks):
            t = ("al" if t in ("al", "el", "aal") else t) + toks[i + 1]
            i += 1
        out.append(VARIANTS.get(t, t))
        i += 1
    return out


def name_key(name):
    t = norm_tokens(name)
    return " ".join(t)


COMMON_LAST = {"alqahtani", "alshahrani", "asiri", "alasiri", "alghamdi", "alamri", "alzahrani", "alasmari", "alshehri", "alshahri", "alahmari", "alfaifi", "ahmed", "ali", "mohammed", "ibrahim", "hassan"}
COMMON_FIRST = {"mohammed", "ahmed", "ali", "abdullah", "khalid", "saad", "saeed", "abdulaziz", "ibrahim", "hassan"}


def _subseq(short, long_):
    """Every token of `short` appears in order in `long_` (initials match a full token)."""
    i = 0
    for tk in long_:
        if i < len(short) and (short[i] == tk or (len(short[i]) == 1 and tk.startswith(short[i]))):
            i += 1
    return i == len(short)


def _compatible(toks, rt):
    """Same first name (or initial), same surname, and middle names that do not contradict each other."""
    first, last, rfirst, rlast = toks[0], toks[-1], rt[0], rt[-1]
    if toks == rt:
        return 5
    if last != rlast:
        # shortened or extended forms: "Alamin Musa" ~ "Alamin Musa Salih", "Paul Silvian Samuel" ~ "Paul Silvian"
        if first == rfirst and first not in COMMON_FIRST and (_subseq(toks, rt) or _subseq(rt, toks)) \
                and sum(len(x) > 1 for x in toks) >= 2:
            return 1
        return 0
    if first == rfirst:
        score = 2
    elif len(first) == 1 and first == rfirst[0]:
        score = 1
    else:
        return 0
    mid, rmid = toks[1:-1], rt[1:-1]
    if mid and rmid:
        agree = any(m == r or (len(m) == 1 and r.startswith(m)) or (len(r) == 1 and m.startswith(r)) for m in mid for r in rmid)
        if not agree:
            return 0
        if first in COMMON_FIRST and last in COMMON_LAST and not (
                any(m == r and len(m) > 1 for m in mid for r in rmid) or rmid[0].startswith(mid[0])):
            return 0   # "Mohammed S. Alqahtani" could be many people: need a full middle name
        score += 1
    elif first in COMMON_FIRST and len(rt) > 2 and (score < 2 or last in COMMON_LAST):
        return 0   # e.g. "Mohammed Alqahtani" is too common to pin to one faculty member
    return score


def roster_match(name, roster_index, dept=None, roster_dept=None):
    """Match a publication author name to roster members. Returns roster id or None (ambiguous -> None).
    When the paper names the author's department, it must be the faculty member's department."""
    toks = norm_tokens(name)
    if len(toks) < 2:
        return None
    best = {}
    for rid, variants in roster_index.items():
        if dept and roster_dept and roster_dept.get(rid) != dept:
            continue
        sc = max(_compatible(toks, rt) for rt in variants)
        if sc:
            best[rid] = sc
    if not best:
        return None
    top = max(best.values())
    ids = [r for r, v in best.items() if v == top]
    return ids[0] if len(ids) == 1 else None


# ----------------------------------------------------------------- http
CACHE = os.environ.get("CAMS_CACHE")


def get(url, kind="json", tries=4):
    if CACHE:
        import hashlib
        fp = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest())
        if os.path.exists(fp):
            b = open(fp, "rb").read()
            return json.loads(b) if kind == "json" else b
        r = _get(url, "raw", tries)
        if r is not None:
            os.makedirs(CACHE, exist_ok=True); open(fp, "wb").write(r)
            return json.loads(r) if kind == "json" else r
        return None
    return _get(url, kind, tries)


def _get(url, kind="json", tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                b = r.read()
            return json.loads(b) if kind == "json" else b
        except Exception as e:  # noqa
            if k == tries - 1:
                print("  ! failed:", url[:120], e, file=sys.stderr)
                return None
            time.sleep(2 + 3 * k)


def clean_doi(d):
    if not d:
        return None
    d = d.strip().lower()
    d = re.sub(r"^https?://(dx\.)?doi\.org/", "", d)
    return d or None


# ----------------------------------------------------------------- store
class Store:
    def __init__(self, roster):
        self.works = {}            # key -> work
        self.by_doi, self.by_pmid, self.by_title = {}, {}, {}
        self.roster = roster
        self.rindex = {r["id"]: [norm_tokens(n) for n in [r["en"]] + r.get("aliases", [])] for r in roster}
        self.authors = {}          # author key -> {name, dept counts, roster}
        self.oa_to_roster = {}
        self.rdept = {r["id"]: r["dept"] for r in roster}
        self.name_to_key = {}

    @staticmethod
    def tkey(title):
        return re.sub(r"[^a-z0-9]", "", (title or "").lower())[:120]

    def find(self, doi=None, pmid=None, title=None, year=None):
        if doi and doi in self.by_doi: return self.by_doi[doi]
        if pmid and pmid in self.by_pmid: return self.by_pmid[pmid]
        tk = self.tkey(title)
        if len(tk) > 30 and tk in self.by_title:
            w = self.works[self.by_title[tk]]
            if not year or not w.get("year") or abs(int(w["year"]) - int(year)) <= 1:
                return self.by_title[tk]
        return None

    def author_key(self, name, oa_id=None, dept=None):
        rid = None
        if oa_id and oa_id in self.oa_to_roster:
            rid = self.oa_to_roster[oa_id]
            if dept and self.rdept[rid] != dept:
                rid = None
        if not rid:
            rid = roster_match(name, self.rindex, dept, self.rdept)
            if rid and oa_id:
                self.oa_to_roster.setdefault(oa_id, rid)
        if rid:
            return rid
        nk = name_key(name)
        if not oa_id and nk in self.name_to_key:
            return self.name_to_key[nk]
        k = "x:" + (oa_id or nk)
        self.name_to_key.setdefault(nk, k)
        return k

    def add(self, source, rec, cams_authors):
        """rec: title, year, doi, pmid, venue, type, cited, oa, url, n_authors; cams_authors: [(name, oa_id, dept)]"""
        if not cams_authors or not rec.get("title"):
            return
        rec["doi"] = clean_doi(rec.get("doi"))
        key = self.find(rec.get("doi"), rec.get("pmid"), rec.get("title"), rec.get("year"))
        if key is None:
            key = rec.get("doi") or ("pmid:" + rec["pmid"] if rec.get("pmid") else "t:" + self.tkey(rec["title"]))
            self.works[key] = dict(rec, sources=[], authors=[], depts=[])
        w = self.works[key]
        for f in ("doi", "pmid", "venue", "type", "year", "url", "n_authors", "oa"):
            if not w.get(f) and rec.get(f):
                w[f] = rec[f]
        if rec.get("cited") is not None:
            w["cited"] = max(w.get("cited") or 0, rec["cited"])
        if source not in w["sources"]:
            w["sources"].append(source)
        if w.get("doi"): self.by_doi[w["doi"]] = key
        if w.get("pmid"): self.by_pmid[w["pmid"]] = key
        self.by_title.setdefault(self.tkey(w["title"]), key)
        for name, oa_id, dept in cams_authors:
            ak = self.author_key(name, oa_id, dept)
            # avoid counting the same person twice from different sources
            if ak.startswith("x:") and not oa_id:
                nk = name_key(name)
                for existing in w["authors"]:
                    a = self.authors.get(existing)
                    if a and name_key(a["name"]) == nk:
                        ak = existing
            a = self.authors.setdefault(ak, {"name": name, "dept_votes": Counter(), "oa_ids": set()})
            if oa_id: a["oa_ids"].add(oa_id)
            if dept: a["dept_votes"][dept] += 1
            if len(name) > len(a["name"]) and not ak.startswith("r:"): a["name"] = name
            if ak not in w["authors"]:
                w["authors"].append(ak)


# ----------------------------------------------------------------- OpenAlex
OA_SELECT = "id,doi,title,publication_year,type,primary_location,cited_by_count,open_access,ids,authorships"
OA_QUERIES = ['"applied medical sciences"', '"applied medical science"', '"clinical laboratory sciences"',
              '"radiological sciences"', '"medical rehabilitation"', '"basic medical sciences"',
              '"biomedical equipment"', '"physical therapy"']


def oa_pages(filt):
    """Basic page paging (no key needed, up to 10,000 results per query).
    Set the OPENALEX_API_KEY environment variable to use a free OpenAlex key (higher limits)."""
    key = os.environ.get("OPENALEX_API_KEY")
    page = 1
    while page <= 50:
        url = ("https://api.openalex.org/works?per_page=200&select=" + OA_SELECT + "&filter=" +
               urllib.parse.quote(filt, safe=":,|\"") + f"&page={page}" + (f"&api_key={key}" if key else ""))
        d = get(url)
        if not d or not d.get("results"): return
        for w in d["results"]:
            yield w
        if page * 200 >= d["meta"]["count"]: return
        page += 1


def oa_record(w):
    loc = w.get("primary_location") or {}
    src = (loc.get("source") or {})
    pmid = (w.get("ids") or {}).get("pmid")
    return {"title": w.get("title"), "year": w.get("publication_year"), "doi": w.get("doi"),
            "pmid": pmid.rsplit("/", 1)[-1] if pmid else None, "venue": src.get("display_name"),
            "type": w.get("type"), "cited": w.get("cited_by_count"),
            "oa": (w.get("open_access") or {}).get("is_oa"), "openalex": w["id"].rsplit("/", 1)[-1],
            "n_authors": len(w.get("authorships") or [])}


def oa_cams_authors(w, extra_ids=frozenset()):
    out = []
    for a in w.get("authorships") or []:
        txt = " ; ".join(a.get("raw_affiliation_strings") or [])
        ok, dept = classify_affiliation(txt)
        aid = ((a.get("author") or {}).get("id") or "").rsplit("/", 1)[-1] or None
        if not ok and aid in extra_ids and KKU.search(txt) and not BRANCH.search(txt) and not OTHER_COLLEGE.search(txt):
            ok = True  # known CAMS faculty writing only "King Khalid University, Abha"
        if ok:
            out.append(((a.get("author") or {}).get("display_name") or a.get("raw_author_name"), aid, dept))
    return out


def run_openalex(store):
    print("OpenAlex ...")
    seen = {}
    for q in OA_QUERIES:
        n = 0
        for w in oa_pages(f"institutions.id:{KKU_OPENALEX},raw_affiliation_strings.search:{q}"):
            seen[w["id"]] = w; n += 1
        print(f"  {q}: {n}")
    # first pass: learn which OpenAlex author ids are roster members
    for w in seen.values():
        for name, aid, dept in oa_cams_authors(w):
            store.author_key(name, aid, dept)
    roster_ids = set(store.oa_to_roster)
    # second pass: all KKU works of known roster members (they often omit the college name)
    ids = sorted(roster_ids)
    for i in range(0, len(ids), 40):
        for w in oa_pages(f"institutions.id:{KKU_OPENALEX},authorships.author.id:" + "|".join(ids[i:i + 40])):
            seen.setdefault(w["id"], w)
    print(f"  total candidate works: {len(seen)}")
    for w in seen.values():
        store.add("OpenAlex", oa_record(w), oa_cams_authors(w, roster_ids))


# ----------------------------------------------------------------- PubMed
def run_pubmed(store):
    print("PubMed ...")
    term = '("King Khalid University"[ad] OR "King Khaled University"[ad]) AND ("Applied Medical"[ad] OR "Clinical Laboratory Sciences"[ad] OR "Radiological Sciences"[ad] OR "Medical Rehabilitation"[ad])'
    base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
    d = get(base + "esearch.fcgi?db=pubmed&retmode=json&retmax=10000&term=" + urllib.parse.quote(term))
    pmids = (d or {}).get("esearchresult", {}).get("idlist", [])
    print("  PMIDs:", len(pmids))
    for i in range(0, len(pmids), 200):
        x = get(base + "efetch.fcgi?db=pubmed&retmode=xml&id=" + ",".join(pmids[i:i + 200]), kind="raw")
        time.sleep(0.4)
        if not x: continue
        for art in ET.fromstring(x).iter("PubmedArticle"):
            mc = art.find("MedlineCitation"); a = mc.find("Article")
            title = "".join(a.find("ArticleTitle").itertext()) if a.find("ArticleTitle") is not None else None
            year = None
            for p in (a.find("Journal/JournalIssue/PubDate/Year"), a.find("ArticleDate/Year"),
                      a.find("Journal/JournalIssue/PubDate/MedlineDate")):
                if p is not None and p.text:
                    m = re.search(r"\d{4}", p.text)
                    if m: year = int(m.group()); break
            doi = None
            for e in art.iter("ArticleId"):
                if e.get("IdType") == "doi": doi = e.text
            cams, n = [], 0
            for au in a.iter("Author"):
                n += 1
                nm = " ".join(filter(None, [au.findtext("ForeName"), au.findtext("LastName")]))
                aff = " ; ".join(x.text or "" for x in au.iter("Affiliation"))
                ok, dept = classify_affiliation(aff)
                if ok and nm: cams.append((nm, None, dept))
            store.add("PubMed", {"title": title, "year": year, "doi": doi, "pmid": mc.findtext("PMID"),
                                 "venue": a.findtext("Journal/Title"), "type": "article", "n_authors": n}, cams)


# ----------------------------------------------------------------- Europe PMC
def run_europepmc(store):
    print("Europe PMC ...")
    q = '(AFF:"King Khalid University" OR AFF:"King Khaled University") AND (AFF:"Applied Medical" OR AFF:"Clinical Laboratory Sciences" OR AFF:"Radiological Sciences" OR AFF:"Medical Rehabilitation")'
    cursor, total = "*", 0
    while True:
        url = ("https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&pageSize=1000&query="
               + urllib.parse.quote(q) + "&cursorMark=" + urllib.parse.quote(cursor))
        d = get(url)
        if not d: break
        res = d.get("resultList", {}).get("result", [])
        for r in res:
            cams = []
            for au in (r.get("authorList") or {}).get("author", []):
                affs = [x.get("affiliation", "") for x in (au.get("authorAffiliationDetailsList") or {}).get("authorAffiliation", [])]
                ok, dept = classify_affiliation(" ; ".join(affs) or au.get("affiliation", ""))
                nm = " ".join(filter(None, [au.get("firstName"), au.get("lastName")])) or au.get("fullName")
                if ok and nm: cams.append((nm, None, dept))
            store.add("Europe PMC", {"title": r.get("title"), "year": int(r["pubYear"]) if r.get("pubYear") else None,
                                     "doi": r.get("doi"), "pmid": r.get("pmid"),
                                     "venue": (r.get("journalInfo") or {}).get("journal", {}).get("title"),
                                     "type": "preprint" if r.get("source") == "PPR" else "article",
                                     "cited": r.get("citedByCount"), "oa": r.get("isOpenAccess") == "Y",
                                     "n_authors": len((r.get("authorList") or {}).get("author", []))}, cams)
        total += len(res)
        nxt = d.get("nextCursorMark")
        if not res or not nxt or nxt == cursor: break
        cursor = nxt
    print("  records:", total)


# ----------------------------------------------------------------- Crossref
def run_crossref(store, limit=5000):
    """Relevance-ranked affiliation search; stops when a page brings almost no college records."""
    print("Crossref ...")
    n, kept, offset = 0, 0, 0
    while offset < limit:
        url = ("https://api.crossref.org/works?rows=1000&select=DOI,title,author,issued,container-title,type,is-referenced-by-count"
               "&query.affiliation=" + urllib.parse.quote("College of Applied Medical Sciences King Khalid University Abha") +
               f"&offset={offset}")
        d = get(url)
        if not d: break
        items = d["message"]["items"]
        page_kept = 0
        for it in items:
            cams = []
            for au in it.get("author", []):
                aff = " ; ".join(x.get("name", "") for x in au.get("affiliation", []))
                ok, dept = classify_affiliation(aff)
                nm = " ".join(filter(None, [au.get("given"), au.get("family")]))
                if ok and nm: cams.append((nm, None, dept))
            if cams:
                page_kept += 1
                y = ((it.get("issued") or {}).get("date-parts") or [[None]])[0][0]
                store.add("Crossref", {"title": (it.get("title") or [None])[0], "year": y, "doi": it.get("DOI"),
                                       "venue": (it.get("container-title") or [None])[0],
                                       "type": it.get("type"), "cited": it.get("is-referenced-by-count"),
                                       "n_authors": len(it.get("author", []))}, cams)
        n += len(items); kept += page_kept; offset += 1000
        if not items or page_kept < 20: break
    print(f"  scanned {n}, kept {kept}")


# ----------------------------------------------------------------- imports (Scopus / WoS / manual)
def split_scopus_affils(row):
    """Scopus 'Authors with affiliations': 'Name, Affil; Name2, Affil2'"""
    out = []
    for part in (row.get("Authors with affiliations") or "").split(";"):
        bits = [b.strip() for b in part.split(",")]
        if len(bits) >= 3:
            out.append((bits[1] + " " + bits[0] if len(bits[1]) < 25 else bits[0], ", ".join(bits[2:])))
    return out


def run_imports(store):
    files = glob.glob(os.path.join(DATA, "imports", "*"))
    for f in files:
        if f.lower().endswith(".csv"):
            with open(f, encoding="utf-8-sig") as fh:
                rows = list(csv.DictReader(fh))
            for r in rows:
                cams = [(nm, None, classify_affiliation(af)[1]) for nm, af in split_scopus_affils(r) if classify_affiliation(af)[0]]
                store.add("Scopus", {"title": r.get("Title"), "year": int(r["Year"]) if (r.get("Year") or "").isdigit() else None,
                                     "doi": r.get("DOI"), "pmid": r.get("PubMed ID") or None, "venue": r.get("Source title"),
                                     "type": (r.get("Document Type") or "").lower(),
                                     "cited": int(r["Cited by"]) if (r.get("Cited by") or "").isdigit() else None}, cams)
            print(f"  Scopus import {os.path.basename(f)}: {len(rows)} rows")
        elif f.lower().endswith(".txt"):
            with open(f, encoding="utf-8-sig") as fh:
                rows = list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))
            for r in rows:
                cams = []
                for m in re.finditer(r"\[([^\]]+)\]\s*([^\[]+)", r.get("C1") or ""):
                    ok, dept = classify_affiliation(m.group(2))
                    if ok:
                        for nm in m.group(1).split(";"):
                            p = [x.strip() for x in nm.split(",")]
                            cams.append(((p[1] + " " + p[0]) if len(p) > 1 else p[0], None, dept))
                store.add("Web of Science", {"title": r.get("TI"), "year": int(r["PY"]) if (r.get("PY") or "").isdigit() else None,
                                             "doi": r.get("DI"), "pmid": r.get("PM") or None, "venue": r.get("SO"),
                                             "type": (r.get("DT") or "").lower(),
                                             "cited": int(r["TC"]) if (r.get("TC") or "").isdigit() else None}, cams)
            print(f"  WoS import {os.path.basename(f)}: {len(rows)} rows")
    mf = os.path.join(DATA, "manual_publications.json")
    if os.path.exists(mf):
        for r in json.load(open(mf, encoding="utf-8")).get("publications", []):
            store.add("Manual", r, [(n, None, r.get("dept")) for n in r.get("cams_authors", [])])


# ----------------------------------------------------------------- crossref enrichment for records with no venue/citations
def enrich(store, max_calls=600):
    todo = [w for w in store.works.values() if w.get("doi") and (w.get("cited") is None or not w.get("venue"))][:max_calls]
    print(f"Crossref enrichment for {len(todo)} DOIs ...")
    for w in todo:
        d = get("https://api.crossref.org/works/" + urllib.parse.quote(w["doi"]))
        if not d: continue
        m = d["message"]
        if w.get("cited") is None: w["cited"] = m.get("is-referenced-by-count")
        if not w.get("venue"): w["venue"] = (m.get("container-title") or [None])[0]


# ----------------------------------------------------------------- researcher de-duplication
def merge_unlisted(store):
    """Researchers not on the website lists are identified from the papers. The same person often appears
    under several spellings or OpenAlex profiles ("Mohammed Saeed Alqahtani", "Mohammed S. Alqahtani").
    Merge them when the first name and surname agree, middle names do not conflict and the departments match."""
    used = Counter(a for w in store.works.values() for a in w["authors"])
    keys = [k for k in store.authors if k.startswith("x:") and used[k]]
    info = {}
    for k in keys:
        a = store.authors[k]
        t = norm_tokens(a["name"])
        if len(t) < 2 or len(t[0]) < 2:
            continue
        info[k] = (t, a["dept_votes"].most_common(1)[0][0] if a["dept_votes"] else None)
    def mid_ok(m1, m2):
        if not m1 or not m2:
            return True
        x, y = m1[0], m2[0]
        return x == y or (len(x) == 1 and y.startswith(x)) or (len(y) == 1 and x.startswith(y))
    groups = defaultdict(list)
    for k, (t, d) in info.items():
        groups[(t[0], t[-1])].append(k)
    rep = {}
    for g in groups.values():
        g.sort(key=lambda k: (-len(info[k][0]), -used[k]))
        clusters = []
        for k in g:
            t, d = info[k]
            cand = [c for c in clusters if mid_ok(t[1:-1], info[c[0]][0][1:-1]) and (d is None or info[c[0]][1] in (None, d))]
            if len(cand) == 1:
                cand[0].append(k); rep[k] = cand[0][0]
            else:
                clusters.append([k])
    for w in store.works.values():
        out = []
        for a in w["authors"]:
            a = rep.get(a, a)
            if a not in out:
                out.append(a)
        w["authors"] = out
    for k, r in rep.items():
        A, R = store.authors[k], store.authors[r]
        R["oa_ids"] |= A["oa_ids"]; R["dept_votes"] += A["dept_votes"]
        if len(A["name"]) > len(R["name"]): R["name"] = A["name"]
    print(f"Merged {len(rep)} duplicate researcher entries")


# ----------------------------------------------------------------- output
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip", default="", help="comma list: openalex,pubmed,europepmc,crossref,enrich")
    args = ap.parse_args()
    skip = set(args.skip.split(","))
    fac = json.load(open(os.path.join(DATA, "faculty.json"), encoding="utf-8"))
    roster = []
    for i, f in enumerate(fac["faculty"]):
        r = dict(f, id=f"r:{i:03d}")
        roster.append(r)
    store = Store(roster)
    for r in roster:
        for oid in r.get("openalex_ids", []):
            store.oa_to_roster[oid] = r["id"]
    if "openalex" not in skip: run_openalex(store)
    if "pubmed" not in skip: run_pubmed(store)
    if "europepmc" not in skip: run_europepmc(store)
    if "crossref" not in skip: run_crossref(store)
    run_imports(store)
    if "enrich" not in skip: enrich(store)

    merge_unlisted(store)
    rmap = {r["id"]: r for r in roster}
    authors_out, used = [], Counter()
    works = sorted(store.works.values(), key=lambda w: (-(w.get("year") or 0), w["title"]))
    for w in works:
        for a in w["authors"]: used[a] += 1
    ids = {}
    for k, a in store.authors.items():
        if not used[k]: continue
        r = rmap.get(k)
        dept = r["dept"] if r else (a["dept_votes"].most_common(1)[0][0] if a["dept_votes"] else None)
        ids[k] = len(authors_out)
        authors_out.append({"name": r["en"] if r else a["name"], "ar": (r or {}).get("ar", ""), "dept": dept,
                            "rank": (r or {}).get("rank"), "role": (r or {}).get("role"), "current": bool(r),
                            "openalex": sorted(a["oa_ids"])})
    for r in roster:  # list current faculty even with zero publications found
        if r["id"] not in ids:
            ids[r["id"]] = len(authors_out)
            authors_out.append({"name": r["en"], "ar": r.get("ar", ""), "dept": r["dept"], "rank": r.get("rank"),
                                "role": r.get("role"), "current": True, "openalex": []})
    out_works = []
    for w in works:
        au = [ids[a] for a in w["authors"] if a in ids]
        depts = sorted({authors_out[i]["dept"] for i in au if authors_out[i]["dept"]})
        out_works.append({"t": re.sub(r"<[^>]+>", "", w["title"]).strip(), "y": w.get("year"), "doi": w.get("doi"),
                          "pmid": w.get("pmid"), "v": w.get("venue"), "ty": w.get("type"), "c": w.get("cited") or 0,
                          "oa": bool(w.get("oa")), "s": w["sources"], "a": au, "d": depts, "n": w.get("n_authors")})
    src_counts = Counter(s for w in out_works for s in w["s"])
    out = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
           "college": {"en": "College of Applied Medical Sciences", "ar": "كلية العلوم الطبية التطبيقية",
                       "university_en": "King Khalid University", "university_ar": "جامعة الملك خالد",
                       "campus_en": "Main campus, Abha", "campus_ar": "المقر الرئيسي، أبها"},
           "departments": fac["departments"], "sources": dict(src_counts), "authors": authors_out, "works": out_works}
    with open(os.path.join(DATA, "publications.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(DATA, "publications.js"), "w", encoding="utf-8") as fh:
        fh.write("window.CAMS_DATA=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"\nWrote {len(out_works)} publications, {len(authors_out)} authors. Sources: {dict(src_counts)}")


if __name__ == "__main__":
    main()
