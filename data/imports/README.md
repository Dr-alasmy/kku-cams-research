# Scopus and Web of Science exports / ملفات التصدير من سكوبس وويب أوف ساينس

Put export files from the university subscription here, then run the update script.

- **Scopus**: search `AFFIL("Applied Medical Sciences" AND "King Khalid University")`, select all, Export → CSV, include *Authors with affiliations*, *DOI*, *Cited by*. Save as `scopus-YYYY-MM.csv`.
- **Web of Science**: search `OG=(King Khalid University) AND AD=(Applied Med Sci)`, Export → Tab-delimited file, Full record. Save as `wos-YYYY-MM.txt`.

Records are merged with the open sources by DOI, PubMed ID or title, so importing the same file twice does no harm.

ضع ملفات التصدير هنا ثم شغّل سكربت التحديث. تُدمج السجلات تلقائياً مع المصادر المفتوحة دون تكرار.
