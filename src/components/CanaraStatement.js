import React from "react";

const HEADER_BG = "#0099CC";

function InfoRow({ label, value }) {
  // Ref measured: row pitch 6.31mm, padding top 2.2mm / bot 1.5mm, font 9pt
  return (
    <tr style={{ height: "6.31mm" }}>
      <td style={{ border: "1px solid #000", padding: "2.2mm 1.5mm 1.5mm 1.3mm", fontWeight: 700, width: "50%", fontSize: "9pt", verticalAlign: "top" }}>{label}</td>
      <td style={{ border: "1px solid #000", padding: "2.2mm 1.5mm 1.5mm 1.5mm", width: "50%", fontSize: "9pt", verticalAlign: "top" }}>{value}</td>
    </tr>
  );
}

export default function CanaraStatement({ cfg, data }) {
  const addressLines = (cfg.address || "").split("\n").filter((l) => l.trim() !== "" && l.trim() !== ".");
  // Canara statements show name WITHOUT salutation prefix.
  const nameDisplay = (cfg.holderName || "").toUpperCase();

  const branchCode = data.canaraBranchCode || cfg.branchCode || "0000";
  const productName = cfg.productName || "1628 - Canara Angel - Lavender";
  const customerId = cfg.customerId || "";
  const accountCurrency = "INR";

  const pad2 = (n) => String(n).padStart(2, "0");
  const now = new Date();
  const asOfStr = `${pad2(now.getDate())}-${pad2(now.getMonth() + 1)}-${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} +0530`;

  const headerCellStyle = {
    background: HEADER_BG,
    color: "#FFFFFF",
    fontWeight: 700,
    border: "1px solid #000",
    padding: "2.5mm 1.5mm",
    fontSize: "9pt",
    textAlign: "center",
    verticalAlign: "middle",
    lineHeight: "4.5mm",
    height: "17mm",
  };
  const txnCellStyle = (align = "left") => ({
    border: "1px solid #000",
    padding: "2.5mm 1.4mm 3.4mm 1.4mm",
    fontSize: "8pt",
    textAlign: align,
    verticalAlign: "top",
    wordBreak: "break-all",
    whiteSpace: "pre-line",
    lineHeight: "7.06mm",
    height: "29.6mm",
  });

  return (
    <div
      className="bg-white text-black"
      style={{
        // Reference page: 250 × 297 mm (custom, NOT A4). Match exactly.
        width: "250mm",
        minHeight: "297mm",
        padding: "8mm 5mm",
        fontFamily: "Helvetica, Arial, sans-serif",
        color: "#111",
        fontSize: 11,
      }}
    >
      {/* Logo — centered, height 26mm, top 7mm */}
      <div style={{ textAlign: "center", marginTop: "0mm", marginBottom: "5.5mm" }}>
        <img src="/canara-logo.png" alt="Canara Bank" style={{ height: "26mm" }} crossOrigin="anonymous" />
      </div>

      {/* Title — Helvetica Bold 16.5pt, centered, underlined */}
      <div style={{ textAlign: "center", fontSize: "16.5pt", fontWeight: 700, textDecoration: "underline", marginBottom: "5mm" }}>
        Current &amp; Saving Account Statement
      </div>

      {/* Address — 8pt, 4mm line pitch, first baseline ~51.3mm */}
      <div style={{ fontSize: "8pt", lineHeight: "4mm" }}>
        <div>{nameDisplay}</div>
        {addressLines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>

      {/* As-of — right-aligned, baseline ~78.9mm, 8pt */}
      <div style={{ textAlign: "right", fontSize: "8pt", marginTop: "9mm", marginBottom: "6mm" }}>
        Account Statement as of {asOfStr}
      </div>

      {/* Info table — top y=84.8mm, 11 rows × 6.31mm pitch, 50/50 split, 9pt font */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "15mm", tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: "50%" }} />
          <col style={{ width: "50%" }} />
        </colgroup>
        <tbody>
          <InfoRow label="Account Holders Name" value={nameDisplay} />
          <InfoRow label="Customer Id" value={customerId} />
          <InfoRow label="Branch Name" value={cfg.branch} />
          <InfoRow label="MICR Code" value={cfg.micr} />
          <InfoRow label="IFSC Code" value={cfg.ifsc} />
          <InfoRow label="Searched By" value={`From ${data.startDate} To ${data.endDate}`} />
          <InfoRow label="Account Number" value={cfg.accountNumber} />
          <InfoRow label="Account Currency" value={accountCurrency} />
          <InfoRow label="Product Name" value={productName} />
          <InfoRow label="Opening Balance" value={`Rs. ${data.openingBalance}`} />
          <InfoRow label="Closing Balance" value={`Rs. ${data.closingBalance}`} />
        </tbody>
      </table>

      {/* Transactions table — column widths in mm match reference PDF dividers */}
      <table style={{ width: "240mm", borderCollapse: "collapse", fontSize: "8pt", tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: "28.74mm" }} />
          <col style={{ width: "23.85mm" }} />
          <col style={{ width: "31.33mm" }} />
          <col style={{ width: "55.17mm" }} />
          <col style={{ width: "19.12mm" }} />
          <col style={{ width: "26.42mm" }} />
          <col style={{ width: "26.39mm" }} />
          <col style={{ width: "28.79mm" }} />
        </colgroup>
        <thead>
          <tr>
            <th style={headerCellStyle}>Txn Date</th>
            <th style={headerCellStyle}>Value Date</th>
            <th style={headerCellStyle}>Cheque No.</th>
            <th style={headerCellStyle}>Description</th>
            <th style={headerCellStyle}>Branch<br/>Code</th>
            <th style={headerCellStyle}>Debit</th>
            <th style={headerCellStyle}>Credit</th>
            <th style={headerCellStyle}>Balance</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r, i) => (
            <tr key={i}>
              <td style={txnCellStyle("left")}>{r.txnDate}</td>
              <td style={txnCellStyle("left")}>{r.valueDate}</td>
              <td style={txnCellStyle("left")}>{r.chequeNo || r.ref}</td>
              <td style={txnCellStyle("left")}>{r.description}</td>
              <td style={txnCellStyle("left")}>{r.branchCode || branchCode}</td>
              <td style={txnCellStyle("right")}>{r.debit}</td>
              <td style={txnCellStyle("right")}>{r.credit}</td>
              <td style={txnCellStyle("right")}>{r.balance}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Disclaimer */}
      <div style={{ fontSize: 10, lineHeight: "14px", marginTop: 24 }}>
        <div style={{ fontWeight: 700 }}>Disclaimer:</div>
        <div>
          Unless the constituent brings to the notice of the bank any discrepancy/ errors/ omission/ unauthorised debits immediately, the entries in such pass sheet shall be deemed as correct and shall bind the constituent for all
          purposes and intents beware of phishing attacks through emails or fake website IMB users are requested to note that Canara Bank does not seek any information through email. Do not click on any link which has come
          through email from unexpected sources. It may contain malicious code or could be an attempt to "phish". Always login through www.canarabank.com. Please beware of phishing change in the address of Account holder/
          PA holder, if any, may please be informed to the branch along with address proof.
        </div>
        <div style={{ marginTop: 10 }}>
          If you have any Banking Grievance, lodge complaint in https://canarabank.net.in/cpgrs/login.aspx. If not satisfied with the resolution, you can contact Banking Ombudsman:
        </div>
        <div>Centralized Receipt &amp; Processing Center (CRPC) Office of Banking Ombudsman,</div>
        <div>Reserve Bank of India,</div>
        <div>4th Floor, Central Vista,</div>
        <div>Sector-17, Chandigarh-160017</div>
        <div>Toll Free No 14448</div>
        <div>Online Complaint Registration Portal: https://cms.rbi.org.in</div>
        <div style={{ textAlign: "center", marginTop: 10 }}>
          ----------------------------- END OF STATEMENT ---------------------------------
        </div>
      </div>

      {/* Stamp */}
      <div style={{ textAlign: "right", marginTop: 16 }}>
        <img src="/canara-stamp.png" alt="" style={{ height: 60 }} crossOrigin="anonymous" />
      </div>
    </div>
  );
}
