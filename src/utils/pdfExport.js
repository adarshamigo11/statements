import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { PDFDocument, PDFName, PDFString, PDFHexString, PDFArray, PDFRef, PDFDict } from "pdf-lib";
import { encryptAESv2 } from "./pdfEncrypt";

// Sanitize metadata + strip library fingerprint.
// meta: { producer, creator?, keywords?, embedXmp?, canaraStructure? }
//   producer         — /Producer (required)
//   creator          — /Creator + XMP xmp:CreatorTool (optional; if absent /Creator stripped)
//   keywords         — /Keywords + XMP dc:subject (optional)
//   embedXmp         — when true, leave pdf-lib to write XMP metadata stream
//   canaraStructure  — emit Apache FOP-style PDF: 1.4, no /ModDate, /Lang,
//                      /PageLabels, per-page Bleed/Crop/TrimBox, hand-crafted XMP
async function sanitizeAndDownload(pdf, filename, meta) {
  const bytes = pdf.output("arraybuffer");
  const doc = await PDFDocument.load(bytes);

  const canaraMode = !!meta.canaraStructure;

  doc.setProducer(meta.producer);
  if (meta.creator) doc.setCreator(meta.creator);
  if (meta.keywords) doc.setKeywords(meta.keywords);
  const now = new Date();
  doc.setCreationDate(now);
  if (!canaraMode && !meta.openPdfDates) doc.setModificationDate(now);

  // pdf-lib's PDFString does NOT escape parens on serialize. Balanced parens
  // are technically legal per PDF spec, but some naive scanners use /\([^)]*\)/
  // and truncate. Pre-escape parens in the stored value so pdf-lib writes
  // `(iText 2.0.4 \(by lowagie.com\))` — the escape form every parser handles.
  const pdfEscape = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const infoRef = doc.context.trailerInfo.Info;
  if (infoRef) {
    const info = doc.context.lookup(infoRef);
    if (info) {
      // iText 7 writes /Producer with literal (balanced) parens (the value is the
      // logical string; under encryption it is encrypted verbatim); other
      // templates get pre-escaped parens to survive naive `/\([^)]*\)/` scanners.
      info.set(PDFName.of("Producer"),
        PDFString.of(meta.itext7Info ? meta.producer : pdfEscape(meta.producer)));
      info.delete(PDFName.of("Trapped"));
      if (meta.itext7Info) {
        // Reference iText 7 / pdfHTML Info dict: only /Title ("Document"),
        // /Producer, /CreationDate, /ModDate — no Author/Subject/Keywords/Creator.
        info.set(PDFName.of("Title"), PDFString.of(meta.itext7Info.title || "Document"));
        info.delete(PDFName.of("Author"));
        info.delete(PDFName.of("Subject"));
        info.delete(PDFName.of("Keywords"));
        info.delete(PDFName.of("Creator"));
      } else {
        info.delete(PDFName.of("Title"));
        info.delete(PDFName.of("Author"));
        info.delete(PDFName.of("Subject"));
      }
      if (canaraMode) info.delete(PDFName.of("ModDate"));
      // OpenPDF (SBI2) writes only CreationDate/Creator/Producer — no ModDate,
      // and a UTC `D:....+00'00'` CreationDate. Match it exactly.
      if (meta.openPdfDates) {
        const p2 = (n) => String(n).padStart(2, "0");
        const ds = `D:${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}` +
          `${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}+00'00'`;
        info.set(PDFName.of("CreationDate"), PDFString.of(ds));
        info.delete(PDFName.of("ModDate"));
      }
      if (!meta.itext7Info) {
        if (meta.creator) {
          info.set(PDFName.of("Creator"), PDFString.of(pdfEscape(meta.creator)));
        } else {
          info.delete(PDFName.of("Creator"));
          info.delete(PDFName.of("CreatorTool"));
        }
        if (meta.keywords && meta.keywords.length) {
          info.set(PDFName.of("Keywords"), PDFString.of(pdfEscape(meta.keywords.join(", "))));
        } else {
          info.delete(PDFName.of("Keywords"));
        }
      }
      if (meta.itext7Dates) {
        // iText 7 writes CreationDate == ModDate in UTC: D:YYYYMMDDHHmmSS+00'00'.
        const p2 = (n) => String(n).padStart(2, "0");
        const ds = `D:${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}` +
          `${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}+00'00'`;
        info.set(PDFName.of("CreationDate"), PDFString.of(ds));
        info.set(PDFName.of("ModDate"), PDFString.of(ds));
      }
    }
  }

  const catalog = doc.catalog;

  if (canaraMode) {
    catalog.set(PDFName.of("Lang"), PDFString.of("x-unknown"));

    const pageLabels = doc.context.obj({
      Nums: [0, doc.context.obj({ S: PDFName.of("D") })],
    });
    const pageLabelsRef = doc.context.register(pageLabels);
    catalog.set(PDFName.of("PageLabels"), pageLabelsRef);

    for (const page of doc.getPages()) {
      const mb = page.getMediaBox();
      const boxArr = () => doc.context.obj([mb.x, mb.y, mb.x + mb.width, mb.y + mb.height]);
      page.node.set(PDFName.of("BleedBox"), boxArr());
      page.node.set(PDFName.of("CropBox"), boxArr());
      page.node.set(PDFName.of("TrimBox"), boxArr());
    }

    const tz = (() => {
      const off = -now.getTimezoneOffset();
      const sign = off >= 0 ? "+" : "-";
      const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, "0");
      const mm = String(Math.abs(off) % 60).padStart(2, "0");
      return `${sign}${hh}:${mm}`;
    })();
    const p = (n) => String(n).padStart(2, "0");
    const iso = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}${tz}`;
    const creatorTool = meta.creator || meta.producer;
    const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/">
    <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
        <rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" rdf:about="">
            <dc:format>application/pdf</dc:format>
            <dc:language>x-unknown</dc:language>
            <dc:date>${iso}</dc:date>
        </rdf:Description>
        <rdf:Description xmlns:pdf="http://ns.adobe.com/pdf/1.3/" rdf:about="">
            <pdf:Producer>${meta.producer}</pdf:Producer>
            <pdf:PDFVersion>1.4</pdf:PDFVersion>
        </rdf:Description>
        <rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" rdf:about="">
            <xmp:CreatorTool>${creatorTool}</xmp:CreatorTool>
            <xmp:MetadataDate>${iso}</xmp:MetadataDate>
            <xmp:CreateDate>${iso}</xmp:CreateDate>
        </rdf:Description>
    </rdf:RDF>
</x:xmpmeta><?xpacket end="r"?>`;
    const metaStream = doc.context.stream(xmp, {
      Type: PDFName.of("Metadata"),
      Subtype: PDFName.of("XML"),
    });
    const metaRef = doc.context.register(metaStream);
    catalog.set(PDFName.of("Metadata"), metaRef);
  } else if (meta.itextXmp) {
    // iText 5-style XMP packet so metadata inspectors report iText as the
    // producing software (Document Info /Producer plus matching XMP pdf:Producer).
    const tz = (() => {
      const off = -now.getTimezoneOffset();
      const sign = off >= 0 ? "+" : "-";
      const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, "0");
      const mm = String(Math.abs(off) % 60).padStart(2, "0");
      return `${sign}${hh}:${mm}`;
    })();
    const p = (n) => String(n).padStart(2, "0");
    const iso = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}${tz}`;
    // pdf-lib serializes the stream string as latin1, which would corrupt the
    // UTF-8 XMP packet. Keep every byte ASCII: drop the BOM and emit non-ASCII
    // glyphs (® ©) as XML numeric entities so XML parsers still decode them.
    const xmlEsc = (s) => s
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/[^\x00-\x7F]/g, (c) => `&#${c.charCodeAt(0)};`);
    const producerXml = xmlEsc(meta.producer);
    const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
      <pdf:Producer>${producerXml}</pdf:Producer>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
      <xmp:CreateDate>${iso}</xmp:CreateDate>
      <xmp:ModifyDate>${iso}</xmp:ModifyDate>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
    const metaStream = doc.context.stream(xmp, {
      Type: PDFName.of("Metadata"),
      Subtype: PDFName.of("XML"),
    });
    const metaRef = doc.context.register(metaStream);
    catalog.set(PDFName.of("Metadata"), metaRef);
  } else if (!meta.embedXmp) {
    if (catalog.has(PDFName.of("Metadata"))) catalog.delete(PDFName.of("Metadata"));
  }

  // jsPDF declares all 14 standard fonts in every page's /Font resource even
  // when only a few are drawn. The reference Axis PDF lists ONLY the fonts it
  // uses. Prune /Font entries (and orphan the font objects) whose BaseFont
  // isn't in the keep-set, so font scanners report the same short list.
  if (meta.keepFonts) {
    const KEEP = new Set(meta.keepFonts);
    const baseFontName = (ref) => {
      const fontObj = doc.context.lookup(ref);
      if (!(fontObj instanceof PDFDict)) return null;
      const bf = fontObj.get(PDFName.of("BaseFont"));
      if (!bf) return null;
      return (bf.encodedName || bf.asString?.() || String(bf)).replace(/^\//, "");
    };
    const usedRefs = new Set();
    const allFontRefs = new Map(); // refStr -> ref
    const fontDicts = [];
    for (const page of doc.getPages()) {
      const res = page.node.get(PDFName.of("Resources"));
      const resDict = res instanceof PDFRef ? doc.context.lookup(res) : res;
      if (!(resDict instanceof PDFDict)) continue;
      const fd = resDict.get(PDFName.of("Font"));
      const fontDict = fd instanceof PDFRef ? doc.context.lookup(fd) : fd;
      if (!(fontDict instanceof PDFDict)) continue;
      fontDicts.push(fontDict);
      for (const [key, val] of fontDict.entries()) {
        const ref = val instanceof PDFRef ? val : null;
        const name = baseFontName(val);
        if (ref) allFontRefs.set(ref.toString(), ref);
        if (name && KEEP.has(name)) { if (ref) usedRefs.add(ref.toString()); }
        else fontDict.delete(key);
      }
    }
    // Delete font objects no longer referenced by any kept entry.
    for (const [refStr, ref] of allFontRefs) {
      if (!usedRefs.has(refStr)) doc.context.delete(ref);
    }
  }

  // The iText reference subsets embedded fonts and tags them with a 6-letter
  // prefix (e.g. TIJDUM+NotoSans-Regular). jsPDF embeds the full font under a
  // plain BaseFont, so rename /BaseFont (Type0 + CIDFont) and /FontName
  // (descriptor) to carry the same prefix and font scanners report the same name.
  if (meta.fontRename) {
    const RENAME = { ...meta.fontRename };
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFDict)) continue;
      for (const key of ["BaseFont", "FontName"]) {
        const v = obj.get(PDFName.of(key));
        if (v instanceof PDFName) {
          const nm = v.asString().replace(/^\//, "");
          if (RENAME[nm]) obj.set(PDFName.of(key), PDFName.of(RENAME[nm]));
        }
      }
      // jsPDF emits CIDSystemInfo /Ordering (Identity-H); the reference uses the
      // correct /Ordering (Identity). Normalize so font scanners match.
      const csi = obj.get(PDFName.of("CIDSystemInfo"));
      if (csi instanceof PDFDict) {
        const ord = csi.get(PDFName.of("Ordering"));
        if (ord && ord.asString && ord.asString() === "Identity-H") {
          csi.set(PDFName.of("Ordering"), PDFString.of("Identity"));
        }
      }
    }
  }

  // Force a fresh random /ID pair per export so duplicate-detection scans
  // can't link two generated PDFs by file identifier.
  const randHex = () => {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
  };
  const idArr = PDFArray.withContext(doc.context);
  // iText writes both /ID entries identical (file-id == update-id at creation);
  // other templates get two distinct random ids.
  const id0Hex = randHex();
  if (meta.sameId) {
    idArr.push(PDFHexString.of(id0Hex));
    idArr.push(PDFHexString.of(id0Hex));
  } else {
    idArr.push(PDFHexString.of(id0Hex));
    idArr.push(PDFHexString.of(randHex()));
  }
  doc.context.trailerInfo.ID = idArr;

  // AESV2 (Standard security handler) — must be the final mutation: strings
  // become ciphertext hex and streams are encrypted in place.
  if (meta.encryptAES) {
    const id0 = new Uint8Array(16);
    for (let i = 0; i < 16; i++) id0[i] = parseInt(id0Hex.substr(i * 2, 2), 16);
    await encryptAESv2(doc, id0);
  }

  const out = await doc.save({
    useObjectStreams: false,
    updateMetadata: canaraMode ? false : !!meta.embedXmp,
  });

  // Patch the header version (`%PDF-X.Y`) when a specific version is requested.
  // pdf-lib always writes 1.7; reference Canara is 1.4, SBI2 (OpenPDF) is 1.5.
  const wantVer = canaraMode ? "1.4" : meta.pdfVersion;
  if (wantVer && /^\d\.\d$/.test(wantVer) && out.length > 8 &&
      out[0] === 0x25 && out[1] === 0x50 && out[2] === 0x44 && out[3] === 0x46 && out[4] === 0x2d) {
    out[5] = wantVer.charCodeAt(0);
    out[6] = 0x2e; // '.'
    out[7] = wantVer.charCodeAt(2);
  }

  const scrub = (buf, needle) => {
    const n = needle.length;
    for (let i = 0; i <= buf.length - n; i++) {
      let m = true;
      for (let j = 0; j < n; j++) if (buf[i + j] !== needle.charCodeAt(j)) { m = false; break; }
      if (m) for (let j = 0; j < n; j++) buf[i + j] = 0x20;
    }
  };
  // Skip the fingerprint scrub when encrypted: after AES every stream/string is
  // ciphertext, so "jsPDF"/"pdf-lib" never appear in plaintext, and blindly
  // overwriting matching byte runs would corrupt the encrypted data.
  if (!meta.encryptAES) {
    scrub(out, "jsPDF");
    scrub(out, "pdf-lib");
  }

  const blob = new Blob([out], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function imageToDataURL(src) {
  const res = await fetch(src);
  const blob = await res.blob();
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onloadend = () => resolve(r.result);
    r.readAsDataURL(blob);
  });
}

// Register Source Sans 3 (Adobe, OFL) — the family embedded in the reference
// Kotak statement. "bold" maps to Semibold (reference uses SemiBold, not Bold).
function arrayBufferToBase64(ab) {
  const bytes = new Uint8Array(ab);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
async function registerKotakFonts(pdf) {
  const variants = [
    { style: "normal", file: "SourceSans3-Regular.ttf" },
    { style: "bold",   file: "SourceSans3-Semibold.ttf" },
  ];
  for (const { style, file } of variants) {
    const existing = pdf.getFontList().SourceSans3 || [];
    if (existing.includes(style)) continue;
    const res = await fetch(`/fonts/${file}`);
    const ab = await res.arrayBuffer();
    pdf.addFileToVFS(file, arrayBufferToBase64(ab));
    pdf.addFont(file, "SourceSans3", style);
  }
}

// SBI2 statement font: the reference PDF carries no embedded font (a single
// undefined /F1 at 8 sizes). Measuring the reference's centered-field text
// widths (e.g. "STATEMENT OF ACCOUNT" = 13033 em-units) fingerprints /F1 as
// Arial/Helvetica metrics. Liberation Sans is the metric-exact open clone
// (0.7% match); we graft a ₹ (U+20B9) glyph into it since the base clone
// lacks one, so the whole statement renders in one Arial-metric family.
async function registerSBI2Fonts(pdf) {
  const variants = [
    { fam: "LiberationSans", style: "normal", file: "LiberationSans-Regular.ttf" },
    { fam: "LiberationSans", style: "bold",   file: "LiberationSans-Bold.ttf" },
  ];
  for (const { fam, style, file } of variants) {
    const existing = pdf.getFontList()[fam] || [];
    if (existing.includes(style)) continue;
    const res = await fetch(`/fonts/${file}`);
    const ab = await res.arrayBuffer();
    pdf.addFileToVFS(file, arrayBufferToBase64(ab));
    pdf.addFont(file, fam, style);
  }
}
// Bank of India statement (iText 7 / pdfHTML reference) embeds NotoSans-Regular
// as a CID TrueType subset (used for the ₹ Balance column); body text is base-14
// Helvetica / Helvetica-Bold (not embedded). Register NotoSans for the Balance.
async function registerBOIFonts(pdf) {
  const existing = pdf.getFontList()["NotoSans-Regular"] || [];
  if (existing.includes("normal")) return;
  const res = await fetch("/fonts/NotoSans-Regular.ttf");
  const ab = await res.arrayBuffer();
  pdf.addFileToVFS("NotoSans-Regular.ttf", arrayBufferToBase64(ab));
  pdf.addFont("NotoSans-Regular.ttf", "NotoSans-Regular", "normal");
}

// 1pt = 0.35278mm exactly (72pt = 25.4mm)
const PT = 0.352778;

// px (96dpi) → mm
const pxToMm = (px) => px * 0.2646;
// px → pt
const pxToPt = (px) => px * 0.75;

export async function exportSBIStatement(cfg, data) {
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({
    title: "",
    subject: "",
    author: "",
    keywords: "",
  });
  pdf.setFont("helvetica", "normal");

  // Measurements extracted from reference SBI statement via pdftotext -bbox-layout
  // Reference page: 595x842pt (A4). 1pt = 0.3528mm.
  const marginL = 12.7;  // 36pt
  const marginTop = 10;

  // Logo: 242x72 image rendered at 96ppi → 64 x 19 mm
  let logoBottom = marginTop;
  try {
    const logo = await imageToDataURL("/sbi-logo.png");
    const logoW = 64;
    const logoH = 19;
    pdf.addImage(logo, "PNG", marginL, marginTop, logoW, logoH);
    logoBottom = marginTop + logoH;
  } catch (e) {
    console.error("SBI logo failed to embed:", e);
  }

  // Gap from logo bottom to first text baseline (reference: ~5mm)
  let y = logoBottom + 5;

  // Info block — glyph-width verified: body is 9pt (NOT 10pt), 13.5pt line height
  const bodyPt = 9;
  const subPt = 9;
  const lineH = 4.76;     // 13.5pt
  const labelColW = 38.3; // colonX = 12.7+38.3 = 51mm = 144.6pt (reference mode 144-146pt)

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(bodyPt);

  const labelX = marginL;
  const colonX = marginL + labelColW;
  const valueX = colonX;  // reference shows colon attached to value (e.g. ":Mr.")

  const today = new Date();
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const todayStr = `${String(today.getDate()).padStart(2, "0")} ${months[today.getMonth()]} ${today.getFullYear()}`;
  const salutationName = cfg.salutation ? `${cfg.salutation}  ${cfg.holderName}` : cfg.holderName;
  const addressLines = (cfg.address || "").split("\n");

  const textBaselineOffset = 3.0;
  const putRow = (label, value, sub) => {
    pdf.text(label, labelX, y + textBaselineOffset);
    if (sub) {
      // Subtitle sits on its own row, full lineH below (reference: 13.5pt gap)
      pdf.text(sub, labelX, y + textBaselineOffset + lineH);
    }
    pdf.text(`:${value ?? ""}`, colonX, y + textBaselineOffset);
    y += sub ? 2 * lineH : lineH;
  };

  putRow("Account Name", salutationName);

  // Address — re-flow as a wrapped paragraph using actual column width.
  // User-supplied \n splits and stray "." filler get collapsed so a stray
  // PIN-only line ("32800") can't appear orphaned (key tamper-detection flag).
  pdf.text("Address", labelX, y + textBaselineOffset);
  const pageInnerW = pdf.internal.pageSize.getWidth() - 2 * marginL;
  const addrColW = pageInnerW - labelColW - 2;
  const addrFlat = addressLines
    .map((l) => l.trim())
    .filter((l) => l !== "" && l !== ".")
    .join(", ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/,+/g, ",");
  if (addrFlat) {
    const wrapped = pdf.splitTextToSize(`: ${addrFlat}`, addrColW);
    pdf.text(wrapped[0], colonX, y + textBaselineOffset);
    y += lineH;
    for (let i = 1; i < wrapped.length; i++) {
      pdf.text(wrapped[i], colonX + 2, y + textBaselineOffset);
      y += lineH;
    }
  } else {
    y += lineH;
  }

  putRow("Date", todayStr);
  putRow("Account Number", cfg.accountNumber);
  putRow("Account Description", cfg.accountDescription || "REGULAR SB CHQ-INDIVIDUALS");
  putRow("Branch", cfg.branch);
  putRow("Drawing Power", "0.00");
  putRow("Interest Rate(% p.a.)", cfg.interestRate);
  putRow("MOD Balance", "0.00");
  putRow("CIF No.", cfg.cif);
  putRow("CKYCR Number", cfg.ckyc);
  putRow("IFS Code", cfg.ifsc, "(Indian Financial System)");
  putRow("MICR Code", cfg.micr, "(Magnetic Ink Character Recognition)");
  putRow("Nomination Registered", cfg.nomination);
  putRow(`Balance as on ${data.startDate}`, data.openingBalance);

  // Heading — Helvetica regular 12pt (glyph-width verified)
  // Reference gaps: info row baseline → heading baseline = ~10.5mm
  //                 heading baseline → table top = ~7.2mm
  y += 7;
  pdf.setFontSize(12);
  pdf.setFont("helvetica", "normal");
  pdf.text(`Account Statement from ${data.startDate} to ${data.endDate}`, marginL, y + 3.5);
  y += 10;

  // Table (preview: 10px font, 4px padding, bordered)
  autoTable(pdf, {
    startY: y,
    margin: { left: marginL, right: marginL, top: 12, bottom: 35 },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    pageBreak: "auto",
    head: [["Txn Date","Value Date","Description","Ref No./Cheque No.","Debit","Credit","Balance"]],
    body: data.rows.map((r) => [r.txnDate, r.valueDate, r.description, r.ref, r.debit, r.credit, r.balance]),
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9,  // glyph-width verified: body is 9pt
      cellPadding: { top: 0.8, right: 0.7, bottom: 0.8, left: 0.7 },
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      textColor: [0, 0, 0],
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      fontSize: 10,  // header is 10pt bold
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
    },
    // Column widths measured directly from reference PDF
    // Totals = 184.63mm (matches reference right edge = 12.7mm from page right)
    columnStyles: {
      0: { cellWidth: 18.64, halign: "right" }, // Txn Date — body right-aligned
      1: { cellWidth: 18.64, halign: "right" }, // Value Date — body right-aligned
      2: { cellWidth: 46.60, halign: "left" },  // Description
      3: { cellWidth: 28.34, halign: "left" },  // Ref No./Cheque No.
      4: { cellWidth: 22.00, halign: "right" }, // Debit
      5: { cellWidth: 22.38, halign: "right" }, // Credit
      6: { cellWidth: 28.03, halign: "right" }, // Balance
    },
    // Headers 1-4 are LEFT aligned, 5-7 RIGHT aligned (reference pattern)
    didParseCell: (data) => {
      if (data.section === "head") {
        data.cell.styles.halign = data.column.index < 4 ? "left" : "right";
      }
    },
  });

  // Footer — needs ~30mm for 4 lines (2 disclaimer + closing bal + signature).
  // If table ended too low, kick to a fresh page so the footer never collides
  // with the bottom margin or wraps mid-line.
  const finalY = pdf.lastAutoTable.finalY || y;
  const pageH = pdf.internal.pageSize.getHeight();
  const FOOTER_BLOCK_MM = 18;
  let fy = finalY + 6;
  if (fy + FOOTER_BLOCK_MM > pageH - 10) { pdf.addPage(); fy = 20; }
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(
    "Please do not share your ATM, Debit/Credit card number, PIN (Personal Identification Number) and OTP (One Time Password)",
    marginL, fy
  );
  pdf.text(
    "with anyone over mail, SMS, phone call or any other media. Bank never asks for such information.",
    marginL, fy + 4.5
  );
  pdf.text(
    "**This is a computer generated statement and does not require a signature.",
    marginL, fy + 12
  );

  await sanitizeAndDownload(pdf, `Statement_${cfg.accountNumber}.pdf`, {
    producer: "iText 2.0.4 (by lowagie.com)",
  });
}

// Bank of India — "Detailed Statement" (iText 7 / pdfHTML reference).
// Native page 1550x1900pt. Coordinates below are taken verbatim from the
// reference content stream (PDF user space, origin bottom-left); Y() flips to
// jsPDF's top-left space. Fonts: F1 Helvetica-Bold, F2 Helvetica, F3 NotoSans.
export async function exportBOIStatement(cfg, data) {
  const PAGE_W = 1550, PAGE_H = 1900;
  const pdf = new jsPDF({ orientation: "p", unit: "pt", format: [PAGE_W, PAGE_H], compress: true });
  pdf.setProperties({ title: "", subject: "", author: "", keywords: "" });
  await registerBOIFonts(pdf);

  const Y = (yb) => PAGE_H - yb; // PDF bottom-origin y -> jsPDF top-origin y
  const F1 = (s) => { pdf.setFont("helvetica", "bold"); pdf.setFontSize(s); };
  const F2 = (s) => { pdf.setFont("helvetica", "normal"); pdf.setFontSize(s); };
  const F3 = (s) => { pdf.setFont("NotoSans-Regular", "normal"); pdf.setFontSize(s); };
  pdf.setTextColor(0, 0, 0);

  // Column geometry (vertical rule x-positions) + text anchors.
  const VX = [115.88, 218.24, 354.73, 809.68, 1003.04, 1196.4, 1423.88];
  const GRID_X0 = 114.75, GRID_X1 = 1425;
  const X_SR = 132, X_DATE = 234.37, X_REMARK = 370.85;
  const R_DEBIT = 987.92, R_CREDIT = 1181.28, R_BAL = 1408.76; // right-align anchors
  const ROW_H = 74.85, HEAD_H = 56.4;
  const REMARK_W = 422;

  const drawGrid = (topYb, nRows, withHeader) => {
    pdf.setDrawColor(0); pdf.setLineWidth(2.25);
    const ys = [topYb];
    let yb = topYb;
    if (withHeader) { yb -= HEAD_H; ys.push(yb); }
    for (let i = 0; i < nRows; i++) { yb -= ROW_H; ys.push(yb); }
    for (const y of ys) pdf.line(GRID_X0, Y(y), GRID_X1, Y(y));
    const bottom = ys[ys.length - 1];
    for (const x of VX) pdf.line(x, Y(topYb), x, Y(bottom));
  };

  const drawHeader = (topYb) => {
    F2(21);
    const b = topYb - 34.63; // baseline 1097.09 when topYb 1131.72
    pdf.text("Sr No", X_SR, Y(b));
    pdf.text("Date", X_DATE, Y(b));
    pdf.text("Remarks", X_REMARK, Y(b));
    pdf.text("Debit", 825.81, Y(b));
    pdf.text("Credit", 1019.17, Y(b));
    pdf.text("Balance", 1212.52, Y(b));
  };

  const splitRemark = (text) => {
    F2(19.5);
    const lines = pdf.splitTextToSize(String(text || ""), REMARK_W);
    let l1 = lines[0] || "", l2 = lines[1] || "";
    if (lines.length > 2) {
      while (l2 && pdf.getTextWidth(l2 + "-") > REMARK_W) l2 = l2.slice(0, -1);
      l2 = l2 + "-";
    }
    return [l1, l2];
  };

  const drawRow = (rowTopYb, r) => {
    const base = rowTopYb - 32.19;
    F2(19.5);
    pdf.text(String(r.sr), X_SR, Y(base));
    pdf.text(String(r.date || ""), X_DATE, Y(base));
    const [l1, l2] = splitRemark(r.remark);
    F2(19.5);
    pdf.text(l1, X_REMARK, Y(rowTopYb - 32.85));
    if (l2) pdf.text(l2, X_REMARK, Y(rowTopYb - 54.85));
    if (r.debit) pdf.text(String(r.debit), R_DEBIT, Y(base), { align: "right" });
    if (r.credit) pdf.text(String(r.credit), R_CREDIT, Y(base), { align: "right" });
    if (r.balance != null && r.balance !== "") {
      F3(19.5);
      pdf.text("₹ " + String(r.balance), R_BAL, Y(rowTopYb - 35.85), { align: "right" });
    }
  };

  // ---------- Page 1 header block ----------
  try {
    const logo = await imageToDataURL("/boi-logo.png");
    pdf.addImage(logo, "PNG", 1089, Y(1664.5 + 135), 336, 135);
  } catch (e) { console.error("BOI logo failed:", e); }

  F1(36); pdf.text("Detailed Statement", 609.71, Y(1590.42));

  const pad = (n) => String(n).padStart(2, "0");
  const today = new Date();
  const genDate = `${pad(today.getDate())}/${pad(today.getMonth() + 1)}/${today.getFullYear()}`;
  F1(18); pdf.text(`Date: ${genDate}`, 1424.99, Y(1501.83), { align: "right" });

  // Account info box (outer rectangle only — no internal rules).
  pdf.setDrawColor(0); pdf.setLineWidth(0.75);
  pdf.rect(115.13, Y(1472.6), 1424.63 - 115.13, 1472.6 - 1342.6);

  F2(20.25);
  const name = cfg.salutation ? `${cfg.salutation} ${cfg.holderName}` : (cfg.holderName || "");
  const addr = (cfg.address || "").split("\n").map((s) => s.trim()).filter(Boolean);
  pdf.text("Account holder name:", 121.5, Y(1436.74));
  pdf.text(name, 448.5, Y(1436.74));
  pdf.text("Account holder address:", 775.88, Y(1436.74));
  if (addr[0]) pdf.text(addr[0], 1103.25, Y(1448.38));
  if (addr[1]) pdf.text(addr[1], 1103.25, Y(1425.09));
  pdf.text("Customer ID:", 121.5, Y(1389.77));
  pdf.text(String(cfg.customerId || ""), 448.5, Y(1389.77));
  pdf.text("IFSC:", 775.88, Y(1389.77));
  pdf.text(String(cfg.ifsc || ""), 1103.25, Y(1389.77));
  pdf.text("Account number:", 121.5, Y(1354.45));
  pdf.text(String(cfg.accountNumber || ""), 448.5, Y(1354.45));
  pdf.text("Branch Name:", 775.88, Y(1354.45));
  pdf.text(String(cfg.branch || ""), 1103.25, Y(1354.45));

  // Filter block (bold).
  F1(18);
  const txnFrom = data.startDateDMY || data.startDate || "-";
  const txnTo = data.endDateDMY || data.endDate || "-";
  pdf.text("Transaction Date", 118.5, Y(1294.88));
  pdf.text(`from: ${txnFrom}`, 329.48, Y(1294.88));
  pdf.text(`to: ${txnTo}`, 566.58, Y(1294.88));
  pdf.text("Amount", 118.5, Y(1253.48));
  pdf.text("from: -", 329.48, Y(1253.48));
  pdf.text("to: -", 566.58, Y(1253.48));
  pdf.text("Cheque", 118.5, Y(1212.08));
  pdf.text("from: -", 329.48, Y(1212.08));
  pdf.text("to: -", 566.58, Y(1212.08));
  pdf.text("Transaction type: All", 118.5, Y(1167.38));

  // ---------- Table (paginated) ----------
  const rows = (data.rows || []).map((r, i) => ({
    sr: i + 1, date: r.date, remark: r.remark ?? r.description, debit: r.debit, credit: r.credit, balance: r.balance,
  }));

  const PAGE1_TOP = 1075.32, PAGE1_ROWS = 13;
  const CONT_TOP = 1777.06, CONT_ROWS = 22;

  // Page 1 table header + first slice.
  drawHeader(1131.72);
  let idx = 0;
  const page1 = rows.slice(0, PAGE1_ROWS);
  drawGrid(1131.72, page1.length, true);
  for (let i = 0; i < page1.length; i++) drawRow(PAGE1_TOP - i * ROW_H, page1[i]);
  idx += page1.length;
  let lastBottomYb = PAGE1_TOP - page1.length * ROW_H;

  // Continuation pages.
  while (idx < rows.length) {
    pdf.addPage([PAGE_W, PAGE_H], "p");
    const slice = rows.slice(idx, idx + CONT_ROWS);
    drawGrid(CONT_TOP, slice.length, false);
    for (let i = 0; i < slice.length; i++) drawRow(CONT_TOP - i * ROW_H, slice[i]);
    idx += slice.length;
    lastBottomYb = CONT_TOP - slice.length * ROW_H;
  }

  // ---------- NOTE / disclaimer ----------
  const noteLines = [
    "Any discrepancy in the account statement should be notified to the bank within period of 30 days of generation of statement. It will be treated that the entries/contents of",
    "this statement are checked and found correct by you, if no such complaint is made within the period stated above. Please do not share your ATM, Card details, PIN, OTP",
    "and Passwords with anyone else. Bank never asks for such details.",
  ];
  let noteTopYb = lastBottomYb - 60;
  if (noteTopYb < 220) { pdf.addPage([PAGE_W, PAGE_H], "p"); noteTopYb = 1739.41; }
  F1(14.32); pdf.text("NOTE:", 114.75, Y(noteTopYb));
  F2(17.25);
  pdf.text(noteLines[0], 114.75, Y(noteTopYb - 30.98));
  pdf.text(noteLines[1], 114.75, Y(noteTopYb - 56.86));
  pdf.text(noteLines[2], 114.75, Y(noteTopYb - 82.73));

  await sanitizeAndDownload(pdf, `BankOfIndia_Statement_${cfg.accountNumber || ""}.pdf`, {
    producer: "iText® Core 7.2.5 (AGPL version), pdfHTML 4.0.5 (AGPL version) ©2000-2023 iText Group NV",
    pdfVersion: "1.7",
    keepFonts: ["Helvetica", "Helvetica-Bold", "NotoSans-Regular"],
    fontRename: { "NotoSans-Regular": "TIJDUM+NotoSans-Regular" },
    itext7Info: { title: "Document" },
    itext7Dates: true,
    sameId: true,
    encryptAES: true,
  });
}

export async function exportKotakStatement(cfg, data) {
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: "", subject: "", author: "", keywords: "" });
  await registerKotakFonts(pdf);
  // Force SourceSans3 as the default — keeps jsPDF from auto-embedding
  // Helvetica/Times/Courier when an unset cell falls back to default font
  pdf.setFont("SourceSans3", "normal");
  // Reference margins: left = 36pt (12.7mm), right = 30pt (10.6mm from 565pt right edge)
  const marginL = 36 * PT;   // 12.7mm
  const marginR = 30 * PT;   // 10.6mm
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const red = [237, 28, 36];           // #ED1C24 — exact reference fill color
  const grayLabel = [159, 161, 164];   // #9FA1A4 — exact subheader/divider gray
  const remGray = [234, 235, 236];     // #EAEBEC — Remember box fill

  // Kotak statements show name WITHOUT salutation prefix (matches reference PDF).
  const nameDisplay = (cfg.holderName || "").trim();
  const crnSuffix = (cfg.crn && /^\d{3}$/.test(cfg.crn)) ? cfg.crn : (cfg.accountNumber || "").slice(-3);
  const crn = "xxxxxx" + crnSuffix;
  const dateRange = `${data.startDate} - ${data.endDate}`;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const genStr = `Statement Generated on ${data.endDate}, ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const branchPhone = cfg.branchPhone || ("9522" + (cfg.accountNumber || "000000").slice(-6));
  const accountStatus = cfg.accountStatus || "Active";

  // --- Header: single logo band — reference places it FULL-BLEED at (0, 0)
  // spanning entire page width, height 74.85pt (image is 1240×156).
  try {
    const band = await imageToDataURL("/kotak-header-logos.jpg");
    pdf.addImage(band, "JPEG", 0, 0, pageW, 74.85 * PT);
  } catch (e) {}

  // --- Title (Account Statement) — exact: 25pt SemiBold, baseline ~120pt
  pdf.setFont("SourceSans3", "bold");
  pdf.setFontSize(25);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Account Statement", marginL, 120 * PT);
  // Date range — 11pt Regular, baseline 135pt
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(11);
  pdf.text(dateRange, marginL, 135 * PT);

  // --- Two-column info block
  const leftColX = 38 * PT;
  const rightColX = 347.5 * PT;

  // Name — exact: 14pt SemiBold, baseline 184pt
  pdf.setFont("SourceSans3", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(0, 0, 0);
  pdf.text(nameDisplay, leftColX, 184 * PT);

  // CRN — exact: 11pt Regular gray, baseline 200pt
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(...grayLabel);
  pdf.text(`CRN ${crn}`, leftColX, 200 * PT);

  // Address lines — 9pt Regular, first baseline 232pt, 13pt leading
  pdf.setTextColor(0, 0, 0);
  pdf.setFontSize(9);
  const addrLines = (cfg.address || "").split("\n").filter((l) => l.trim() !== "" && l.trim() !== ".");
  let addrBaselinePt = 232;
  addrLines.forEach((ln) => {
    pdf.text(ln, leftColX, addrBaselinePt * PT);
    addrBaselinePt += 13;
  });

  const maxRightColW = pageW - marginR - rightColX;
  // Right col — 9pt Regular gray label + 9pt SemiBold black value, same baseline
  const putInline = (label, value, baselinePt) => {
    const y = baselinePt * PT;
    pdf.setFont("SourceSans3", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...grayLabel);
    pdf.text(label, rightColX, y);
    const lw = pdf.getTextWidth(label);
    pdf.setFont("SourceSans3", "bold");
    pdf.setTextColor(0, 0, 0);
    const valueStr = " " + String(value);
    const wrapped = pdf.splitTextToSize(valueStr, maxRightColW - lw);
    pdf.text(wrapped[0], rightColX + lw, y);
  };
  putInline("Account No.",          cfg.accountNumber,                                        180.6);
  putInline("Account Type",         cfg.accountType === "Current" ? "Current" : "Savings",    196.6);
  putInline("Branch",               cfg.branch,                                               212.6);
  putInline("Branch Phone Number",  branchPhone,                                              228.6);
  putInline("Account Status",       accountStatus,                                            254.6);
  putInline("Nominee Registered",   cfg.nomination,                                           270.6);
  putInline("Currency",             "INDIAN RUPEE",                                           296.6);

  // --- MICR / IFSC — 9pt, baseline 318pt
  const micrY = 318 * PT;
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...grayLabel);
  pdf.text("MICR", marginL, micrY);
  pdf.setFont("SourceSans3", "bold");
  pdf.setTextColor(0, 0, 0);
  pdf.text(" " + String(cfg.micr), marginL + pdf.getTextWidth("MICR"), micrY);
  pdf.setFont("SourceSans3", "normal");
  pdf.setTextColor(...grayLabel);
  const ifscX = marginL + pdf.getTextWidth("MICR " + String(cfg.micr)) + 4;
  pdf.text("IFSC Code", ifscX, micrY);
  pdf.setFont("SourceSans3", "bold");
  pdf.setTextColor(0, 0, 0);
  pdf.text(" " + String(cfg.ifsc), ifscX + pdf.getTextWidth("IFSC Code"), micrY);

  // Red "Savings Account Transactions" bar starts at y ≈ 329pt → 116mm
  let y = 329 * PT;

  // --- Table: "Savings Account Transactions" red bar + cols
  const body = [
    ["-", "-", "Opening Balance", "-", "-", "-", data.openingBalance],
    ...data.rows.map((r, i) => [
      String(i + 1),
      r.txnDate,
      r.description,
      r.ref || "-",
      r.debit || "",
      r.credit || "",
      r.balance,
    ]),
  ];

  autoTable(pdf, {
    startY: y,
    margin: { left: marginL, right: marginR, top: 24, bottom: 22 },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    pageBreak: "auto",
    head: [
      [{ content: "Savings Account Transactions", colSpan: 7, styles: {
        fillColor: red, textColor: [255, 255, 255], fontStyle: "bold",
        halign: "center", fontSize: 11, cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 },
        lineWidth: 0,
      }}],
      ["#", "Date", "Description", "Chq/Ref. No.", "Withdrawal (Dr.)", "Deposit (Cr.)", "Balance"],
    ],
    body,
    theme: "plain",
    styles: {
      font: "SourceSans3",
      fontSize: 7.68,                          // exact reference body size
      cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },  // ≈3pt — matches reference
      textColor: [0, 0, 0],
      overflow: "linebreak",
      valign: "top",
      lineColor: grayLabel,
      lineWidth: { top: 0, right: 0, bottom: 0.12, left: 0 },
    },
    headStyles: {
      fillColor: grayLabel,
      textColor: [255, 255, 255],
      fontStyle: "normal",
      fontSize: 9,
      cellPadding: { top: 3, right: 1, bottom: 3, left: 1 },
      lineColor: [255, 255, 255],
      lineWidth: { top: 0, right: 0.3, bottom: 0, left: 0 },
    },
    // Column widths — exact from reference (white-cell bbox extraction):
    // # 31.18pt, Date 49pt, Desc 155.47pt, Chq/Ref 80.19pt, Withdrawal/Deposit/Balance 69.05pt
    columnStyles: {
      0: { cellWidth: 31.18 * PT, halign: "center" },
      1: { cellWidth: 49 * PT },
      2: { cellWidth: 155.47 * PT },
      3: { cellWidth: 80.19 * PT },
      4: { cellWidth: 69.05 * PT, halign: "right" },
      5: { cellWidth: 69.05 * PT, halign: "right" },
      6: { cellWidth: 69.05 * PT, halign: "right" },
    },
    didParseCell: (d) => {
      if (d.section === "head") {
        if (d.row.index === 0) {
          // Red banner — Source Sans 3 Regular 12pt (exact)
          d.cell.styles.font = "SourceSans3";
          d.cell.styles.fontStyle = "normal";
          d.cell.styles.fontSize = 12;
        } else {
          d.cell.styles.halign = d.column.index >= 4 ? "right" : (d.column.index === 0 ? "center" : "left");
        }
      }
    },
    didDrawPage: (d) => {
      if (d.pageNumber > 1) drawContinuationHeader(pdf, { nameDisplay, accountNumber: cfg.accountNumber, dateRange, marginL, grayLabel });
    },
  });

  // ============================================================================
  // END PAGES — pt-exact rebuild matching reference (extracted via PyMuPDF)
  // Reference tables span x=36pt..559pt (content width 523pt).
  // ============================================================================
  const tblL = 36 * PT;
  const tblR = 36 * PT;
  const tableW = pageW - tblL - tblR;
  const cx = pageW / 2;
  const ptY = (ptVal) => ptVal * PT;

  // Force a fresh page for the end matter so geometry stays deterministic
  pdf.addPage();
  drawContinuationHeader(pdf, { nameDisplay, accountNumber: cfg.accountNumber, dateRange, marginL, grayLabel });

  // ---------- Account Summary ---------- (extracted bbox values)
  // Red title bar y=80..105, text baseline 100pt, exact: 12pt Regular white
  pdf.setFillColor(...red);
  pdf.rect(tblL, ptY(80), tableW, ptY(25), "F");
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(255, 255, 255);
  {
    const t = "Account Summary";
    pdf.text(t, cx - pdf.getTextWidth(t) / 2, ptY(100));
  }

  // Gray sub-header y=105..138, 3 cells split at x=273.73 and 416.36, 9pt white
  pdf.setFillColor(...grayLabel);
  pdf.rect(tblL, ptY(105), tableW, ptY(33), "F");
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  pdf.text("Particulars",     ptY(53.4),  ptY(127));
  pdf.text("Opening Balance", ptY(285.73), ptY(127));
  pdf.text("Closing Balance", ptY(428.36), ptY(127));

  // Data row: baseline 149pt — 7.7pt Regular black; values right-aligned
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(7.7);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Savings Account (SA):", ptY(43.6), ptY(149));
  const obText = data.openingBalance;
  const cbText = data.closingBalance;
  pdf.text(obText, ptY(416.36) - 9 * PT - pdf.getTextWidth(obText), ptY(149));
  pdf.text(cbText, ptY(559)    - 9 * PT - pdf.getTextWidth(cbText), ptY(149));
  // Bottom hairline at y=151.68 — 3 segments at the same column splits
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(0.5);
  pdf.line(ptY(36),     ptY(151.68), ptY(273.73), ptY(151.68));
  pdf.line(ptY(273.73), ptY(151.68), ptY(416.36), ptY(151.68));
  pdf.line(ptY(416.36), ptY(151.68), ptY(559),    ptY(151.68));

  // ---------- End of Statement ----------
  // Title baseline 228pt — exact: 12pt Regular black
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(0, 0, 0);
  {
    const t = "End of Statement";
    pdf.text(t, cx - pdf.getTextWidth(t) / 2, ptY(228));
  }
  // Discrepancy text — 9.6pt Regular gray, baselines 243/259/275
  pdf.setFontSize(9.6);
  pdf.setTextColor(...grayLabel);
  const disc1 = "Any discrepancy in the statement should be brought to the notice of Kotak Mahindra Bank Ltd. within";
  const disc2 = "one month from the date of receipt of the statement.";
  const disc3 = "This is a system generated report and does not require signature and stamp.";
  pdf.text(disc1, cx - pdf.getTextWidth(disc1) / 2, ptY(243));
  pdf.text(disc2, cx - pdf.getTextWidth(disc2) / 2, ptY(259));
  pdf.text(disc3, cx - pdf.getTextWidth(disc3) / 2, ptY(275));

  // ---------- Hausla campaign banner ---------- (extracted: 43.17, 393.68, 508.67×84)
  try {
    const banner = await imageToDataURL("/kotak-hausla-banner.jpg");
    pdf.addImage(banner, "JPEG", ptY(43.17), ptY(393.68), ptY(508.67), ptY(84));
  } catch (e) {}

  // ---------- For Assistance bar ---------- (y=579..604, 12pt Regular white)
  pdf.setFillColor(...red);
  pdf.rect(tblL, ptY(579), tableW, ptY(25), "F");
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(255, 255, 255);
  {
    const t = "For assistance, reach out to us at:";
    pdf.text(t, cx - pdf.getTextWidth(t) / 2, ptY(599));
  }

  // ---------- Contact / Branch columns ----------
  // Vertical divider at x=185.43, y=619..675 (1pt gray) — NOT page midpoint
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(1);
  pdf.line(ptY(185.43), ptY(619), ptY(185.43), ptY(675));

  // Icons — phone (100.21..121.21, 616..637) 21×21pt; branch (361.71..382.71)
  const leftIconCx  = ptY(110.71);
  const rightIconCx = ptY(372.21);
  const iconSize = ptY(21);
  try {
    const phone = await imageToDataURL("/kotak-phone-icon.png");
    pdf.addImage(phone, "PNG", ptY(100.21), ptY(616), iconSize, iconSize);
  } catch (e) {}
  try {
    const branch = await imageToDataURL("/kotak-branch-icon.png");
    pdf.addImage(branch, "PNG", ptY(361.71), ptY(616), iconSize, iconSize);
  } catch (e) {}

  // Contact column text — exact: 9pt Regular black, baselines 650/662/674
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(0, 0, 0);
  const drawCenter = (text, baselinePt, centerXmm) => {
    pdf.text(text, centerXmm - pdf.getTextWidth(text) / 2, ptY(baselinePt));
  };
  drawCenter("Contact Us", 650, leftIconCx);
  drawCenter("1800 4100", 662, leftIconCx);
  drawCenter("(Toll-free number)", 674, leftIconCx);

  // Branch column — 9pt Regular black
  drawCenter("Branch Address", 650, rightIconCx);
  const branchAddr = `Kotak Mahindra Bank Ltd, ${cfg.branch || ""}, ${branchPhone}`;
  const baLines = pdf.splitTextToSize(branchAddr, ptY(360));
  baLines.slice(0, 2).forEach((ln, i) => {
    drawCenter(ln, 662 + i * 12, rightIconCx);
  });

  // ---------- Remember box ---------- (y=686..756 h=70, fill #EAEBEC, r=10pt)
  pdf.setFillColor(...remGray);
  pdf.roundedRect(tblL, ptY(686), tableW, ptY(70), ptY(10), ptY(10), "F");
  // Internal vertical divider at x=384.67, y=696..747
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(1);
  pdf.line(ptY(384.67), ptY(696), ptY(384.67), ptY(747));

  // "Remember!" — exact: x=51, baseline 711, 12pt SemiBold #ED1C24
  pdf.setFont("SourceSans3", "bold");
  pdf.setFontSize(12);
  pdf.setTextColor(...red);
  pdf.text("Remember!", ptY(51), ptY(711));

  // Body — exact: x=51, baselines 729/747, 12pt Regular black
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Never share personal/sensitive information like PIN, CVV, OTP", ptY(51), ptY(729));
  pdf.text("or passwords with anyone.", ptY(51), ptY(747));

  // QR — bbox (399.84, 698, 445.44, 743.6) → 45.6×45.6pt
  try {
    const qr = await imageToDataURL("/kotak-safe-qr.jpg");
    pdf.addImage(qr, "JPEG", ptY(399.84), ptY(698), ptY(45.6), ptY(45.6));
  } catch (e) {}

  // Scan-for text — RIGHT of QR, exact: 10pt Regular black, baselines 715/725/735
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Scan for",     ptY(458.61), ptY(715));
  pdf.text("more safe",    ptY(458.61), ptY(725));
  pdf.text("banking tips", ptY(458.61), ptY(735));

  // ---------- Bottom legal lines ---------- (divider y=766, CIN 783, Reg 800)
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(1);
  pdf.line(tblL, ptY(766), tblL + tableW, ptY(766));
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(0, 0, 0);
  const cin = "Kotak Mahindra Bank Ltd. | CIN: L65110MH1985PLC038137";
  pdf.text(cin, cx - pdf.getTextWidth(cin) / 2, ptY(783));
  const regOff = "Registered Office: 27 BKC, C 27, G Block, Bandra Kurla Complex, Bandra (E), Mumbai - 400 051. www.kotak.bank.in";
  pdf.text(regOff, cx - pdf.getTextWidth(regOff) / 2, ptY(800));

  // ============================================================================
  // FINAL PAGE — Important Information + Commonly Used Narrations
  // ============================================================================
  pdf.addPage();
  drawContinuationHeader(pdf, { nameDisplay, accountNumber: cfg.accountNumber, dateRange, marginL, grayLabel });

  // Important Information bar y=80..105 — exact: 12pt Regular white
  pdf.setFillColor(...red);
  pdf.rect(tblL, ptY(80), tableW, ptY(25), "F");
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(255, 255, 255);
  {
    const t = "Important Information";
    pdf.text(t, cx - pdf.getTextWidth(t) / 2, ptY(100));
  }

  // Bullets — exact text from reference Kotak statement
  const bullets = [
    "RBI mandates Positive Pay for high-value cheques from Jan 1, 2021. Customers must submit cheque details via Net/Mobile Banking or at the branch on the day of issuance or before handing it to the beneficiary. For more details, visit www.kotak.bank.in.",
    "From October 4, 2025, same-day cheque clearing will be implemented across all banks. Cheques will be credited or debited within a few hours of issuance.",
    "Complimentary insurance cover on Kotak Debit Cards (linked to Saving and Current accounts) will be discontinued w.e.f. July 20, 2025. All claims will be accepted until July 20, 2025, as per the existing process. Salary account holders may view their insurance covers under Debit Card Services in the Cards & FASTag section on the web portal. For any queries related to Debit Card insurance, write to dc.insurance@kotak.com or visit https://www.kotak.bank.in/en/personal-banking /cards/debit-cards/debit-card-services/insurnace-on-debit-card.html",
    "In order to avail TDS exemption (if eligible) on existing/new Fixed Deposits for the Financial Year 2023–24, fresh Form 15G (15H for senior citizens) must be submitted by furnishing the details of all Fixed Deposits held, at the earliest. Form 15G/15H can now be submitted conveniently through Net Banking as well. From FY 2019–20, the TDS exemption threshold is increased to Rs. 50,000 (Rs. 1,00,000 for senior citizens); hence, filing of 15G/15H is not required up to Rs. 50,000 (Rs. 1,00,000 for senior citizens) of the aggregate interest earned on bank deposits in a financial year. Please ignore this message if already submitted.",
    "RBI, vide its circular DOR.CRE.REC.23/21.08.008/2022-23 dated April 19, 2022, has issued guidelines pertaining to the opening and maintenance of Current Account(s) of customers who have availed various credit facilities from the banking system. The term \"banking system\" refers to Scheduled Commercial Banks and Payments Banks. Banks (whether lending banks or otherwise) are required to monitor all Current Account, Overdraft, and Cash Credit accounts on a regular basis, at least on a half-yearly frequency. This monitoring must specifically consider the aggregate exposure of the banking system to the borrower vis-à-vis the individual bank's share in that exposure, in order to ensure compliance with the said instructions. Detailed guidelines are available in the aforementioned circular.",
    "Deposits of up to ₹5,00,000 per depositor are fully insured by the Deposit Insurance and Credit Guarantee Corporation, under the Deposit Insurance Scheme.",
    "Goods and Services Tax (GST), at the applicable rate of 18%, is levied on relevant service charges.",
    "Please note: This statement/ advice should not be construed as a Tax Invoice under the Goods and Services Tax Act.",
  ];

  // Bullet box — rounded rect y=120..420 (h=300), white fill, gray stroke 1pt, r=10pt
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(1);
  pdf.roundedRect(tblL, ptY(120), tableW, ptY(300), ptY(10), ptY(10), "FD");

  // Body — exact: 7.68pt Regular black, line pitch 7.68pt, inter-bullet gap 10pt
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(7.68);
  const bulletTextX  = ptY(68.53);
  const bulletMarkerCX = ptY(51.53);
  const bulletLineH = 7.68;        // pt (exact line pitch from reference)
  const bulletGapPt = 10;          // pt blank between bullets
  const bulletInner = ptY(559) - bulletTextX - ptY(8);
  const blockTexts = bullets.map((b) => pdf.splitTextToSize(b, bulletInner));

  pdf.setTextColor(0, 0, 0);
  let cursorPt = 149;              // first bullet first-line baseline
  blockTexts.forEach((lines, i) => {
    // Tiny dark bullet marker — reference uses a 4×4pt image at (49.53,147)..(53.53,151)
    pdf.setFillColor(0, 0, 0);
    pdf.rect(bulletMarkerCX - ptY(2), ptY(cursorPt - 4.5), ptY(4), ptY(4), "F");
    lines.forEach((ln, j) => {
      pdf.text(ln, bulletTextX, ptY(cursorPt + j * bulletLineH));
    });
    cursorPt += lines.length * bulletLineH + bulletGapPt;
  });

  // Commonly Used Narrations bar y=470.28..495.28 — exact: 12pt Regular white
  pdf.setFillColor(...red);
  pdf.rect(tblL, ptY(470.28), tableW, ptY(25), "F");
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(255, 255, 255);
  {
    const t = "Commonly Used Narrations";
    pdf.text(t, cx - pdf.getTextWidth(t) / 2, ptY(490));
  }

  // Narrations table — 13 rows, row pitch 13.68pt, table starts y=490
  const narrations = [
    ["AP - Autopay for Billpay", "Netcard - Netc@rd transaction"],
    ["ATL - ATM withdrawal done from other bank ATM machine", "OS - Online Shopping transaction"],
    ["ATW - ATM withdrawal done from Kotak ATM machine", "OT - Online Trading transaction via Payment Gateway"],
    ["BP - Bill Pay transaction", "PB - Transaction done through Phone Banking (IVR)"],
    ["CDM - Kotak Cash Deposit Machine", "PCI/PCD - POS transaction"],
    ["CMS - Cash Management Service", "RTGS - Real Time Gross Settlement"],
    ["IB - Transaction done on Kotak Net Banking", "UPI - Unified Payment Interface"],
    ["IMPS - Immediate Payment Service", "VISACCPAY - Visa Credit Card Payment"],
    ["IMT - Instant Money Transfer", "VMT - VISA Money Transfer"],
    ["KB - Billpay transaction via Keya Chatbot", "WB - Billpay transaction via WhatsApp Banking"],
    ["MB - Transaction done on Mobile banking", "Int. Pd. - Interest credited on your savings account balance"],
    ["NACH - National Automated Clearing House", "Sweep transfer to - Booking new Term Deposit"],
    ["NEFT - National Electronic Funds Transfer", "Sweep transfer from - Broken existing Term Deposit"],
  ];
  // Narrations table — first row y=495.28..508.96, pitch 13.68pt, col split x=297.5
  const narrTopPt = 495.28;
  const rowPitchPt = 13.68;
  const colSplitPt = 297.5;
  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(9);
  pdf.setDrawColor(...grayLabel);
  pdf.setLineWidth(0.5);
  pdf.setTextColor(0, 0, 0);
  narrations.forEach((pair, i) => {
    const rowTopPt = narrTopPt + i * rowPitchPt;
    const rowBottomPt = rowTopPt + rowPitchPt;
    // 4-segment cell border per row (left col + right col, top + bottom)
    pdf.rect(tblL,            ptY(rowTopPt), ptY(colSplitPt) - tblL,            ptY(rowPitchPt));
    pdf.rect(ptY(colSplitPt), ptY(rowTopPt), tblL + tableW - ptY(colSplitPt),  ptY(rowPitchPt));
    const baselinePt = rowTopPt + 9.5;
    const fit = (txt, maxPt) => pdf.splitTextToSize(txt, ptY(maxPt))[0];
    pdf.text(fit(pair[0], colSplitPt - 36 - 8), ptY(42), ptY(baselinePt));
    pdf.text(fit(pair[1], 559 - colSplitPt - 8), ptY(colSplitPt + 4.5), ptY(baselinePt));
  });

  // --- Page footers — exact reference: gray #9fa1a4, baselines y=828pt
  // Left "Statement Generated on..." 9.6pt at x=36pt
  // Right "Page X of Y"             10pt right-aligned to x=559pt
  const total = pdf.getNumberOfPages();
  const footerY = 828 * PT;
  for (let p = 1; p <= total; p++) {
    pdf.setPage(p);
    pdf.setFont("SourceSans3", "normal");
    pdf.setTextColor(...grayLabel);
    pdf.setFontSize(9.6);
    pdf.text(genStr, 36 * PT, footerY);
    pdf.setFontSize(10);
    const pageLabel = `Page ${p} of ${total}`;
    const pw = pdf.getTextWidth(pageLabel);
    pdf.text(pageLabel, 559 * PT - pw, footerY);
  }

  await sanitizeAndDownload(pdf, `Statement_${cfg.accountNumber}.pdf`, {
    producer: "OpenPDF 2.0.3",
  });
}

// ============================================================================
// CANARA BANK — Current & Saving Account Statement export
// ============================================================================
export async function exportCanaraStatement(cfg, data) {
  // Reference PDF page: 708.661 × 841.889 pt = 250 × 297 mm (custom, NOT A4).
  // Match exactly so all measured positions transfer 1:1.
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: [250, 297], compress: true });
  pdf.setProperties({ title: "", subject: "", author: "", keywords: "" });
  pdf.setFont("helvetica", "normal");

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  // Reference margins: 14pt = 4.94mm each side.
  const marginL = 5;
  const marginR = 5;
  const contentW = pageW - marginL - marginR;

  const headerBg = [0, 153, 204];
  const headerText = [255, 255, 255];

  const pad2 = (n) => String(n).padStart(2, "0");
  const now = new Date();
  const asOfStr = `${pad2(now.getDate())}-${pad2(now.getMonth() + 1)}-${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} +0530`;

  // Canara statements show name WITHOUT salutation prefix.
  const nameDisplay = (cfg.holderName || "").trim().toUpperCase();
  const addressLines = (cfg.address || "").split("\n").filter((l) => l.trim() !== "" && l.trim() !== ".");
  const productName = cfg.productName || "1628 - Canara Angel - Lavender";
  const customerId = cfg.customerId || "";
  const branchCode = data.canaraBranchCode || cfg.branchCode || "0000";

  // ---- Logo (centered, top of page) — ref logo band ~28mm tall, top ~8mm.
  try {
    const logo = await imageToDataURL("/canara-logo.png");
    const logoH = 26;
    const logoW = 99;
    pdf.addImage(logo, "PNG", (pageW - logoW) / 2, 7, logoW, logoH);
  } catch (e) {}

  // ---- Title. Ref measured: Helvetica Bold 16.5pt, baseline y=46.5mm, underlined.
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16.5);
  pdf.setTextColor(0, 0, 0);
  const title = "Current & Saving Account Statement";
  const titleW = pdf.getTextWidth(title);
  const titleX = (pageW - titleW) / 2;
  const titleY = 46.5;
  pdf.text(title, titleX, titleY);
  pdf.setLineWidth(0.35);
  pdf.line(titleX, titleY + 1.0, titleX + titleW, titleY + 1.0);

  // ---- Address block. Ref: x=5mm, first baseline y=51.3mm, pitch 4mm, 8pt.
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  let ay = 51.3;
  pdf.text(nameDisplay, marginL, ay);
  ay += 4;
  addressLines.forEach((ln) => {
    pdf.text(ln, marginL, ay);
    ay += 4;
  });

  // ---- As-of. Ref: right-aligned, baseline y=78.9mm, 8pt regular.
  pdf.setFontSize(8);
  const asOf = `Account Statement as of ${asOfStr}`;
  const asOfW = pdf.getTextWidth(asOf);
  const asOfY = Math.max(78.9, ay + 6);
  pdf.text(asOf, pageW - marginR - asOfW, asOfY);

  // Info table starts at y=84.8mm (ref top border).
  let y = Math.max(84.8, asOfY + 6);

  // ---- Info table (2 columns)
  const infoRows = [
    ["Account Holders Name", nameDisplay],
    ["Customer Id", customerId],
    ["Branch Name", cfg.branch || ""],
    ["MICR Code", cfg.micr || ""],
    ["IFSC Code", cfg.ifsc || ""],
    ["Searched By", `From ${data.startDate} To ${data.endDate}`],
    ["Account Number", cfg.accountNumber || ""],
    ["Account Currency", "INR"],
    ["Product Name", productName],
    ["Opening Balance", `Rs. ${data.openingBalance}`],
    ["Closing Balance", `Rs. ${data.closingBalance}`],
  ];

  // Info table — measured from ref:
  //   11 rows, avg row pitch 17.89pt = 6.31mm
  //   Text width fits Helvetica 9pt regular (label) / 9pt regular (value)
  //   Padding: top ~2.2mm, bottom ~1.5mm (computed from bbox vs border y)
  //   Label x=17.67pt = 6.24mm (= marginL 5mm + 1.24mm padding)
  //   Value x=358.33pt = 126.46mm (= divider 125mm + 1.46mm padding)
  //   50/50 split, divider at 125mm (page-content midpoint)
  autoTable(pdf, {
    startY: y,
    margin: { left: marginL, right: marginR },
    showHead: "never",
    body: infoRows,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: { top: 2.2, right: 1.5, bottom: 1.5, left: 1.3 },
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      textColor: [0, 0, 0],
      valign: "top",
      minCellHeight: 6.31,
    },
    columnStyles: {
      0: { cellWidth: contentW * 0.5, fontStyle: "bold" },
      1: { cellWidth: contentW * 0.5, fontStyle: "normal" },
    },
  });

  // Gap from info table bottom (y=148mm) to txn table top (y=165mm) = 17mm.
  y = pdf.lastAutoTable.finalY + 17;

  // ---- Transactions table
  const body = data.rows.map((r) => [
    r.txnDate,
    r.valueDate,
    r.chequeNo || r.ref,
    r.description,
    r.branchCode || branchCode,
    r.debit,
    r.credit,
    r.balance,
  ]);

  autoTable(pdf, {
    startY: y,
    margin: { left: marginL, right: marginR, top: 30, bottom: 22 },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    pageBreak: "auto",
    head: [["Txn Date","Value Date","Cheque No.","Description","Branch\nCode","Debit","Credit","Balance"]],
    body,
    theme: "grid",
    // Body — ref: 8pt regular, row pitch 29.6mm (84pt). Description has 4 lines
    // at 20pt (7.06mm) line pitch. Padding: top 2.5mm, bottom 3.4mm.
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: { top: 2.5, right: 1.2, bottom: 3.4, left: 1.4 },
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      textColor: [0, 0, 0],
      overflow: "linebreak",
      valign: "top",
      minCellHeight: 29.6,
    },
    // Header — ref: 9pt bold white on cyan, 2-line "Branch/Code" needs ~17mm.
    headStyles: {
      fillColor: headerBg,
      textColor: headerText,
      fontStyle: "bold",
      fontSize: 9,
      halign: "center",
      valign: "middle",
      cellPadding: { top: 2.5, right: 1.5, bottom: 2.5, left: 1.5 },
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      minCellHeight: 17,
    },
    // Column widths in mm — measured from reference PDF dividers (pt → mm):
    // Dividers (pt): 14, 95.5, 163.1, 251.9, 408.3, 462.5, 537.4, 612.2, 693.8
    // Widths (mm):   28.74, 23.85, 31.33, 55.17, 19.12, 26.42, 26.39, 28.79
    // Total = 239.81mm ≈ contentW (240mm at 5mm margins).
    columnStyles: {
      0: { cellWidth: 28.74, halign: "left" },   // Txn Date
      1: { cellWidth: 23.85, halign: "left" },   // Value Date
      2: { cellWidth: 31.33, halign: "left" },   // Cheque No.
      3: { cellWidth: 55.17, halign: "left" },   // Description
      4: { cellWidth: 19.12, halign: "left" },   // Branch Code
      5: { cellWidth: 26.42, halign: "right" },  // Debit
      6: { cellWidth: 26.39, halign: "right" },  // Credit
      7: { cellWidth: 28.79, halign: "right" },  // Balance
    },
    didDrawPage: async () => {
      // Continuation pages: repeat logo at same top position.
      try {
        const logo = await imageToDataURL("/canara-logo.png");
        const logoW = 99;
        const logoH = 26;
        if (pdf.internal.getCurrentPageInfo().pageNumber > 1) {
          pdf.addImage(logo, "PNG", (pageW - logoW) / 2, 7, logoW, logoH);
        }
      } catch (e) {}
    },
  });

  // ---- Disclaimer + END OF STATEMENT (on final txn page, push new page if tight)
  let fy = pdf.lastAutoTable.finalY + 8;
  const DISCLAIMER_BLOCK_MM = 70;
  if (fy + DISCLAIMER_BLOCK_MM > pageH - 18) {
    pdf.addPage();
    try {
      const logo = await imageToDataURL("/canara-logo.png");
      pdf.addImage(logo, "PNG", (pageW - 99) / 2, 7, 99, 26);
    } catch (e) {}
    fy = 44;
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Disclaimer:", marginL, fy);
  fy += 4.5;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  const para1 =
    'Unless the constituent brings to the notice of the bank any discrepancy/ errors/ omission/ unauthorised debits immediately, the entries in such pass sheet shall be deemed as correct and shall bind the constituent for all purposes and intents beware of phishing attacks through emails or fake website IMB users are requested to note that Canara Bank does not seek any information through email. Do not click on any link which has come through email from unexpected sources. It may contain malicious code or could be an attempt to "phish". Always login through www.canarabank.com. Please beware of phishing change in the address of Account holder/ PA holder, if any, may please be informed to the branch along with address proof.';
  pdf.splitTextToSize(para1, contentW).forEach((ln) => {
    pdf.text(ln, marginL, fy);
    fy += 3.6;
  });
  fy += 3;
  const para2 =
    "If you have any Banking Grievance, lodge complaint in https://canarabank.net.in/cpgrs/login.aspx. If not satisfied with the resolution, you can contact Banking Ombudsman:";
  pdf.splitTextToSize(para2, contentW).forEach((ln) => {
    pdf.text(ln, marginL, fy);
    fy += 3.6;
  });
  [
    "Centralized Receipt & Processing Center (CRPC) Office of Banking Ombudsman,",
    "Reserve Bank of India,",
    "4th Floor, Central Vista,",
    "Sector-17, Chandigarh-160017",
    "Toll Free No 14448",
    "Online Complaint Registration Portal: https://cms.rbi.org.in",
  ].forEach((ln) => {
    pdf.text(ln, marginL, fy);
    fy += 3.6;
  });

  fy += 3;
  const endLine = "----------------------------- END OF STATEMENT ---------------------------------";
  const endW = pdf.getTextWidth(endLine);
  pdf.text(endLine, (pageW - endW) / 2, fy);

  // ---- Round stamp on every page, footer page number
  const totalPages = pdf.getNumberOfPages();
  let stampData = null;
  try {
    stampData = await imageToDataURL("/canara-stamp.png");
  } catch (e) {}
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    if (stampData) {
      // Ref stamp: ~24×24mm at right-bottom, above page label.
      pdf.addImage(stampData, "PNG", pageW - marginR - 26, pageH - 35, 24, 24);
    }
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);
    const pageLabel = `Page ${p} of ${totalPages}`;
    const plW = pdf.getTextWidth(pageLabel);
    // Ref baseline y=292.7mm.
    pdf.text(pageLabel, pageW - marginR - plW, 292.7);
  }

  // Match original Canara PDF fingerprint:
  //   PDF 1.4, /Producer + /Creator = "Apache FOP Version 2.3", /Lang (x-unknown),
  //   /PageLabels, per-page Bleed/Crop/TrimBox, FOP-shaped XMP stream,
  //   no /ModDate. canaraStructure flag handles all of it in sanitizeAndDownload.
  await sanitizeAndDownload(pdf, `Statement_${cfg.accountNumber}.pdf`, {
    producer: "Apache FOP Version 2.3",
    creator: "Apache FOP Version 2.3",
    canaraStructure: true,
  });
}

// Continuation-page header — matches reference page 2+ header
// Name baseline ≈ 22pt, Account No. ≈ 34pt, Account Statement ≈ 46pt (pt from page top)
function drawContinuationHeader(pdf, { nameDisplay, accountNumber, dateRange, marginL, grayLabel }) {
  pdf.setFont("SourceSans3", "bold");
  pdf.setFontSize(10);
  pdf.setTextColor(0, 0, 0);
  pdf.text(nameDisplay, marginL, 22 * PT);

  pdf.setFont("SourceSans3", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...grayLabel);
  pdf.text("Account No.", marginL, 34 * PT);
  const anoLabelW = pdf.getTextWidth("Account No.");
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("SourceSans3", "bold");
  pdf.text(" " + String(accountNumber), marginL + anoLabelW, 34 * PT);

  pdf.setFont("SourceSans3", "normal");
  pdf.setTextColor(...grayLabel);
  pdf.text("Account Statement", marginL, 46 * PT);
  const asLabelW = pdf.getTextWidth("Account Statement");
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("SourceSans3", "bold");
  pdf.text(" " + dateRange, marginL + asLabelW, 46 * PT);
}

export async function exportAxisBankStatement(cfg, data) {
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: "", subject: "", author: "", keywords: "" });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const accNo = cfg.accountNumber || "";

  // Reference page is A4 595.28 x 841.89 pt. All positions below are lifted
  // directly from the original PDF content stream (pt), mapped to mm.
  const PTMM = 0.352778;            // 1pt in mm
  const X = (p) => p * PTMM;        // x from left edge
  const Yt = (p) => (841.89 - p) * PTMM; // text baseline from top edge
  const marginL = X(36);           // 12.70mm — table left border
  const marginR = X(36);           // symmetric right margin
  const innerW = pageW - marginL - marginR;
  const rightEdge = X(570.3);      // right column is right-aligned to this edge

  // Logo: original CTM `176.4 0 0 40.6 201 796` → 62.23 x 14.32mm at (201, top)
  try {
    const logo = await imageToDataURL("/axis-logo.png");
    const logoW = X(176.4), logoH = X(40.6);
    const logoX = X(201), logoY = (841.89 - (796 + 40.6)) * PTMM; // top of image
    pdf.addImage(logo, "PNG", logoX, logoY, logoW, logoH);
  } catch (e) {
    console.error("Axis logo failed to embed:", e);
  }

  pdf.setTextColor(0, 0, 0);
  pdf.setFontSize(9);
  const leftX = X(38);

  // --- Holder name (Times-Bold 9) + underline (0.6pt rule, 3pt below baseline) ---
  pdf.setFont("times", "bold");
  const nameStr = (cfg.holderName || "").toUpperCase();
  pdf.text(nameStr, leftX, Yt(777));
  const nameW = pdf.getTextWidth(nameStr);
  pdf.setLineWidth(X(0.6));
  pdf.line(leftX, Yt(774), leftX + nameW, Yt(774));

  // --- Left column (Times-Roman 9, 13pt line steps) ---
  pdf.setFont("times", "normal");
  const addressLines = (cfg.address || "")
    .split("\n").map((l) => l.trim()).filter((l) => l !== "");
  pdf.text(`Joint Holder:- ${cfg.jointHolder || "-"}`, leftX, Yt(764));
  let lyPt = 751;                       // first address line
  for (const l of addressLines) { pdf.text(l, leftX, Yt(lyPt)); lyPt -= 13; }
  lyPt -= 13;                           // one blank line before contact block
  pdf.text(`Registered Mobile No: ${cfg.registeredMobile || ""}`, leftX, Yt(lyPt)); lyPt -= 13;
  pdf.text(`Registered Email ID: ${cfg.registeredEmail || ""}`, leftX, Yt(lyPt)); lyPt -= 13;
  pdf.text(`Scheme: ${cfg.scheme || "CA - BUSINESS SELECT"}`, leftX, Yt(lyPt)); lyPt -= 13;
  pdf.text("Currency: INR", leftX, Yt(lyPt));

  // --- Right column (right-aligned to rightEdge, at fixed reference rows) ---
  const rr = (label, value, yp) =>
    pdf.text(`${label}: ${value ?? ""}`, rightEdge, Yt(yp), { align: "right" });
  rr("Customer ID", cfg.customerId, 712);
  rr("IFSC Code", cfg.ifsc, 699);
  rr("MICR Code", cfg.micr, 686);
  rr("Nominee Registered", cfg.nominee || "Y", 673);
  rr("PAN", cfg.pan || "", 647);
  rr("CKYC No", cfg.ckyc, 634);

  // --- Title (Times-Bold 10, baseline y=604) ---
  pdf.setFont("times", "bold");
  pdf.setFontSize(10);
  pdf.text(
    `Statement of Axis Account No: ${accNo} for the period (From: ${data.startDateDMY}  To: ${data.endDateDMY})`,
    pageW / 2, Yt(604), { align: "center" }
  );

  // Transaction table — header top border just above header baseline (583pt)
  let y = Yt(591);
  const OPENING = "__OPENING__", TOTAL = "__TOTAL__", CLOSING = "__CLOSING__";
  const body = [
    ["", "", "OPENING BALANCE", "", "", data.openingBalance, "", OPENING],
    ...data.rows.map((r) => [r.txnDate, r.chqNo, r.description, r.debit, r.credit, r.balance, r.initBr, ""]),
    ["", "", "TRANSACTION TOTAL", data.totalDebit, data.totalCredit, "", "", TOTAL],
    ["", "", "CLOSING BALANCE", "", "", data.closingBalance, "", CLOSING],
  ];

  autoTable(pdf, {
    startY: y,
    margin: { left: marginL, right: marginR, top: 14, bottom: 14 },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    head: [["Tran Date", "Chq No", "Particulars", "Debit", "Credit", "Balance", "Init. Br"]],
    body: body.map((r) => r.slice(0, 7)),
    theme: "grid",
    styles: {
      font: "times", fontSize: 9,
      cellPadding: { top: 0.6, right: 1, bottom: 0.6, left: 1 },
      lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0],
      overflow: "linebreak", valign: "top",
    },
    headStyles: {
      fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold",
      fontSize: 9, lineColor: [0, 0, 0], lineWidth: 0.2, halign: "center",
    },
    // Column widths measured from reference column boundaries (pt → mm)
    columnStyles: {
      0: { cellWidth: X(52),  halign: "left" },   // Tran Date  36-88
      1: { cellWidth: X(40),  halign: "center" }, // Chq No     88-128
      2: { cellWidth: X(205), halign: "left" },   // Particulars 128-333
      3: { cellWidth: X(59),  halign: "right" },  // Debit      333-392
      4: { cellWidth: X(66),  halign: "right" },  // Credit     392-458
      5: { cellWidth: X(69),  halign: "right" },  // Balance    458-527
      6: { cellWidth: X(32),  halign: "right" },  // Init. Br   527-559
    },
    didParseCell: (d) => {
      if (d.section === "head") {
        d.cell.styles.halign = d.column.index === 0 ? "left" : "center";
      }
      if (d.section === "body") {
        const tag = body[d.row.index][7];
        if (tag) d.cell.styles.fontStyle = "bold";
      }
    },
  });

  y = pdf.lastAutoTable.finalY + 8;

  // Charge breakup
  const ensure = (need) => { if (y + need > pageH - 14) { pdf.addPage(); y = 16; } };
  ensure(30);
  pdf.setFont("times", "bold");
  pdf.setFontSize(9);
  pdf.text(
    `Charge breakup of Axis Account No :${accNo} for the period (From : ${data.startDateDMY}  To : ${data.endDateDMY})`,
    pageW / 2, y, { align: "center" }
  );
  y += 3;

  const chargePeriod = (data.startDateDMY || "").slice(3); // MM-YYYY
  autoTable(pdf, {
    startY: y,
    margin: { left: marginL + 14, right: marginR + 14, bottom: 14 },
    head: [["Sr. No.", "Period", "Recover Date", "Charge Type", "Total(RS).", "Charges(RS)."]],
    body: [["1", chargePeriod, data.startDateDMY, "Monthly Service Charge", "100", "100"]],
    theme: "grid",
    styles: {
      font: "times", fontSize: 9, halign: "center",
      cellPadding: { top: 0.8, right: 1, bottom: 0.8, left: 1 },
      lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0], valign: "top",
    },
    headStyles: {
      fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold",
      fontSize: 9, lineColor: [0, 0, 0], lineWidth: 0.2,
    },
  });
  y = pdf.lastAutoTable.finalY + 6;

  // Legal block
  pdf.setFont("times", "normal");
  pdf.setFontSize(9);
  const para = (txt, gap = 3) => {
    const lines = pdf.splitTextToSize(txt, innerW);
    ensure(lines.length * 3.9 + gap);
    pdf.text(lines, marginL, y, { lineHeightFactor: 1.2 });
    y += lines.length * 3.9 + gap;
  };
  para("1. The 'charges' in the above statement indicate the net chargeable amount for the month. However the actual charge debited to the account might have elements of past unrecoverd charge also.");
  para("2. The chargeable amount is exclusive of Goods and Serivce Tax.");
  para("Unless the constituent notifies the bank immediately of any discrepancy found by him/her in this statement of Account, it will be taken that he/she has found the account correct.");
  para("The closing balance as shown/displayed includes not only the credit balance and / or overdraft limit, but also funds which are under clearing. It excludes the amount marked as lien, if any. Hence the closing balance displayed may not be the effective available balance. For any further clarifications, please contact the Branch.");
  para("We would like to reiterate that, as a policy, Axis Bank never asks you to share, disclose, or revalidate your login Id, password or debit card number  number through emails OR phone call Further,we would like to reiterate that Axis Bank shall not be liable for any losses arising from you sharing/disclosing of your login id, password and debit card number to anyone. Please co-operate by forwarding all such suspicious/spam emails, if received by you, to customer.service@axis.bank.in");
  para("Deposit Insurance and Credit Guarantee Corporation (DICGC) insurance cover is applicable in all Banks' deposits, such as savings, current, fixed, recurring etc* up to maximum amount of Rs 5 Lakh including principal & interest both* (* exceptions and details please refer www.dicgc.org.in )");
  para("REGISTERED OFFICE - AXIS BANK LTD,TRISHUL,Opp. Samartheswar Temple, Near Law Garden, Ellisbridge, Ahmedabad . 380006.", 5);

  // Legends
  const legends = [
    "Legends :",
    "ICONN-Transaction trough Internet Banking",
    "VMT-ICON-Visa Money Transfer through Internet Banking",
    "AUTOSWEEP-Transfer to linked fixed deposit",
    "REV SWEEP-Interest on Linked fixed Deposit",
    "SWEEP TRF-Transfer from Linked Fixed Deposit / Account",
    "VMT-Visa Money Transfer through ATM",
    "CWDR-Cash Withdrawal through ATM",
    "PUR-POS purchase",
    "TIP/ SCG-Surcharge on usage of debit card at pumps/railway ticket purchase or hotel tips",
    "RATE.DIFF-Difference in rates on usage of card internationally",
    "CLG-Cheque Clearing Transaction",
    "EDC-Credit transaction through EDC Machine",
    "SETU -Seamless electronic fund transfer through AXIS Bank",
    "Int.pd-Interest paid to customer",
    "Int.Coll-Interest collected from the customer",
  ];
  ensure(legends.length * 3.6 + 6);
  legends.forEach((l, i) => {
    pdf.setFont("times", i === 0 ? "bold" : "normal");
    pdf.text(l, marginL, y);
    y += 3.9;
  });
  y += 4;

  ensure(12);
  pdf.setFont("times", "normal");
  pdf.text("This is a system generated output and requires no signature.", marginL, y);
  y += 6;
  pdf.setFont("times", "bold");
  pdf.setFontSize(9);
  pdf.text("++++ End of Statement ++++", pageW / 2, y, { align: "center" });

  await sanitizeAndDownload(pdf, `Statement_${accNo}.pdf`, {
    producer: "iText® 5.5.13.3 ©2000-2022 iText Group NV (AGPL-version)",
    itextXmp: true,
    keepFonts: ["Helvetica", "Times-Roman", "Times-Bold"],
  });
}


// SBI2 — modern JasperReports/OpenPDF "Account Summary" statement.
// Coordinates lifted from the reference PDF (pt). PyMuPDF y is top-down, same
// as jsPDF, so Y(p)=p*PTMM with baseline:"top" maps text directly.
export async function exportSBI2Statement(cfg, data) {
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: "", subject: "", author: "", keywords: "" });
  await registerSBI2Fonts(pdf); // Liberation Sans (Arial-metric; ₹ grafted in)

  const PTMM = 0.352778;
  const X = (p) => p * PTMM;
  const Y = (p) => p * PTMM;
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const IND = [84, 82, 170];          // #5452AA band / table header
  const PURP = [111, 23, 189];        // #6F17BD divider lines
  const VAL = [0, 0, 0];              // body text black
  const F = (b) => pdf.setFont("LiberationSans", b ? "bold" : "normal");

  const T = (s, x, y, o = {}) => {
    F(o.bold);
    pdf.setFontSize(o.size || 10);
    pdf.setTextColor(...(o.color || VAL));
    pdf.text(String(s ?? ""), X(x), Y(y), { baseline: "top", align: o.align || "left" });
  };

  // Icons cropped pixel-exact from the reference (already #673391). Each value
  // is the icon's exact ink bounding box on the reference page: [x0,y0,w,h] in pt.
  const ICON_BBOX = {
    person: [37.4, 94.4, 16.2, 16.2], email: [38.75, 124.2, 13.5, 10.6],
    place: [38.45, 160.5, 14.15, 17.25], event: [40.5, 205.7, 12.0, 13.55],
    wallet: [35.95, 322.0, 15.95, 15.05], bank: [34.9, 424.45, 15.55, 15.75],
    place_r: [322.45, 142.5, 14.15, 17.25], bank_r: [319.9, 195.45, 15.55, 15.75],
    description: [321.4, 325.45, 16.35, 16.35], personadd: [321.0, 423.0, 16.6, 11.5],
  };
  const ic = {};
  for (const n of [...Object.keys(ICON_BBOX), "event_white"]) {
    try { ic[n] = await imageToDataURL(`/sbi2/${n}.png`); } catch (e) { /* ignore */ }
  }
  // Draw icon at its exact reference bounding box.
  const icon = (n) => {
    const b = ICON_BBOX[n];
    if (ic[n] && b) pdf.addImage(ic[n], "PNG", X(b[0]), Y(b[1]), X(b[2]), X(b[3]));
  };
  // Divider bar (#6F17BD, 1pt wide) between icon and text
  const sep = (x, y0, y1) => {
    pdf.setDrawColor(...PURP); pdf.setLineWidth(X(1));
    pdf.line(X(x), Y(y0), X(x), Y(y1));
  };

  const acc = cfg.accountNumber || "";
  const c = (k, d) => (cfg[k] != null && cfg[k] !== "" ? cfg[k] : d);
  const salutedName = cfg.salutation ? `${cfg.salutation}  ${cfg.holderName || ""}` : (cfg.holderName || "");

  // ===== Page-1 header band (reference: indigo fill 0-54pt with a black border) =====
  pdf.setFillColor(...IND);
  pdf.rect(0, 0, pageW, Y(54), "F");
  pdf.setDrawColor(0, 0, 0); pdf.setLineWidth(X(1));
  pdf.rect(0, 0, pageW, Y(54), "S");
  try {
    const logo = await imageToDataURL("/sbi2-logo.png");
    pdf.addImage(logo, "PNG", X(34.94), Y(3.19), X(106.62), Y(35.62)); // exact reference bbox
  } catch (e) { console.error("SBI2 logo failed:", e); }
  T("Welcome:", 524, 13.8, { size: 10, color: [255, 255, 255] });
  T(salutedName, 478, 29.8, { size: 10, color: [255, 255, 255] });
  T("Account Summary", 34, 37.5, { size: 12, color: [255, 255, 255] });
  // date box (reference: white-stroked rounded rect at 242.9,14.9 → 357.7,36.6)
  pdf.setDrawColor(253, 254, 254); pdf.setLineWidth(X(0.75));
  pdf.roundedRect(X(242.9), Y(14.9), X(114.8), Y(21.7), 2, 2, "S");
  if (ic.event_white) pdf.addImage(ic.event_white, "PNG", X(247.5), Y(21.5), X(13), X(13));
  T(`As on ${data.endDateDMY}`, 269, 18.8, { size: 10, color: [255, 255, 255] });

  // ===== Section title + gray rule (#CCCCCC 1pt at y81.5) =====
  T("STATEMENT OF ACCOUNT", pageW / (2 * PTMM), 54.5, { size: 12, color: [0, 0, 0], align: "center" });
  pdf.setDrawColor(204, 204, 204); pdf.setLineWidth(X(1));
  pdf.line(X(32), Y(81.5), X(566), Y(81.5));

  // ===== LEFT column — personal + balances =====
  icon("person"); sep(60, 95, 110);
  T(salutedName, 66, 93.5, { size: 12 });
  icon("email"); sep(60, 120, 135);
  T(c("email", ""), 65, 118.8, { size: 10 });
  icon("place"); sep(60, 150, 190);
  const addr = (cfg.address || "").split("\n").map((l) => l.trim()).filter((l) => l && l !== ".");
  addr.slice(0, 5).forEach((l, i) => T(l, 67, 150.8 + i * 10.5, { size: 10 }));
  icon("event"); sep(60, 205, 220);
  T("Date of Statement", 68, 203.8, { size: 10 });
  T(":", 199, 203.6, { size: 11 });
  T(data.endDateDMY, 207, 203.8, { size: 10 });

  // Balances block — wallet centered on the block, bank icon at its foot
  icon("wallet"); sep(60, 233, 413);
  icon("bank");
  const bal = [
    ["Clear Balance", `${data.openingBalance}CR`, 232.8],
    ["Uncleared Amount", "0.00", 254.8],
    ["+MOD Bal", "0.00", 278.8],
    ["Lien", "0.0", 299.8],
    ["Limit", "0.00", 324.8],
    ["Monthly Avg Balance", "0.00", 349.8],
    ["Interest Rate", `${c("interestRate", "2.50")} % p.a.`, 371.8],
    ["Drawing Power", "0.00", 393.8],
    ["Account open Date", c("accountOpenDate", "09/05/2022"), 423.8],
  ];
  for (const [k, v, y] of bal) {
    T(k, 65, y, { size: 10 });
    T(":", 199, y - 0.2, { size: 11 });
    T(v, 207, y - 0.3, { size: 10 });
  }

  // ===== RIGHT column — bank / account details =====
  icon("place_r"); sep(343, 136, 166);
  T("State Bank of India", 342, 88.3, { size: 14, color: [0, 183, 255] }); // cyan #00B7FF
  T(c("branchName", "Biaora"), 344, 109.4, { size: 10 });
  (cfg.branchAddress || "ANAND RESIDENCY, A.B. ROAD,\nBIAORA, DISTRICT RAJGARH,\nMADHYA PRADESH,")
    .split("\n").forEach((l, i) => T(l.trim(), 347, 134.9 + i * 9.9, { size: 8.5 }));
  icon("bank_r"); sep(343, 177, 244);
  const rightRows = (rows) => {
    for (const [k, v, y, vsize] of rows) {
      T(k, 348, y, { size: 10 });
      T(":", 442, y - 1.2, { size: 11 });
      T(v, 451, y, { size: vsize || 10 });
    }
  };
  rightRows([
    ["Branch Code", c("branchCode", "10808"), 174.8],
    ["Branch Name", c("branchName", "Biaora"), 191.8],
    ["Branch Email ID", c("branchEmail", "SBI.10808@SBI.CO.IN"), 209.8, 9.5],
    ["Branch Phone", c("branchPhone", "9425019585"), 228.8],
  ]);
  icon("description"); sep(343, 255, 410);
  rightRows([
    ["CIF Number", c("cif", "92450419717"), 255.8],
    ["Account Number", acc, 273.8],
    ["Product", c("product", "-"), 291.8],
    ["IFSC Code", c("ifsc", "SBIN0010808"), 311.8],
    ["Currency", c("currency", "INR"), 333.8],
    ["Account Status", c("accountStatus", "OPEN"), 353.8],
    ["CKYCR Number", c("ckyc", ""), 375.8],
    ["MICR Code", c("micr", ""), 394.8],
  ]);
  icon("personadd"); sep(343, 419, 439);
  rightRows([["Nominee Name", c("nominee", "XXXXXXXXXX"), 420.8]]);

  // ===== Statement From line =====
  T(`Statement From : ${data.startDateDMY} to ${data.endDateDMY}`, pageW / (2 * PTMM), 459.8,
    { size: 10, align: "center" });

  // ===== Transaction table =====
  const head = [["Value Date", "Post Date", "Details", "Ref No/\nCheque\nNo", "₹ Debit", "₹ Credit", "Balance"]];
  const bodyRows = data.rows.map((r) => [r.valueDate, r.postDate, r.description, r.ref, r.debit, r.credit, r.balance]);
  // Reference closes the table on every page with a solid indigo bar (empty cells).
  const foot = [["", "", "", "", "", "", ""]];

  // Reference row heights (pt): header 37, data 31, indigo footer 30.
  const HEAD_H = Y(37), ROW_H = Y(31), FOOT_H = Y(30);
  autoTable(pdf, {
    startY: Y(490),
    margin: { left: X(20), right: X(20), top: Y(20), bottom: 16 },
    showHead: "everyPage",
    showFoot: "everyPage",
    rowPageBreak: "avoid",
    head,
    body: bodyRows,
    foot,
    theme: "grid",
    styles: {
      font: "LiberationSans", fontSize: 9, textColor: VAL,
      cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
      minCellHeight: ROW_H,
      lineColor: [184, 184, 184], lineWidth: 0.35, valign: "top", // #B8B8B8 grid
    },
    headStyles: {
      fillColor: IND, textColor: [255, 255, 255], fontStyle: "bold",
      fontSize: 10, halign: "center", valign: "middle", lineColor: IND, lineWidth: 0.35,
      cellPadding: { top: 0.5, right: 1.2, bottom: 0.5, left: 1.2 }, minCellHeight: HEAD_H,
    },
    footStyles: {
      fillColor: IND, textColor: IND, fontSize: 9, lineColor: IND, lineWidth: 0.35,
      cellPadding: { top: 0, right: 2, bottom: 0, left: 2 }, minCellHeight: FOOT_H,
    },
    columnStyles: {
      0: { cellWidth: X(55), halign: "center" },  // Value Date  20-75
      1: { cellWidth: X(55), halign: "center" },  // Post Date   75-130
      2: { cellWidth: X(150), halign: "left" },   // Details     130-280
      3: { cellWidth: X(50), halign: "center" },  // Ref No      280-330
      4: { cellWidth: X(80), halign: "center" },  // ₹ Debit     330-410 (centered)
      5: { cellWidth: X(80), halign: "center" },  // ₹ Credit    410-490 (centered)
      6: { cellWidth: X(85), halign: "center" },  // Balance     490-575 (centered)
    },
    didDrawPage: () => {
      const pn = pdf.internal.getNumberOfPages();
      pdf.setTextColor(0, 0, 0); pdf.setFontSize(8); F(false);
      pdf.text(`Page no. ${pn}`, pageW / 2, pageH - 6, { align: "center" });
    },
  });

  // ===== Statement Summary + disclaimer (after the table) =====
  let y = (pdf.lastAutoTable.finalY || 0) + 8;
  const need = 60;
  if (y + need > pageH - 16) { pdf.addPage(); y = 18; }
  const yp = y / PTMM; // back to pt grid for T()
  T(`Statement Summary : ${data.startDateDMY} To ${data.endDateDMY}`, 34, yp, { size: 11 });
  const sumRows = [
    ["Brought Forward", `${data.openingBalance}CR`],
    ["Total Debits", data.totalDebit],
    ["Total Credits", data.totalCredit],
    ["Closing Balance", `${data.closingBalance}CR`],
    ["Dr Count", String(data.drCount)],
    ["Cr Count", String(data.crCount)],
  ];
  sumRows.forEach((r, i) => {
    const ry = yp + 18 + i * 14;
    T(r[0], 40, ry, { size: 10 });
    T(":", 150, ry, { size: 10 });
    T(r[1], 158, ry, { size: 10 });
  });

  let dy = yp + 18 + sumRows.length * 14 + 12;
  F(false); pdf.setFontSize(8); pdf.setTextColor(0, 0, 0);
  const disc = [
    "Please do not share your ATM, Debit/Credit Card number, PIN (Personal Identification number ), OTP (One-Time Password), Username or Password with",
    "anyone via email, SMS, phone call, or any other medium. Bank never asks for such information.",
    "If your account is operated by a Power of Attorney holder, please review the transactions with extra care.",
    "This is a computer generated statement and does not require a signature.",
  ];
  for (const line of disc) { pdf.text(line, X(34), Y(dy), { baseline: "top" }); dy += 12; }

  await sanitizeAndDownload(pdf, `Statement_${acc}.pdf`, {
    producer: "OpenPDF 1.3.32",
    creator: "JasperReports Library version 6.21.2-8434a0bd7c3bbc37cbf916f2968d35e4b165821a",
    pdfVersion: "1.5",
    openPdfDates: true,
  });
}
